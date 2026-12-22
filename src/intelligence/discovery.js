import { requireWorkspaceRole } from '../core/auth.js';
import { assertDatasetSeparated } from '../core/metrics.js';
import { getProfileOverview } from '../analytics/overview.js';

// F-20: Creator/KOL Discovery — strictly searches workspace/authorized profiles only (no scraping).
export function discoverCreators(db, userId, workspaceId, filters = {}) {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  const dataset = assertDatasetSeparated(filters.dataset || 'real');

  const clauses = ['workspace_id = ?', 'dataset = ?', "status = 'active'"];
  const params = [workspaceId, dataset];
  if (filters.platform) { clauses.push('platform = ?'); params.push(filters.platform); }
  if (filters.niche) { clauses.push('LOWER(niche) = LOWER(?)'); params.push(filters.niche); }
  if (filters.country) { clauses.push('LOWER(country) = LOWER(?)'); params.push(filters.country); }
  if (filters.tier) { clauses.push('LOWER(tier) = LOWER(?)'); params.push(filters.tier); }
  if (filters.q) {
    const q = `%${String(filters.q).trim().toLowerCase()}%`;
    clauses.push('(LOWER(handle) LIKE ? OR LOWER(display_name) LIKE ? OR LOWER(tags_json) LIKE ?)');
    params.push(q, q, q);
  }

  const rows = db.prepare(`SELECT * FROM social_profiles WHERE ${clauses.join(' AND ')} ORDER BY updated_at DESC`).all(...params);
  const minFollowers = filters.min_followers !== undefined && filters.min_followers !== '' ? Number(filters.min_followers) : null;
  const maxFollowers = filters.max_followers !== undefined && filters.max_followers !== '' ? Number(filters.max_followers) : null;

  const candidates = rows.map((p) => {
    const ov = getProfileOverview(db, userId, workspaceId, p.id, { dataset });
    return {
      profile_id: p.id,
      platform: p.platform,
      handle: p.handle,
      display_name: p.display_name,
      niche: p.niche,
      country: p.country,
      tier: p.tier,
      source_type: p.source_type,
      dataset: p.dataset,
      followers: ov.followers.value,
      followers_status: ov.followers.value_status,
      average_er_followers: ov.engagement_rates.average_er_followers.value,
      er_status: ov.engagement_rates.average_er_followers.status,
      data_coverage: ov.data_coverage,
    };
  }).filter((c) => {
    if (minFollowers !== null && Number.isFinite(minFollowers)) {
      if (c.followers === null || c.followers < minFollowers) return false;
    }
    if (maxFollowers !== null && Number.isFinite(maxFollowers)) {
      if (c.followers === null || c.followers > maxFollowers) return false;
    }
    return true;
  });

  return {
    dataset,
    source_policy: 'Hanya menampilkan profil terdaftar/berizin dalam workspace (tanpa scraping pihak ketiga).',
    total: candidates.length,
    candidates,
  };
}
