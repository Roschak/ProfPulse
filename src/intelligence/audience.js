import { AppError, newId } from '../core/crypto.js';
import { requireWorkspaceRole } from '../core/auth.js';
import { assertDatasetSeparated, getLatestPostMetrics } from '../core/metrics.js';
import { getProfileGrowth } from '../analytics/growth.js';

// F-17: Audience Insights & Quality Signals.
// Aggregates only; review flags never claim guaranteed fake-follower detection.
export function getAudienceInsights(db, userId, workspaceId, profileId, { dataset = 'real' } = {}) {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  assertDatasetSeparated(dataset);
  const profile = db.prepare('SELECT id, platform, handle, display_name, dataset FROM social_profiles WHERE id = ? AND workspace_id = ? AND dataset = ?')
    .get(profileId, workspaceId, dataset);
  if (!profile) throw new AppError(404, 'profile_not_found', 'Profil tidak ditemukan.');

  const snap = db.prepare(`
    SELECT * FROM audience_snapshots
    WHERE workspace_id = ? AND profile_id = ? AND dataset = ?
      AND access_scope IN ('owner_authorized', 'page_authorized')
    ORDER BY collected_at DESC LIMIT 1
  `).get(workspaceId, profileId, dataset);

  // Derive transparent review signals from available metrics without claiming certainty.
  const growth = getProfileGrowth(db, userId, workspaceId, profileId, { dataset, metric_key: 'followers_total' });
  const posts = db.prepare('SELECT id FROM posts WHERE workspace_id = ? AND profile_id = ? AND dataset = ?').all(workspaceId, profileId, dataset);

  const flags = [];
  for (const pt of growth.series) {
    if (pt.growth_ratio !== null && pt.growth_ratio > 0.5) {
      flags.push({
        signal: 'rapid_follower_spike',
        severity: 'review',
        message: `Lonjakan followers >50% tercatat pada ${pt.collected_at.slice(0, 10)}. Perlu ditinjau (bisa viral organik atau kampanye, bukan bukti fake follower).`,
        evidence: { collected_at: pt.collected_at, growth_pct: Number((pt.growth_ratio * 100).toFixed(2)) },
      });
    }
  }
  let zeroCommentPosts = 0;
  for (const post of posts) {
    const pm = getLatestPostMetrics(db, workspaceId, post.id, dataset);
    if (pm.likes?.value_status === 'value' && pm.likes.metric_value > 1000 &&
        pm.comments?.value_status === 'value' && pm.comments.metric_value === 0) {
      zeroCommentPosts++;
    }
  }
  if (zeroCommentPosts > 0) {
    flags.push({
      signal: 'high_likes_zero_comments',
      severity: 'review',
      message: `${zeroCommentPosts} post memiliki likes >1.000 namun komentar 0. Ini hanya sinyal untuk tinjauan manual.`,
    });
  }

  return {
    profile,
    dataset,
    demographics_available: Boolean(snap),
    demographics: snap ? JSON.parse(snap.demographics_json) : null,
    demographics_unavailable_reason: snap ? null : 'requires_authorized_insights',
    demographics_source: snap ? { source_type: snap.source_type, access_scope: snap.access_scope, collected_at: snap.collected_at } : null,
    quality_signals: {
      status: flags.length > 0 ? 'review_recommended' : 'no_signals_triggered',
      flags,
      disclaimer: 'Sinyal kualitas bersifat indikatif untuk tinjauan manual. ProfPulse tidak menjamin deteksi fake follower tanpa bukti tervalidasi.',
    },
  };
}

export function saveAudienceSnapshot(db, userId, workspaceId, profileId, input) {
  requireWorkspaceRole(db, userId, workspaceId, 'analyst');
  const profile = db.prepare('SELECT id, dataset FROM social_profiles WHERE id = ? AND workspace_id = ?').get(profileId, workspaceId);
  if (!profile) throw new AppError(404, 'profile_not_found', 'Profil tidak ditemukan.');
  if (!['owner_authorized', 'page_authorized'].includes(input.access_scope)) {
    throw new AppError(400, 'unauthorized_audience_scope', 'Data demografi audiens hanya boleh berasal dari insight terotorisasi.');
  }
  const id = newId('auds');
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO audience_snapshots (id, workspace_id, profile_id, collected_at, source_type, access_scope, dataset, demographics_json, quality_signals_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, workspaceId, profileId, input.collected_at || now,
    input.source_type || 'user_import', input.access_scope, profile.dataset,
    JSON.stringify(input.demographics || {}), JSON.stringify({ note: 'Data agregat' }), now,
  );
  return getAudienceInsights(db, userId, workspaceId, profileId, { dataset: profile.dataset });
}
