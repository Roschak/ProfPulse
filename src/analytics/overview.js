import { INTERACTION_METRICS, PLATFORM_CAPABILITIES } from '../config.js';
import { AppError } from '../core/crypto.js';
import { requireWorkspaceRole } from '../core/auth.js';
import {
  assertDatasetSeparated,
  computeFreshness,
  getFreshnessPolicy,
  getLatestPostMetrics,
  getLatestProfileMetrics,
  safeAggregate,
} from '../core/metrics.js';
import { calculateProfileEr } from './er.js';

export function getProfileOverview(db, userId, workspaceId, profileId, options = {}) {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  const dataset = assertDatasetSeparated(options.dataset || 'real');

  const profile = db.prepare('SELECT * FROM social_profiles WHERE id = ? AND workspace_id = ? AND dataset = ?')
    .get(profileId, workspaceId, dataset);
  if (!profile) throw new AppError(404, 'profile_not_found', 'Profil tidak ditemukan.');

  const policy = getFreshnessPolicy(db, workspaceId);
  const latestProfile = getLatestProfileMetrics(db, workspaceId, profileId, dataset);
  const posts = db.prepare('SELECT * FROM posts WHERE workspace_id = ? AND profile_id = ? AND dataset = ? ORDER BY published_at DESC')
    .all(workspaceId, profileId, dataset);

  const metricBuckets = {
    likes: [], comments: [], shares: [], saves: [], views: [], reach: [], impressions: [],
  };
  const completeInteractionSums = [];
  const partialInteractionSums = [];

  for (const post of posts) {
    const pm = getLatestPostMetrics(db, workspaceId, post.id, dataset);
    for (const k of Object.keys(metricBuckets)) {
      const rec = pm[k];
      metricBuckets[k].push(rec && rec.value_status === 'value' ? Number(rec.metric_value) : null);
    }
    const availableInter = INTERACTION_METRICS
      .map((k) => pm[k])
      .filter((rec) => rec && rec.value_status === 'value' && rec.metric_value !== null);
    if (availableInter.length === INTERACTION_METRICS.length) {
      completeInteractionSums.push(availableInter.reduce((a, b) => a + Number(b.metric_value), 0));
    } else if (availableInter.length > 0) {
      partialInteractionSums.push(availableInter.reduce((a, b) => a + Number(b.metric_value), 0));
    }
  }

  const totals = {};
  for (const [k, arr] of Object.entries(metricBuckets)) {
    totals[k] = safeAggregate(arr);
  }

  const erByFollowers = calculateProfileEr(db, workspaceId, profileId, {
    dataset,
    formula_key: 'average_er_followers',
    period_start: options.period_start || null,
    period_end: options.period_end || null,
  });

  const erByReach = calculateProfileEr(db, workspaceId, profileId, {
    dataset,
    formula_key: 'er_reach',
    period_start: options.period_start || null,
    period_end: options.period_end || null,
  });

  const followersRec = latestProfile.followers_total || null;
  const missingMetrics = Object.entries(totals)
    .filter(([, agg]) => agg.available_count < agg.expected_count || agg.expected_count === 0)
    .map(([k, agg]) => ({
      metric_key: k,
      available_count: agg.available_count,
      expected_count: agg.expected_count,
    }));

  const availableMetricSlots = Object.values(totals).reduce((a, b) => a + b.available_count, 0);
  const expectedMetricSlots = Object.values(totals).reduce((a, b) => a + b.expected_count, 0);
  const dataCoverage = expectedMetricSlots > 0 ? availableMetricSlots / expectedMetricSlots : 0;

  return {
    profile: {
      id: profile.id,
      platform: profile.platform,
      handle: profile.handle,
      display_name: profile.display_name,
      profile_type: profile.profile_type,
      niche: profile.niche,
      tier: profile.tier,
      source_type: profile.source_type,
      dataset: profile.dataset,
      status: profile.status,
      view_definition: PLATFORM_CAPABILITIES[profile.platform]?.view_definition || null,
    },
    followers: followersRec
      ? {
          value: followersRec.metric_value,
          value_status: followersRec.value_status,
          unavailable_reason: followersRec.unavailable_reason,
          source_type: followersRec.source_type,
          source_provider: followersRec.source_provider,
          collected_at: followersRec.collected_at,
          freshness: computeFreshness(followersRec.collected_at, new Date(), policy),
        }
      : {
          value: null,
          value_status: 'missing',
          unavailable_reason: 'no_follower_snapshot',
          source_type: null,
          collected_at: null,
          freshness: { status: 'stale', age_hours: null },
        },
    posts_analyzed: posts.length,
    totals,
    interactions_complete: safeAggregate(completeInteractionSums),
    interactions_partial_count: partialInteractionSums.length,
    engagement_rates: {
      average_er_followers: {
        value: erByFollowers.result_value,
        median: erByFollowers.median_value,
        status: erByFollowers.result_status,
        reason: erByFollowers.unavailable_reason,
        formula_version: erByFollowers.formula_version,
        coverage: erByFollowers.coverage,
      },
      er_reach: {
        value: erByReach.result_value,
        median: erByReach.median_value,
        status: erByReach.result_status,
        reason: erByReach.unavailable_reason,
        formula_version: erByReach.formula_version,
        coverage: erByReach.coverage,
      },
    },
    data_coverage: Number(dataCoverage.toFixed(4)),
    missing_metrics: missingMetrics,
    latest_timestamp: followersRec?.collected_at || posts[0]?.published_at || null,
    computed_at: new Date().toISOString(),
  };
}
