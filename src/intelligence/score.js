import { DEFAULT_SCORE_CONFIG } from '../config.js';
import { AppError, newId } from '../core/crypto.js';
import { requireWorkspaceRole, writeAuditEvent } from '../core/auth.js';
import { assertDatasetSeparated } from '../core/metrics.js';
import { getProfileOverview } from '../analytics/overview.js';
import { getProfileGrowth } from '../analytics/growth.js';

const SCORE_KEYS = ['engagement_rate', 'median_interactions', 'growth_trend', 'posting_consistency', 'data_coverage'];

export function getActiveScoreConfig(db, workspaceId) {
  const row = db.prepare('SELECT * FROM score_configs WHERE workspace_id = ? AND is_active = 1 ORDER BY version DESC LIMIT 1').get(workspaceId);
  if (!row) {
    return {
      id: null,
      version: 0,
      is_default_preset: true,
      ...DEFAULT_SCORE_CONFIG,
    };
  }
  return {
    id: row.id,
    version: row.version,
    is_default_preset: false,
    formula_key: row.formula_key,
    formula_version: row.formula_version,
    weights: JSON.parse(row.weights_json),
    targets: JSON.parse(row.targets_json),
    confidence_thresholds: JSON.parse(row.confidence_thresholds_json),
    created_at: row.created_at,
  };
}

export function saveScoreConfig(db, userId, workspaceId, { weights, targets, confidence_thresholds }) {
  requireWorkspaceRole(db, userId, workspaceId, 'admin');
  let sum = 0;
  for (const k of SCORE_KEYS) {
    const w = Number(weights?.[k] ?? 0);
    if (!Number.isFinite(w) || w < 0) throw new AppError(400, 'invalid_weight', `Bobot tidak valid untuk ${k}.`);
    sum += w;
    if (w > 0) {
      const t = Number(targets?.[k] ?? 0);
      if (!Number.isFinite(t) || t <= 0) {
        throw new AppError(400, 'invalid_target', `Target wajib > 0 untuk komponen aktif ${k}.`);
      }
    }
  }
  if (Math.abs(sum - 100) > 0.001) {
    throw new AppError(400, 'weights_must_sum_100', `Jumlah bobot aktif harus tepat 100% (saat ini ${sum}%).`);
  }
  const latest = db.prepare('SELECT MAX(version) AS v FROM score_configs WHERE workspace_id = ?').get(workspaceId);
  const nextVersion = (latest?.v || 0) + 1;
  db.prepare('UPDATE score_configs SET is_active = 0 WHERE workspace_id = ?').run(workspaceId);
  const id = newId('scf');
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO score_configs (id, workspace_id, version, formula_key, formula_version, weights_json, targets_json, confidence_thresholds_json, is_active, created_by, created_at)
    VALUES (?, ?, ?, 'profpulse_score', '1', ?, ?, ?, 1, ?, ?)
  `).run(
    id, workspaceId, nextVersion,
    JSON.stringify(weights), JSON.stringify(targets),
    JSON.stringify(confidence_thresholds || DEFAULT_SCORE_CONFIG.confidence_thresholds),
    userId, now,
  );
  writeAuditEvent(db, {
    workspaceId,
    actorId: userId,
    action: 'score_config.updated',
    targetType: 'score_config',
    targetId: id,
    metadata: { version: nextVersion },
  });
  return getActiveScoreConfig(db, workspaceId);
}

function normalizeComponent(rawValue, target) {
  if (rawValue === null || rawValue === undefined || !Number.isFinite(Number(rawValue))) return null;
  if (!Number.isFinite(Number(target)) || Number(target) <= 0) return null;
  return Math.min(100, Math.max(0, (Number(rawValue) / Number(target)) * 100));
}

export function calculateProfPulseScore(db, userId, workspaceId, profileId, { dataset = 'real' } = {}) {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  assertDatasetSeparated(dataset);
  const cfg = getActiveScoreConfig(db, workspaceId);
  const ov = getProfileOverview(db, userId, workspaceId, profileId, { dataset });
  const growth = getProfileGrowth(db, userId, workspaceId, profileId, { dataset, metric_key: 'followers_total' });
  const posts = db.prepare('SELECT published_at FROM posts WHERE workspace_id = ? AND profile_id = ? AND dataset = ? AND published_at IS NOT NULL ORDER BY published_at ASC')
    .all(workspaceId, profileId, dataset);

  // Weekly posting consistency (proportion of 4 recent weeks with >= 1 post)
  let consistency = null;
  if (posts.length > 0) {
    const nowMs = Date.now();
    const activeWeeks = new Set();
    for (const p of posts) {
      const daysDiff = Math.floor((nowMs - new Date(p.published_at).getTime()) / 86400000);
      if (daysDiff >= 0 && daysDiff < 28) activeWeeks.add(Math.floor(daysDiff / 7));
    }
    consistency = Math.min(1, activeWeeks.size / 4);
  }

  const rawValues = {
    engagement_rate: ov.engagement_rates.average_er_followers.value,
    median_interactions: ov.interactions_complete.median,
    growth_trend: growth.overall.growth_ratio,
    posting_consistency: consistency,
    data_coverage: ov.data_coverage,
  };

  // Eligibility checks (FR-18-04): no silent renormalization
  const reasons = [];
  if (ov.followers.value_status !== 'value') reasons.push('no_valid_follower_snapshot');
  if (ov.posts_analyzed < 3) reasons.push('min_3_posts_required');
  if (cfg.weights.growth_trend > 0 && growth.snapshot_count < 3) reasons.push('min_3_snapshots_for_growth');
  if (ov.data_coverage < 0.5) reasons.push('coverage_below_50_pct');

  const componentScores = {};
  for (const k of SCORE_KEYS) {
    componentScores[k] = normalizeComponent(rawValues[k], cfg.targets[k]);
    if (cfg.weights[k] > 0 && componentScores[k] === null) {
      reasons.push(`missing_component_${k}`);
    }
  }

  if (reasons.length > 0) {
    return {
      label: 'ProfPulse Score (skor internal)',
      dataset,
      config_version: cfg.version,
      formula_version: cfg.formula_version,
      is_default_preset: cfg.is_default_preset,
      eligibility_status: 'insufficient_data',
      total_score: null,
      confidence: 'not_available',
      reasons,
      component_values: rawValues,
      component_scores: componentScores,
      weights: cfg.weights,
      targets: cfg.targets,
      computed_at: new Date().toISOString(),
    };
  }

  let total = 0;
  for (const k of SCORE_KEYS) {
    if (cfg.weights[k] > 0) {
      total += (cfg.weights[k] * componentScores[k]) / 100;
    }
  }

  const th = cfg.confidence_thresholds;
  let confidence = 'low';
  if (ov.data_coverage >= th.high_min_coverage && ov.posts_analyzed >= th.high_min_posts) {
    confidence = 'high';
  } else if (ov.data_coverage >= th.medium_min_coverage && ov.posts_analyzed >= th.medium_min_posts) {
    confidence = 'medium';
  }

  return {
    label: 'ProfPulse Score (skor internal)',
    dataset,
    config_version: cfg.version,
    formula_version: cfg.formula_version,
    is_default_preset: cfg.is_default_preset,
    eligibility_status: 'eligible',
    total_score: Number(total.toFixed(1)),
    confidence,
    reasons: [],
    component_values: rawValues,
    component_scores: Object.fromEntries(
      Object.entries(componentScores).map(([k, v]) => [k, v !== null ? Number(v.toFixed(2)) : null]),
    ),
    weights: cfg.weights,
    targets: cfg.targets,
    disclaimer: 'Skor internal ProfPulse, bukan skor resmi platform dan bukan jaminan hasil kampanye.',
    computed_at: new Date().toISOString(),
  };
}
