import { FORMULA_MAP, INTERACTION_METRICS, PLATFORM_CAPABILITIES } from '../config.js';
import { AppError, newId } from '../core/crypto.js';
import { requireWorkspaceRole } from '../core/auth.js';
import {
  assertDatasetSeparated,
  getLatestPostMetrics,
  safeAggregate,
} from '../core/metrics.js';

export function selectFollowersSnapshot(db, workspaceId, profileId, dataset, { periodEnd = null, snapshotId = null, allowAfterPeriod = false } = {}) {
  if (snapshotId) {
    const snap = db.prepare(`
      SELECT * FROM profile_metric_snapshots
      WHERE id = ? AND workspace_id = ? AND profile_id = ? AND metric_key = 'followers_total' AND dataset = ?
    `).get(snapshotId, workspaceId, profileId, dataset);
    if (!snap) return { snapshot: null, reason: 'snapshot_not_found', warning: null };
    const afterPeriod = periodEnd && snap.collected_at > periodEnd;
    if (afterPeriod && !allowAfterPeriod) {
      return { snapshot: null, reason: 'snapshot_after_period', warning: null };
    }
    return {
      snapshot: snap,
      reason: null,
      warning: afterPeriod ? 'snapshot_after_period_explicit' : null,
    };
  }

  const snap = periodEnd
    ? db.prepare(`
        SELECT * FROM profile_metric_snapshots
        WHERE workspace_id = ? AND profile_id = ? AND metric_key = 'followers_total'
          AND dataset = ? AND collected_at <= ?
        ORDER BY collected_at DESC, captured_at DESC, id DESC LIMIT 1
      `).get(workspaceId, profileId, dataset, periodEnd)
    : db.prepare(`
        SELECT * FROM profile_metric_snapshots
        WHERE workspace_id = ? AND profile_id = ? AND metric_key = 'followers_total' AND dataset = ?
        ORDER BY collected_at DESC, captured_at DESC, id DESC LIMIT 1
      `).get(workspaceId, profileId, dataset);

  if (!snap) return { snapshot: null, reason: 'no_follower_snapshot', warning: null };
  return { snapshot: snap, reason: null, warning: null };
}

// Compute single post interaction sum + ER safely (no NaN/Infinity, no missing->0).
export function evaluatePostEr({ postMetrics, formulaKey = 'er_followers_snapshot', denominatorKind = null, followerSnapshot = null, expectedInteractions = INTERACTION_METRICS, viewDefinition = null }) {
  const formula = FORMULA_MAP.get(formulaKey);
  if (!formula) throw new AppError(400, 'unknown_formula', `Formula tidak dikenal: ${formulaKey}`);

  const included = [];
  const missing = [];
  let interactionSum = 0;

  for (const key of expectedInteractions) {
    const rec = postMetrics[key];
    if (rec && rec.value_status === 'value' && rec.metric_value !== null && Number.isFinite(Number(rec.metric_value))) {
      included.push({ metric_key: key, value: Number(rec.metric_value) });
      interactionSum += Number(rec.metric_value);
    } else {
      missing.push({
        metric_key: key,
        status: rec?.value_status || 'missing',
        reason: rec?.unavailable_reason || 'not_reported',
      });
    }
  }

  if (included.length === 0) {
    return {
      result_value: null,
      result_status: 'not_available',
      unavailable_reason: 'no_available_interactions',
      interaction_sum: null,
      included_metrics: [],
      missing_metrics: missing,
      denominator_value: null,
      denominator_kind: denominatorKind || formula.denominator_kind,
      partial: false,
    };
  }

  const resolvedDenomKind = formulaKey === 'video_engagement'
    ? (denominatorKind || 'views')
    : formula.denominator_kind;

  let denomValue = null;
  let denomReason = null;
  let denomSnapshotId = null;

  if (resolvedDenomKind === 'followers_total') {
    if (!followerSnapshot) {
      denomReason = 'no_follower_snapshot';
    } else if (followerSnapshot.value_status !== 'value' || followerSnapshot.metric_value === null) {
      denomReason = 'missing_denominator';
    } else {
      denomValue = Number(followerSnapshot.metric_value);
      denomSnapshotId = followerSnapshot.id;
    }
  } else if (resolvedDenomKind === 'reach') {
    const reachRec = postMetrics.reach;
    if (!reachRec || reachRec.value_status !== 'value' || reachRec.metric_value === null) {
      denomReason = 'missing_denominator';
    } else if (!['owner_authorized', 'page_authorized'].includes(reachRec.access_scope)) {
      denomReason = 'unauthorized_reach_scope';
    } else {
      denomValue = Number(reachRec.metric_value);
      denomSnapshotId = reachRec.id;
    }
  } else if (resolvedDenomKind === 'views') {
    const viewsRec = postMetrics.views;
    if (!viewsRec || viewsRec.value_status !== 'value' || viewsRec.metric_value === null) {
      denomReason = 'missing_denominator';
    } else {
      denomValue = Number(viewsRec.metric_value);
      denomSnapshotId = viewsRec.id;
    }
  } else {
    denomReason = 'invalid_denominator';
  }

  if (denomReason) {
    return {
      result_value: null,
      result_status: 'not_available',
      unavailable_reason: denomReason,
      interaction_sum: interactionSum,
      included_metrics: included,
      missing_metrics: missing,
      denominator_value: null,
      denominator_kind: resolvedDenomKind,
      denominator_snapshot_id: denomSnapshotId,
      partial: missing.length > 0,
    };
  }

  if (!Number.isFinite(denomValue)) {
    return {
      result_value: null,
      result_status: 'not_available',
      unavailable_reason: 'invalid_denominator',
      interaction_sum: interactionSum,
      included_metrics: included,
      missing_metrics: missing,
      denominator_value: null,
      denominator_kind: resolvedDenomKind,
      partial: missing.length > 0,
    };
  }
  if (denomValue === 0) {
    return {
      result_value: null,
      result_status: 'not_available',
      unavailable_reason: 'zero_denominator',
      interaction_sum: interactionSum,
      included_metrics: included,
      missing_metrics: missing,
      denominator_value: 0,
      denominator_kind: resolvedDenomKind,
      denominator_snapshot_id: denomSnapshotId,
      partial: missing.length > 0,
    };
  }
  if (denomValue < 0) {
    return {
      result_value: null,
      result_status: 'not_available',
      unavailable_reason: 'invalid_denominator',
      interaction_sum: interactionSum,
      included_metrics: included,
      missing_metrics: missing,
      denominator_value: denomValue,
      denominator_kind: resolvedDenomKind,
      partial: missing.length > 0,
    };
  }

  // Ratio stored in full 0-1 precision (D-009); format ×100 only at display layer.
  const ratio = interactionSum / denomValue;
  const isPartial = missing.length > 0;
  return {
    result_value: ratio,
    result_status: isPartial ? 'partial' : 'value',
    unavailable_reason: null,
    interaction_sum: interactionSum,
    included_metrics: included,
    missing_metrics: missing,
    denominator_value: denomValue,
    denominator_kind: resolvedDenomKind,
    denominator_snapshot_id: denomSnapshotId,
    view_definition: resolvedDenomKind === 'views' ? viewDefinition : null,
    partial: isPartial,
  };
}

export function calculateProfileEr(db, workspaceId, profileId, options = {}) {
  const dataset = assertDatasetSeparated(options.dataset || 'real');
  const formulaKey = options.formula_key || 'er_followers_snapshot';
  const formula = FORMULA_MAP.get(formulaKey);
  if (!formula) throw new AppError(400, 'unknown_formula', `Formula tidak dikenal: ${formulaKey}`);

  const profile = db.prepare('SELECT * FROM social_profiles WHERE id = ? AND workspace_id = ? AND dataset = ?')
    .get(profileId, workspaceId, dataset);
  if (!profile) throw new AppError(404, 'profile_not_found', 'Profil tidak ditemukan.');

  const periodStart = options.period_start || null;
  const periodEnd = options.period_end || null;
  const contentType = options.content_type || null;

  const clauses = ['workspace_id = ?', 'profile_id = ?', 'dataset = ?'];
  const params = [workspaceId, profileId, dataset];
  if (periodStart) { clauses.push('published_at >= ?'); params.push(periodStart); }
  if (periodEnd) { clauses.push('published_at <= ?'); params.push(periodEnd); }
  if (contentType) { clauses.push('content_type = ?'); params.push(contentType); }

  const posts = db.prepare(`SELECT * FROM posts WHERE ${clauses.join(' AND ')} ORDER BY published_at DESC`).all(...params);
  const viewDefinition = PLATFORM_CAPABILITIES[profile.platform]?.view_definition || null;

  const snapSelection = ['er_followers_snapshot', 'average_er_followers'].includes(formulaKey) ||
    (formulaKey === 'video_engagement' && options.denominator_kind === 'followers_total')
    ? selectFollowersSnapshot(db, workspaceId, profileId, dataset, {
        periodEnd,
        snapshotId: options.snapshot_id || null,
        allowAfterPeriod: Boolean(options.allow_after_period),
      })
    : { snapshot: null, reason: null, warning: null };

  const items = [];
  const excluded = [];
  const validRatios = [];
  let hasPartial = false;

  for (const post of posts) {
    const pm = getLatestPostMetrics(db, workspaceId, post.id, dataset);
    const evaluated = evaluatePostEr({
      postMetrics: pm,
      formulaKey,
      denominatorKind: options.denominator_kind || null,
      followerSnapshot: snapSelection.snapshot,
      expectedInteractions: options.expected_interactions || formula.expected_interaction_metrics,
      viewDefinition,
    });
    const entry = {
      post_id: post.id,
      platform_post_id: post.platform_post_id,
      published_at: post.published_at,
      content_type: post.content_type,
      ...evaluated,
    };
    items.push(entry);
    if (evaluated.result_value !== null && Number.isFinite(evaluated.result_value)) {
      validRatios.push(evaluated.result_value);
      if (evaluated.partial) hasPartial = true;
    } else {
      excluded.push({
        post_id: post.id,
        platform_post_id: post.platform_post_id,
        reason: evaluated.unavailable_reason || snapSelection.reason || 'not_available',
      });
    }
  }

  let agg;
  let resultStatus = 'not_available';
  let unavailableReason = null;

  if (posts.length === 0) {
    agg = safeAggregate([]);
    unavailableReason = 'no_posts';
  } else if (validRatios.length === 0) {
    agg = safeAggregate([]);
    unavailableReason = snapSelection.reason || excluded[0]?.reason || 'no_valid_posts';
  } else {
    agg = safeAggregate(validRatios);
    resultStatus = hasPartial || excluded.length > 0 ? 'partial' : 'value';
  }

  return {
    subject_type: 'profile',
    subject_id: profileId,
    platform: profile.platform,
    dataset,
    formula_key: formula.formula_key,
    formula_version: formula.formula_version,
    expression_text: formula.expression_text,
    denominator_kind: options.denominator_kind || formula.denominator_kind,
    view_definition: viewDefinition,
    snapshot_used: snapSelection.snapshot
      ? {
          id: snapSelection.snapshot.id,
          followers_total: snapSelection.snapshot.metric_value,
          collected_at: snapSelection.snapshot.collected_at,
          source_type: snapSelection.snapshot.source_type,
          warning: snapSelection.warning,
        }
      : null,
    snapshot_unavailable_reason: snapSelection.reason,
    params: { period_start: periodStart, period_end: periodEnd, content_type: contentType },
    result_value: agg.average,
    median_value: agg.median,
    result_status: resultStatus,
    unavailable_reason: unavailableReason,
    coverage: {
      total_posts: posts.length,
      included_posts: validRatios.length,
      excluded_posts: excluded.length,
      has_partial_posts: hasPartial,
    },
    excluded_posts: excluded,
    items,
    computed_at: new Date().toISOString(),
  };
}

export function saveCalculation(db, userId, workspaceId, result) {
  requireWorkspaceRole(db, userId, workspaceId, 'analyst');
  const id = newId('clc');
  db.prepare(`
    INSERT INTO calculations
      (id, workspace_id, subject_type, subject_id, formula_key, formula_version, dataset, params_json,
       result_value, median_value, result_status, unavailable_reason, coverage_json, excluded_posts_json,
       items_json, computed_at, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, workspaceId, result.subject_type, result.subject_id, result.formula_key,
    result.formula_version, result.dataset, JSON.stringify(result.params),
    result.result_value, result.median_value, result.result_status,
    result.unavailable_reason, JSON.stringify(result.coverage),
    JSON.stringify(result.excluded_posts), JSON.stringify(result.items),
    result.computed_at, userId,
  );
  return { id, ...result };
}

export function listCalculations(db, userId, workspaceId, dataset = 'real') {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  assertDatasetSeparated(dataset);
  return db.prepare(`
    SELECT * FROM calculations WHERE workspace_id = ? AND dataset = ? ORDER BY computed_at DESC LIMIT 50
  `).all(workspaceId, dataset).map((r) => ({
    ...r,
    params: JSON.parse(r.params_json),
    coverage: JSON.parse(r.coverage_json),
    excluded_posts: JSON.parse(r.excluded_posts_json),
  }));
}

// Comparability engine (FR-08-09, F-12). Returns compatible | warning | blocked.
export function checkComparability(ctxA, ctxB) {
  const reasons = [];
  let status = 'compatible';

  const block = (code, msg) => {
    status = 'blocked';
    reasons.push({ severity: 'blocked', code, message: msg });
  };
  const warn = (code, msg) => {
    if (status !== 'blocked') status = 'warning';
    reasons.push({ severity: 'warning', code, message: msg });
  };

  if (ctxA.dataset !== ctxB.dataset) {
    block('dataset_mismatch', 'Data demo tidak boleh dibandingkan dengan data nyata.');
  }
  if (ctxA.formula_key !== ctxB.formula_key || ctxA.formula_version !== ctxB.formula_version) {
    block('formula_mismatch', `Formula berbeda (${ctxA.formula_key}@${ctxA.formula_version} vs ${ctxB.formula_key}@${ctxB.formula_version}).`);
  }
  if (ctxA.platform !== ctxB.platform) {
    warn('platform_mismatch', `Platform berbeda (${ctxA.platform} vs ${ctxB.platform}); definisi metrik dapat berbeda.`);
  }
  if ((ctxA.params?.period_start || null) !== (ctxB.params?.period_start || null) ||
      (ctxA.params?.period_end || null) !== (ctxB.params?.period_end || null)) {
    warn('period_mismatch', 'Rentang tanggal perbandingan tidak sama.');
  }
  if ((ctxA.params?.content_type || null) !== (ctxB.params?.content_type || null)) {
    warn('content_type_mismatch', 'Filter jenis konten berbeda.');
  }
  if (Boolean(ctxA.coverage?.has_partial_posts) !== Boolean(ctxB.coverage?.has_partial_posts)) {
    warn('coverage_mismatch', 'Cakupan metrik interaksi berbeda (sebagian parsial).');
  }

  return { status, reasons };
}
