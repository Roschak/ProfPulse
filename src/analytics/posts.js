import { INTERACTION_METRICS } from '../config.js';
import { requireWorkspaceRole } from '../core/auth.js';
import { assertDatasetSeparated, getLatestPostMetrics, safeAggregate } from '../core/metrics.js';
import { evaluatePostEr, selectFollowersSnapshot } from './er.js';

export function analyzePosts(db, userId, workspaceId, filters = {}) {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  const dataset = assertDatasetSeparated(filters.dataset || 'real');

  const clauses = ['p.workspace_id = ?', 'p.dataset = ?'];
  const params = [workspaceId, dataset];

  if (filters.profile_id) { clauses.push('p.profile_id = ?'); params.push(filters.profile_id); }
  if (filters.content_type) { clauses.push('p.content_type = ?'); params.push(filters.content_type); }
  if (filters.period_start) { clauses.push('p.published_at >= ?'); params.push(filters.period_start); }
  if (filters.period_end) { clauses.push('p.published_at <= ?'); params.push(filters.period_end); }

  const rows = db.prepare(`
    SELECT p.*, sp.platform, sp.handle, sp.display_name AS profile_name
    FROM posts p
    JOIN social_profiles sp ON sp.id = p.profile_id
    WHERE ${clauses.join(' AND ')}
    ORDER BY p.published_at DESC
  `).all(...params);

  const followerCache = new Map();
  const getFollowerSnap = (profileId) => {
    if (!followerCache.has(profileId)) {
      followerCache.set(profileId, selectFollowersSnapshot(db, workspaceId, profileId, dataset, {
        periodEnd: filters.period_end || null,
      }));
    }
    return followerCache.get(profileId);
  };

  const enriched = rows.map((p) => {
    const pm = getLatestPostMetrics(db, workspaceId, p.id, dataset);
    const snapSel = getFollowerSnap(p.profile_id);
    const er = evaluatePostEr({
      postMetrics: pm,
      formulaKey: 'er_followers_snapshot',
      followerSnapshot: snapSel.snapshot,
    });
    const getVal = (k) => (pm[k] && pm[k].value_status === 'value' ? Number(pm[k].metric_value) : null);
    const getStatus = (k) => pm[k]?.value_status || 'missing';
    return {
      id: p.id,
      profile_id: p.profile_id,
      profile_name: p.profile_name,
      platform: p.platform,
      handle: p.handle,
      platform_post_id: p.platform_post_id,
      url: p.url,
      published_at: p.published_at,
      content_type: p.content_type,
      caption: p.caption,
      source_type: p.source_type,
      dataset: p.dataset,
      likes: getVal('likes'),
      likes_status: getStatus('likes'),
      comments: getVal('comments'),
      comments_status: getStatus('comments'),
      shares: getVal('shares'),
      shares_status: getStatus('shares'),
      saves: getVal('saves'),
      saves_status: getStatus('saves'),
      views: getVal('views'),
      views_status: getStatus('views'),
      reach: getVal('reach'),
      reach_status: getStatus('reach'),
      interactions: er.interaction_sum,
      engagement_rate: er.result_value,
      er_status: er.result_status,
      er_reason: er.unavailable_reason,
      partial: er.partial,
      is_outlier: false,
      outlier_method: null,
    };
  });

  // Outlier flagging via median/IQR-style threshold (3× median or > P90 fallback)
  const validInteractions = enriched.map((e) => e.interactions).filter((v) => v !== null && Number.isFinite(v));
  const interAgg = safeAggregate(validInteractions);
  const outlierMethod = 'interaction_gt_2_5x_median';
  if (interAgg.median !== null && interAgg.median > 0 && validInteractions.length >= 4) {
    for (const item of enriched) {
      if (item.interactions !== null && item.interactions > interAgg.median * 2.5) {
        item.is_outlier = true;
        item.outlier_method = outlierMethod;
      }
    }
  }

  // Ranking by requested metric; unrankable items separated honestly
  const sortBy = ['engagement_rate', 'interactions', 'likes', 'views', 'reach', 'published_at'].includes(filters.sort_by)
    ? filters.sort_by
    : 'interactions';
  const order = filters.order === 'asc' ? 1 : -1;

  const rankable = enriched.filter((e) => sortBy === 'published_at' ? Boolean(e.published_at) : (e[sortBy] !== null && e[sortBy] !== undefined));
  const unrankable = enriched.filter((e) => sortBy === 'published_at' ? !e.published_at : (e[sortBy] === null || e[sortBy] === undefined));

  rankable.sort((a, b) => {
    if (sortBy === 'published_at') {
      return a.published_at < b.published_at ? -order : a.published_at > b.published_at ? order : 0;
    }
    return (Number(a[sortBy]) - Number(b[sortBy])) * order;
  });

  // Content type comparison
  const byType = {};
  for (const item of enriched) {
    if (!byType[item.content_type]) byType[item.content_type] = [];
    byType[item.content_type].push(item);
  }
  const contentTypeComparison = Object.entries(byType).map(([type, items]) => ({
    content_type: type,
    post_count: items.length,
    interactions: safeAggregate(items.map((i) => i.interactions)),
    engagement_rate: safeAggregate(items.map((i) => i.engagement_rate)),
  }));

  // Best posting day (descriptive correlation only, never causal claim)
  const dayBuckets = {};
  const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  for (const item of enriched) {
    if (!item.published_at || item.interactions === null) continue;
    const day = DAY_NAMES[new Date(item.published_at).getUTCDay()];
    if (!dayBuckets[day]) dayBuckets[day] = [];
    dayBuckets[day].push(item.interactions);
  }
  const postingDays = Object.entries(dayBuckets).map(([day, vals]) => ({
    day_utc: day,
    sample_size: vals.length,
    stats: safeAggregate(vals),
  }));

  return {
    dataset,
    sort_by: sortBy,
    order: order === 1 ? 'asc' : 'desc',
    sample_size: enriched.length,
    rankable_count: rankable.length,
    unrankable_count: unrankable.length,
    outlier_method: outlierMethod,
    note: 'Korelasi jenis konten atau hari posting bersifat deskriptif, bukan bukti sebab-akibat.',
    posts: [...rankable, ...unrankable],
    unrankable: unrankable.map((u) => ({ id: u.id, platform_post_id: u.platform_post_id, reason: `missing_${sortBy}` })),
    content_type_comparison: contentTypeComparison,
    posting_days: postingDays,
  };
}
