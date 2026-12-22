import {
  ACCESS_SCOPES,
  COUNT_METRICS,
  DATASETS,
  DEFAULT_FRESHNESS_POLICY,
  METRIC_MAP,
  QUALITY_STATUSES,
  SOURCE_TYPES,
  VALUE_STATUSES,
} from '../config.js';
import { AppError, newId } from './crypto.js';
import { withTransaction } from '../db/database.js';
import { requireWorkspaceRole } from './auth.js';

const FUTURE_CLOCK_TOLERANCE_MS = 5 * 60 * 1000;

export function validateMetricRecord(rec) {
  const def = METRIC_MAP.get(rec.metric_key);
  if (!def) {
    throw new AppError(400, 'unknown_metric', `Kunci metrik tidak dikenal: ${rec.metric_key}`);
  }
  const valueStatus = rec.value_status;
  if (!VALUE_STATUSES.includes(valueStatus)) {
    throw new AppError(400, 'invalid_value_status', `value_status tidak valid: ${valueStatus}`);
  }
  if (!SOURCE_TYPES.includes(rec.source_type)) {
    throw new AppError(400, 'invalid_source_type', `source_type tidak valid: ${rec.source_type}`);
  }
  if (!ACCESS_SCOPES.includes(rec.access_scope)) {
    throw new AppError(400, 'invalid_access_scope', `access_scope tidak valid: ${rec.access_scope}`);
  }
  if (!rec.source_provider || !String(rec.source_provider).trim()) {
    throw new AppError(400, 'missing_source_provider', 'source_provider wajib diisi.');
  }
  const dataset = rec.dataset || (rec.source_type === 'demo' ? 'demo' : 'real');
  if (!DATASETS.includes(dataset)) {
    throw new AppError(400, 'invalid_dataset', `dataset tidak valid: ${dataset}`);
  }
  if (rec.source_type === 'demo' && dataset !== 'demo') {
    throw new AppError(400, 'demo_dataset_mismatch', 'Data source_type=demo wajib berada pada dataset=demo.');
  }
  const qualityStatus = rec.quality_status || defaultQualityForSource(rec.source_type);
  if (!QUALITY_STATUSES.includes(qualityStatus)) {
    throw new AppError(400, 'invalid_quality_status', `quality_status tidak valid: ${qualityStatus}`);
  }
  if (def.is_derived && rec.source_type === 'official_api') {
    throw new AppError(400, 'derived_cannot_be_official', 'Metrik turunan tidak boleh diberi source_type=official_api.');
  }

  let metricValue = null;
  let unavailableReason = rec.unavailable_reason ? String(rec.unavailable_reason).trim() : null;

  if (valueStatus === 'value') {
    if (rec.metric_value === null || rec.metric_value === undefined || rec.metric_value === '') {
      throw new AppError(400, 'missing_metric_value', `Nilai wajib ada saat value_status=value untuk ${rec.metric_key}.`);
    }
    const num = Number(rec.metric_value);
    if (!Number.isFinite(num)) {
      throw new AppError(400, 'invalid_metric_value', `Nilai metrik harus angka valid (bukan NaN/Infinity): ${rec.metric_key}`);
    }
    if (COUNT_METRICS.has(rec.metric_key) && num < 0) {
      throw new AppError(400, 'negative_count_metric', `Nilai negatif ditolak untuk metrik count: ${rec.metric_key}`);
    }
    metricValue = num;
    unavailableReason = null;
  } else {
    if (rec.metric_value !== null && rec.metric_value !== undefined && rec.metric_value !== '') {
      throw new AppError(400, 'value_must_be_null', `metric_value wajib NULL saat value_status=${valueStatus}.`);
    }
    if (!unavailableReason) {
      throw new AppError(400, 'missing_unavailable_reason', `unavailable_reason wajib diisi saat value_status=${valueStatus}.`);
    }
    metricValue = null;
  }

  const collectedAt = rec.collected_at ? new Date(rec.collected_at) : new Date();
  if (Number.isNaN(collectedAt.getTime())) {
    throw new AppError(400, 'invalid_collected_at', 'collected_at tidak valid.');
  }
  if (collectedAt.getTime() > Date.now() + FUTURE_CLOCK_TOLERANCE_MS) {
    throw new AppError(400, 'future_collected_at', 'collected_at tidak boleh di masa depan melewati toleransi 5 menit.');
  }
  const capturedAt = rec.captured_at ? new Date(rec.captured_at) : new Date();
  if (Number.isNaN(capturedAt.getTime())) {
    throw new AppError(400, 'invalid_captured_at', 'captured_at tidak valid.');
  }

  return {
    metric_key: rec.metric_key,
    metric_value: metricValue,
    value_status: valueStatus,
    unavailable_reason: unavailableReason,
    metric_unit: def.unit,
    source_type: rec.source_type,
    source_provider: String(rec.source_provider).trim(),
    access_scope: rec.access_scope,
    platform_metric_name: rec.platform_metric_name || null,
    collected_at: collectedAt.toISOString(),
    captured_at: capturedAt.toISOString(),
    period_start: rec.period_start || null,
    period_end: rec.period_end || null,
    api_version: rec.api_version || null,
    quality_status: qualityStatus,
    is_estimated: rec.is_estimated ? 1 : 0,
    import_job_id: rec.import_job_id || null,
    supersedes_id: rec.supersedes_id || null,
    idempotency_key: rec.idempotency_key || null,
    notes: rec.notes || null,
    dataset,
  };
}

export function defaultQualityForSource(sourceType) {
  if (sourceType === 'official_api') return 'verified_source';
  if (sourceType === 'demo') return 'estimated';
  return 'imported_unverified';
}

export function computeFreshness(collectedAt, referenceTime = new Date(), policy = DEFAULT_FRESHNESS_POLICY) {
  if (!collectedAt) return { status: 'stale', age_hours: null };
  const refMs = new Date(referenceTime).getTime();
  const colMs = new Date(collectedAt).getTime();
  if (Number.isNaN(refMs) || Number.isNaN(colMs)) return { status: 'stale', age_hours: null };
  const ageHours = Math.max(0, (refMs - colMs) / (1000 * 60 * 60));
  const freshHours = policy?.fresh_hours ?? DEFAULT_FRESHNESS_POLICY.fresh_hours;
  const staleHours = (policy?.stale_days ?? DEFAULT_FRESHNESS_POLICY.stale_days) * 24;
  let status = 'fresh';
  if (ageHours >= staleHours) status = 'stale';
  else if (ageHours > freshHours) status = 'needs_attention';
  return { status, age_hours: Number(ageHours.toFixed(2)) };
}

export function getFreshnessPolicy(db, workspaceId) {
  const row = db.prepare("SELECT fresh_hours, stale_days FROM freshness_policies WHERE workspace_id = ? AND context = 'default'").get(workspaceId);
  return row || { ...DEFAULT_FRESHNESS_POLICY };
}

function recordConflictIfNeeded(db, workspaceId, subjectType, subjectId, metricKey, dataset, newSnapshot) {
  if (newSnapshot.value_status !== 'value') return null;
  const table = subjectType === 'profile' ? 'profile_metric_snapshots' : 'post_metric_snapshots';
  const idCol = subjectType === 'profile' ? 'profile_id' : 'post_id';
  const periodKey = newSnapshot.period_end
    ? `${newSnapshot.period_start || ''}_${newSnapshot.period_end}`
    : newSnapshot.collected_at.slice(0, 10);

  const others = db.prepare(`
    SELECT id, metric_value, source_type, source_provider, collected_at
    FROM ${table}
    WHERE workspace_id = ? AND ${idCol} = ? AND metric_key = ? AND dataset = ?
      AND value_status = 'value' AND id != ?
      AND (source_type != ? OR source_provider != ?)
      AND substr(collected_at, 1, 10) = ?
  `).all(
    workspaceId, subjectId, metricKey, dataset, newSnapshot.id,
    newSnapshot.source_type, newSnapshot.source_provider, newSnapshot.collected_at.slice(0, 10),
  );

  const conflicting = others.filter((o) => Number(o.metric_value) !== Number(newSnapshot.metric_value));
  if (conflicting.length === 0) return null;

  const ids = [newSnapshot.id, ...conflicting.map((c) => c.id)].sort();
  const existing = db.prepare(`
    SELECT id FROM metric_conflicts
    WHERE workspace_id = ? AND subject_type = ? AND subject_id = ? AND metric_key = ? AND period_key = ? AND status = 'open'
  `).get(workspaceId, subjectType, subjectId, metricKey, periodKey);

  if (existing) {
    db.prepare('UPDATE metric_conflicts SET snapshot_ids_json = ? WHERE id = ?').run(JSON.stringify(ids), existing.id);
    return existing.id;
  }
  const conflictId = newId('cnf');
  db.prepare(`
    INSERT INTO metric_conflicts (id, workspace_id, subject_type, subject_id, metric_key, period_key, snapshot_ids_json, detected_at, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open')
  `).run(conflictId, workspaceId, subjectType, subjectId, metricKey, periodKey, JSON.stringify(ids), new Date().toISOString());
  return conflictId;
}

export function writeProfileMetricSnapshots(db, workspaceId, profileId, records) {
  const profile = db.prepare('SELECT id, dataset FROM social_profiles WHERE id = ? AND workspace_id = ?').get(profileId, workspaceId);
  if (!profile) throw new AppError(404, 'profile_not_found', 'Profil tidak ditemukan.');
  if (!Array.isArray(records) || records.length === 0) return [];

  return withTransaction(db, () => {
    const saved = [];
    for (const raw of records) {
      const rec = validateMetricRecord({ ...raw, dataset: raw.dataset || profile.dataset });
      if (rec.dataset !== profile.dataset) {
        throw new AppError(400, 'dataset_mismatch', 'Dataset snapshot harus sama dengan dataset profil.');
      }
      if (rec.idempotency_key) {
        const dup = db.prepare('SELECT * FROM profile_metric_snapshots WHERE idempotency_key = ? AND workspace_id = ?').get(rec.idempotency_key, workspaceId);
        if (dup) {
          saved.push({ ...dup, idempotent_replay: true });
          continue;
        }
      }
      const id = newId('psn');
      db.prepare(`
        INSERT INTO profile_metric_snapshots
          (id, workspace_id, profile_id, metric_key, metric_value, value_status, unavailable_reason,
           metric_unit, source_type, source_provider, access_scope, platform_metric_name,
           collected_at, captured_at, period_start, period_end, api_version, quality_status,
           is_estimated, import_job_id, supersedes_id, idempotency_key, notes, dataset)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id, workspaceId, profileId, rec.metric_key, rec.metric_value, rec.value_status,
        rec.unavailable_reason, rec.metric_unit, rec.source_type, rec.source_provider,
        rec.access_scope, rec.platform_metric_name, rec.collected_at, rec.captured_at,
        rec.period_start, rec.period_end, rec.api_version, rec.quality_status,
        rec.is_estimated, rec.import_job_id, rec.supersedes_id, rec.idempotency_key,
        rec.notes, rec.dataset,
      );
      const row = db.prepare('SELECT * FROM profile_metric_snapshots WHERE id = ?').get(id);
      recordConflictIfNeeded(db, workspaceId, 'profile', profileId, rec.metric_key, rec.dataset, row);
      saved.push(row);
    }
    return saved;
  });
}

export function upsertPost(db, workspaceId, profileId, input) {
  const profile = db.prepare('SELECT id, dataset FROM social_profiles WHERE id = ? AND workspace_id = ?').get(profileId, workspaceId);
  if (!profile) throw new AppError(404, 'profile_not_found', 'Profil tidak ditemukan.');
  const platformPostId = String(input.platform_post_id || '').trim();
  if (!platformPostId) throw new AppError(400, 'missing_post_id', 'platform_post_id wajib diisi.');
  const dataset = input.dataset || profile.dataset;
  if (dataset !== profile.dataset) {
    throw new AppError(400, 'dataset_mismatch', 'Dataset post harus sama dengan dataset profil.');
  }
  const existing = db.prepare(`
    SELECT * FROM posts WHERE workspace_id = ? AND profile_id = ? AND platform_post_id = ? AND dataset = ?
  `).get(workspaceId, profileId, platformPostId, dataset);
  if (existing) return existing;

  const id = newId('pst');
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO posts (id, workspace_id, profile_id, platform_post_id, url, published_at, content_type, caption, source_type, access_scope, dataset, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, workspaceId, profileId, platformPostId, input.url || null,
    input.published_at || null, input.content_type || 'other', input.caption || null,
    input.source_type || 'user_import', input.access_scope || 'imported', dataset, now,
  );
  return db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
}

export function writePostMetricSnapshots(db, workspaceId, postId, records) {
  const post = db.prepare('SELECT id, profile_id, dataset FROM posts WHERE id = ? AND workspace_id = ?').get(postId, workspaceId);
  if (!post) throw new AppError(404, 'post_not_found', 'Post tidak ditemukan.');
  if (!Array.isArray(records) || records.length === 0) return [];

  return withTransaction(db, () => {
    const saved = [];
    for (const raw of records) {
      const rec = validateMetricRecord({ ...raw, dataset: raw.dataset || post.dataset });
      if (rec.dataset !== post.dataset) {
        throw new AppError(400, 'dataset_mismatch', 'Dataset snapshot post harus sama dengan dataset post.');
      }
      if (rec.idempotency_key) {
        const dup = db.prepare('SELECT * FROM post_metric_snapshots WHERE idempotency_key = ? AND workspace_id = ?').get(rec.idempotency_key, workspaceId);
        if (dup) {
          saved.push({ ...dup, idempotent_replay: true });
          continue;
        }
      }
      const id = newId('msn');
      db.prepare(`
        INSERT INTO post_metric_snapshots
          (id, workspace_id, profile_id, post_id, metric_key, metric_value, value_status, unavailable_reason,
           metric_unit, source_type, source_provider, access_scope, platform_metric_name,
           collected_at, captured_at, period_start, period_end, api_version, quality_status,
           is_estimated, import_job_id, supersedes_id, idempotency_key, notes, dataset)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id, workspaceId, post.profile_id, postId, rec.metric_key, rec.metric_value, rec.value_status,
        rec.unavailable_reason, rec.metric_unit, rec.source_type, rec.source_provider,
        rec.access_scope, rec.platform_metric_name, rec.collected_at, rec.captured_at,
        rec.period_start, rec.period_end, rec.api_version, rec.quality_status,
        rec.is_estimated, rec.import_job_id, rec.supersedes_id, rec.idempotency_key,
        rec.notes, rec.dataset,
      );
      const row = db.prepare('SELECT * FROM post_metric_snapshots WHERE id = ?').get(id);
      recordConflictIfNeeded(db, workspaceId, 'post', postId, rec.metric_key, rec.dataset, row);
      saved.push(row);
    }
    return saved;
  });
}

// Strict safe aggregation helper (FR-06-08): NULL is ignored, 0 is included, empty -> N/A
export function safeAggregate(values) {
  const expected = values.length;
  const available = values
    .filter((v) => v !== null && v !== undefined && Number.isFinite(Number(v)))
    .map(Number);
  const count = available.length;
  if (count === 0) {
    return {
      status: 'not_available',
      unavailable_reason: 'no_available_values',
      available_count: 0,
      expected_count: expected,
      sum: null,
      average: null,
      median: null,
    };
  }
  const sum = available.reduce((a, b) => a + b, 0);
  const average = sum / count;
  const sorted = [...available].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return {
    status: count < expected ? 'partial' : 'value',
    unavailable_reason: null,
    available_count: count,
    expected_count: expected,
    sum,
    average,
    median,
  };
}

export function assertDatasetSeparated(dataset) {
  if (!DATASETS.includes(dataset)) {
    throw new AppError(400, 'dataset_required', 'Parameter dataset wajib "real" atau "demo"; penggabungan ditolak.');
  }
  return dataset;
}

export function getLatestProfileMetrics(db, workspaceId, profileId, dataset = 'real', { onOrBefore = null, referenceTime = new Date() } = {}) {
  assertDatasetSeparated(dataset);
  const policy = getFreshnessPolicy(db, workspaceId);
  const rows = db.prepare(`
    SELECT * FROM profile_metric_snapshots
    WHERE workspace_id = ? AND profile_id = ? AND dataset = ?
      ${onOrBefore ? 'AND collected_at <= ?' : ''}
    ORDER BY collected_at DESC, captured_at DESC, id DESC
  `).all(...(onOrBefore ? [workspaceId, profileId, dataset, onOrBefore] : [workspaceId, profileId, dataset]));

  const latest = {};
  for (const r of rows) {
    if (!latest[r.metric_key]) {
      latest[r.metric_key] = {
        ...r,
        freshness: computeFreshness(r.collected_at, referenceTime, policy),
      };
    }
  }
  return latest;
}

export function getLatestPostMetrics(db, workspaceId, postId, dataset = 'real') {
  assertDatasetSeparated(dataset);
  const rows = db.prepare(`
    SELECT * FROM post_metric_snapshots
    WHERE workspace_id = ? AND post_id = ? AND dataset = ?
    ORDER BY collected_at DESC, captured_at DESC, id DESC
  `).all(workspaceId, postId, dataset);
  const latest = {};
  for (const r of rows) {
    if (!latest[r.metric_key]) latest[r.metric_key] = r;
  }
  return latest;
}

export function getDataDiagnostics(db, userId, workspaceId, dataset = 'real') {
  requireWorkspaceRole(db, userId, workspaceId, 'analyst');
  assertDatasetSeparated(dataset);
  const policy = getFreshnessPolicy(db, workspaceId);
  const profiles = db.prepare('SELECT id, platform, handle, display_name, dataset FROM social_profiles WHERE workspace_id = ? AND dataset = ?').all(workspaceId, dataset);
  const conflicts = db.prepare(`
    SELECT * FROM metric_conflicts WHERE workspace_id = ? AND status = 'open' ORDER BY detected_at DESC
  `).all(workspaceId).map((c) => ({ ...c, snapshot_ids: JSON.parse(c.snapshot_ids_json || '[]') }));

  const unsupportedCounts = db.prepare(`
    SELECT metric_key, value_status, unavailable_reason, COUNT(*) AS count
    FROM post_metric_snapshots
    WHERE workspace_id = ? AND dataset = ? AND value_status != 'value'
    GROUP BY metric_key, value_status, unavailable_reason
  `).all(workspaceId, dataset);

  const freshnessSummary = profiles.map((p) => {
    const latest = getLatestProfileMetrics(db, workspaceId, p.id, dataset);
    const followers = latest.followers_total || null;
    return {
      profile_id: p.id,
      platform: p.platform,
      handle: p.handle,
      display_name: p.display_name,
      followers_status: followers?.value_status || 'missing',
      collected_at: followers?.collected_at || null,
      freshness: followers ? computeFreshness(followers.collected_at, new Date(), policy) : { status: 'stale', age_hours: null },
    };
  });

  return {
    dataset,
    freshness_policy: policy,
    open_conflicts: conflicts,
    unavailable_metrics: unsupportedCounts,
    profiles_freshness: freshnessSummary,
  };
}
