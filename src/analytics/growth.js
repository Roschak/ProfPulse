import { AppError } from '../core/crypto.js';
import { requireWorkspaceRole } from '../core/auth.js';
import { assertDatasetSeparated } from '../core/metrics.js';

export function computeGrowthSeries(points) {
  const sorted = [...points].sort((a, b) => (a.collected_at < b.collected_at ? -1 : a.collected_at > b.collected_at ? 1 : 0));
  const series = [];
  for (let i = 0; i < sorted.length; i++) {
    const cur = sorted[i];
    const prev = i > 0 ? sorted[i - 1] : null;
    const curVal = cur.value_status === 'value' && cur.metric_value !== null ? Number(cur.metric_value) : null;
    const prevVal = prev && prev.value_status === 'value' && prev.metric_value !== null ? Number(prev.metric_value) : null;

    let deltaAbs = null;
    let growthRatio = null;
    let growthStatus = 'not_available';
    let growthReason = null;

    if (!prev) {
      growthReason = 'first_snapshot';
    } else if (curVal === null) {
      growthReason = 'missing_current_value';
    } else if (prevVal === null) {
      growthReason = 'missing_previous_value';
    } else {
      deltaAbs = curVal - prevVal;
      if (prevVal === 0) {
        growthReason = 'zero_previous_value';
      } else {
        growthRatio = deltaAbs / prevVal;
        growthStatus = 'value';
      }
    }

    series.push({
      id: cur.id,
      collected_at: cur.collected_at,
      value: curVal,
      value_status: cur.value_status,
      source_type: cur.source_type,
      delta_abs: deltaAbs,
      growth_ratio: growthRatio,
      growth_status: growthStatus,
      growth_reason: growthReason,
    });
  }

  let overall = {
    status: 'not_available',
    reason: 'insufficient_snapshots',
    start_value: null,
    end_value: null,
    delta_abs: null,
    growth_ratio: null,
  };
  const validSeries = series.filter((s) => s.value !== null);
  if (validSeries.length >= 2) {
    const first = validSeries[0];
    const last = validSeries[validSeries.length - 1];
    const delta = last.value - first.value;
    overall = {
      status: first.value === 0 ? 'not_available' : 'value',
      reason: first.value === 0 ? 'zero_previous_value' : null,
      start_value: first.value,
      end_value: last.value,
      start_at: first.collected_at,
      end_at: last.collected_at,
      delta_abs: delta,
      growth_ratio: first.value === 0 ? null : delta / first.value,
    };
  }

  return { series, overall, no_interpolation: true };
}

export function getProfileGrowth(db, userId, workspaceId, profileId, options = {}) {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  const dataset = assertDatasetSeparated(options.dataset || 'real');
  const metricKey = options.metric_key || 'followers_total';

  const profile = db.prepare('SELECT id, platform, handle, display_name FROM social_profiles WHERE id = ? AND workspace_id = ? AND dataset = ?')
    .get(profileId, workspaceId, dataset);
  if (!profile) throw new AppError(404, 'profile_not_found', 'Profil tidak ditemukan.');

  const clauses = ['workspace_id = ?', 'profile_id = ?', 'metric_key = ?', 'dataset = ?'];
  const params = [workspaceId, profileId, metricKey, dataset];
  if (options.period_start) { clauses.push('collected_at >= ?'); params.push(options.period_start); }
  if (options.period_end) { clauses.push('collected_at <= ?'); params.push(options.period_end); }

  const rows = db.prepare(`
    SELECT id, collected_at, metric_value, value_status, unavailable_reason, source_type, quality_status
    FROM profile_metric_snapshots
    WHERE ${clauses.join(' AND ')}
    ORDER BY collected_at ASC, captured_at ASC
  `).all(...params);

  const computed = computeGrowthSeries(rows);
  return {
    profile,
    dataset,
    metric_key: metricKey,
    snapshot_count: rows.length,
    ...computed,
    note: 'Titik grafik hanya berasal dari snapshot aktual; tidak ada interpolasi historis sebelum pengumpulan.',
  };
}
