import { AppError } from '../core/crypto.js';
import { requireWorkspaceRole } from '../core/auth.js';
import { assertDatasetSeparated, safeAggregate } from '../core/metrics.js';
import { calculateProfileEr, checkComparability } from './er.js';
import { getProfileOverview } from './overview.js';

export function compareProfiles(db, userId, workspaceId, { profile_ids, dataset = 'real', formula_key = 'average_er_followers', period_start = null, period_end = null }) {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  assertDatasetSeparated(dataset);
  if (!Array.isArray(profile_ids) || profile_ids.length < 2) {
    throw new AppError(400, 'min_two_profiles', 'Pilih minimal 2 profil untuk dibandingkan.');
  }

  const results = profile_ids.map((pid) => {
    const overview = getProfileOverview(db, userId, workspaceId, pid, { dataset, period_start, period_end });
    const er = calculateProfileEr(db, workspaceId, pid, { dataset, formula_key, period_start, period_end });
    return { overview, er };
  });

  const checks = [];
  let overallStatus = 'compatible';
  for (let i = 1; i < results.length; i++) {
    const chk = checkComparability(results[0].er, results[i].er);
    checks.push({
      pair: [results[0].overview.profile.handle, results[i].overview.profile.handle],
      ...chk,
    });
    if (chk.status === 'blocked') overallStatus = 'blocked';
    else if (chk.status === 'warning' && overallStatus !== 'blocked') overallStatus = 'warning';
  }

  const rows = results.map(({ overview, er }) => ({
    profile_id: overview.profile.id,
    platform: overview.profile.platform,
    handle: overview.profile.handle,
    display_name: overview.profile.display_name,
    followers: overview.followers.value,
    followers_status: overview.followers.value_status,
    posts_analyzed: overview.posts_analyzed,
    er_average: er.result_value,
    er_median: er.median_value,
    er_status: er.result_status,
    er_reason: er.unavailable_reason,
    formula_key: er.formula_key,
    formula_version: er.formula_version,
    data_coverage: overview.data_coverage,
  }));

  // Combined ranking is BLOCKED when compatibility check returns blocked (protocol 05 §6)
  const ranking = overallStatus === 'blocked'
    ? null
    : [...rows]
        .filter((r) => r.er_average !== null)
        .sort((a, b) => Number(b.er_average) - Number(a.er_average))
        .map((r, idx) => ({ rank: idx + 1, ...r }));

  return {
    dataset,
    formula_key,
    compatibility_status: overallStatus,
    compatibility_checks: checks,
    profiles: rows,
    ranking,
    benchmark: {
      note: 'Benchmark dihitung dari kelompok profil terpilih saja; tidak ada ambang universal tersembunyi.',
      sample_size: rows.filter((r) => r.er_average !== null).length,
      er_stats: safeAggregate(rows.map((r) => r.er_average)),
    },
    computed_at: new Date().toISOString(),
  };
}
