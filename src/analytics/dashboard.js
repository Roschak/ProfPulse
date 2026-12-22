import { requireWorkspaceRole } from '../core/auth.js';
import { assertDatasetSeparated, safeAggregate } from '../core/metrics.js';
import { getProfileOverview } from './overview.js';
import { analyzePosts } from './posts.js';
import { getProfileGrowth } from './growth.js';

export function getPerformanceDashboard(db, userId, workspaceId, filters = {}) {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  const dataset = assertDatasetSeparated(filters.dataset || 'real');

  const pClauses = ['workspace_id = ?', 'dataset = ?', "status != 'archived'"];
  const pParams = [workspaceId, dataset];
  if (filters.platform) { pClauses.push('platform = ?'); pParams.push(filters.platform); }
  if (filters.profile_id) { pClauses.push('id = ?'); pParams.push(filters.profile_id); }

  const profiles = db.prepare(`SELECT id FROM social_profiles WHERE ${pClauses.join(' AND ')} ORDER BY created_at DESC`).all(...pParams);
  const overviews = profiles.map((p) => getProfileOverview(db, userId, workspaceId, p.id, {
    dataset,
    period_start: filters.period_start || null,
    period_end: filters.period_end || null,
  }));

  const postAnalysis = analyzePosts(db, userId, workspaceId, {
    dataset,
    profile_id: filters.profile_id || null,
    content_type: filters.content_type || null,
    period_start: filters.period_start || null,
    period_end: filters.period_end || null,
    sort_by: 'interactions',
    order: 'desc',
  });

  const followerAgg = safeAggregate(overviews.map((o) => o.followers.value));
  const erAgg = safeAggregate(overviews.map((o) => o.engagement_rates.average_er_followers.value));
  const topPosts = postAnalysis.posts.filter((p) => p.interactions !== null).slice(0, 5);
  const bottomPosts = [...postAnalysis.posts].filter((p) => p.interactions !== null).reverse().slice(0, 5);

  const growthTrends = profiles.slice(0, 3).map((p) => getProfileGrowth(db, userId, workspaceId, p.id, {
    dataset,
    metric_key: 'followers_total',
  }));

  return {
    dataset,
    is_demo: dataset === 'demo',
    profile_count: overviews.length,
    kpis: {
      total_followers: followerAgg,
      average_er_followers: erAgg,
      total_posts: postAnalysis.sample_size,
      total_likes: safeAggregate(postAnalysis.posts.map((p) => p.likes)),
      total_comments: safeAggregate(postAnalysis.posts.map((p) => p.comments)),
      total_views: safeAggregate(postAnalysis.posts.map((p) => p.views)),
    },
    profiles: overviews.map((o) => ({
      id: o.profile.id,
      platform: o.profile.platform,
      handle: o.profile.handle,
      display_name: o.profile.display_name,
      followers: o.followers,
      er_followers: o.engagement_rates.average_er_followers,
      posts_analyzed: o.posts_analyzed,
      data_coverage: o.data_coverage,
    })),
    content_type_comparison: postAnalysis.content_type_comparison,
    top_posts: topPosts,
    underperforming_posts: bottomPosts,
    growth_trends: growthTrends,
    freshness_summary: {
      fresh: overviews.filter((o) => o.followers.freshness.status === 'fresh').length,
      needs_attention: overviews.filter((o) => o.followers.freshness.status === 'needs_attention').length,
      stale: overviews.filter((o) => o.followers.freshness.status === 'stale').length,
    },
    computed_at: new Date().toISOString(),
  };
}
