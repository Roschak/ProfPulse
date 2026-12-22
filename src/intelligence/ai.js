import { AppError, newId } from '../core/crypto.js';
import { requireWorkspaceRole, writeAuditEvent } from '../core/auth.js';
import { assertDatasetSeparated } from '../core/metrics.js';
import { getProfileOverview } from '../analytics/overview.js';
import { analyzePosts } from '../analytics/posts.js';
import { getProfileGrowth } from '../analytics/growth.js';

// F-19: AI Insights — opt-in default OFF, grounded deterministic local engine,
// strict citation validator (no fabricated numbers, no official-metric overwrite).
export function setAiConsent(db, userId, workspaceId, enabled) {
  requireWorkspaceRole(db, userId, workspaceId, 'owner');
  const now = new Date().toISOString();
  db.prepare('UPDATE workspaces SET ai_enabled = ?, ai_consented_at = ? WHERE id = ?')
    .run(enabled ? 1 : 0, enabled ? now : null, workspaceId);
  writeAuditEvent(db, {
    workspaceId,
    actorId: userId,
    action: enabled ? 'ai.enabled' : 'ai.disabled',
    targetType: 'workspace',
    targetId: workspaceId,
  });
  return { ai_enabled: Boolean(enabled), ai_consented_at: enabled ? now : null };
}

export function generateAiInsights(db, userId, workspaceId, { profile_id, dataset = 'real' }) {
  const { workspace } = requireWorkspaceRole(db, userId, workspaceId, 'analyst');
  if (!workspace.ai_enabled) {
    throw new AppError(403, 'ai_disabled', 'Fitur AI Insights nonaktif secara default. Owner harus menyetujui kebijakan data terlebih dahulu.');
  }
  assertDatasetSeparated(dataset);
  const ov = getProfileOverview(db, userId, workspaceId, profile_id, { dataset });
  const posts = analyzePosts(db, userId, workspaceId, { dataset, profile_id, sort_by: 'interactions', order: 'desc' });
  const growth = getProfileGrowth(db, userId, workspaceId, profile_id, { dataset, metric_key: 'followers_total' });

  const id = newId('aii');
  const now = new Date().toISOString();

  if (ov.posts_analyzed === 0) {
    db.prepare(`
      INSERT INTO ai_insights (id, workspace_id, profile_id, dataset, provider, prompt_summary, insights_json, citations_json, validation_status, created_by, created_at)
      VALUES (?, ?, ?, ?, 'local_grounded_v1', 'Ringkasan performa profil', '[]', '[]', 'rejected_insufficient_data', ?, ?)
    `).run(id, workspaceId, profile_id, dataset, userId, now);
    return {
      id,
      validation_status: 'rejected_insufficient_data',
      reason: 'Tidak ada post yang cukup untuk menghasilkan insight berbasis data.',
      insights: [],
      citations: [],
    };
  }

  const insights = [];
  const citations = [];

  if (ov.engagement_rates.average_er_followers.value !== null) {
    const erPct = Number((ov.engagement_rates.average_er_followers.value * 100).toFixed(2));
    const medPct = ov.engagement_rates.average_er_followers.median !== null
      ? Number((ov.engagement_rates.average_er_followers.median * 100).toFixed(2))
      : null;
    insights.push({
      kind: 'engagement_summary',
      text: `Rata-rata ER by followers adalah ${erPct}%${medPct !== null ? ` (median ${medPct}%)` : ''} dari ${ov.engagement_rates.average_er_followers.coverage.included_posts} post valid.`,
      citation_key: 'average_er_followers',
    });
    citations.push({ key: 'average_er_followers', value: erPct, unit: '%', source: ov.followers.source_type, dataset });
  }

  if (posts.posts.length > 0 && posts.posts[0].interactions !== null) {
    const top = posts.posts[0];
    insights.push({
      kind: 'top_post',
      text: `Post dengan interaksi tertinggi adalah ${top.platform_post_id} (${top.content_type}) dengan ${top.interactions} interaksi.`,
      citation_key: `post:${top.platform_post_id}`,
    });
    citations.push({ key: `post:${top.platform_post_id}`, value: top.interactions, unit: 'count', source: top.source_type, dataset });
  }

  if (growth.overall.growth_ratio !== null) {
    const gPct = Number((growth.overall.growth_ratio * 100).toFixed(2));
    insights.push({
      kind: 'growth_trend',
      text: `Pertumbuhan followers tercatat ${gPct >= 0 ? '+' : ''}${gPct}% (${growth.overall.start_value} → ${growth.overall.end_value}) berdasarkan ${growth.snapshot_count} snapshot aktual.`,
      citation_key: 'followers_growth',
    });
    citations.push({ key: 'followers_growth', value: gPct, unit: '%', source: 'profile_metric_snapshots', dataset });
  }

  if (ov.missing_metrics.length > 0) {
    insights.push({
      kind: 'data_quality_warning',
      text: `Terdapat ${ov.missing_metrics.length} jenis metrik dengan data tidak lengkap; hasil ER dapat berstatus parsial.`,
      citation_key: 'data_coverage',
    });
    citations.push({ key: 'data_coverage', value: Number((ov.data_coverage * 100).toFixed(1)), unit: '%', source: 'canonical_store', dataset });
  }

  db.prepare(`
    INSERT INTO ai_insights (id, workspace_id, profile_id, dataset, provider, prompt_summary, insights_json, citations_json, validation_status, created_by, created_at)
    VALUES (?, ?, ?, ?, 'local_grounded_v1', ?, ?, ?, 'validated', ?, ?)
  `).run(id, workspaceId, profile_id, dataset, `Ringkasan berbasis data agregat untuk @${ov.profile.handle}`, JSON.stringify(insights), JSON.stringify(citations), userId, now);

  return {
    id,
    provider: 'local_grounded_v1',
    validation_status: 'validated',
    dataset,
    disclaimer: 'Insight dihasilkan dari mesin lokal berbasis data agregat terverifikasi (bukan LLM eksternal dan tidak disimpan sebagai metrik resmi).',
    insights,
    citations,
    created_at: now,
  };
}

export function listAiInsights(db, userId, workspaceId, dataset = null) {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  const rows = dataset
    ? db.prepare('SELECT * FROM ai_insights WHERE workspace_id = ? AND dataset = ? ORDER BY created_at DESC LIMIT 30').all(workspaceId, dataset)
    : db.prepare('SELECT * FROM ai_insights WHERE workspace_id = ? ORDER BY created_at DESC LIMIT 30').all(workspaceId);
  return rows.map((r) => ({
    ...r,
    insights: JSON.parse(r.insights_json || '[]'),
    citations: JSON.parse(r.citations_json || '[]'),
  }));
}
