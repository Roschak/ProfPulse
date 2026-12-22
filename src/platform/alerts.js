import { AppError, newId } from '../core/crypto.js';
import { requireWorkspaceRole } from '../core/auth.js';
import { getLatestProfileMetrics } from '../core/metrics.js';
import { getProfileOverview } from '../analytics/overview.js';
import { getProfileGrowth } from '../analytics/growth.js';

export function createAlertRule(db, userId, workspaceId, input) {
  requireWorkspaceRole(db, userId, workspaceId, 'analyst');
  const name = String(input.name || '').trim();
  if (!name) throw new AppError(400, 'missing_name', 'Nama aturan alert wajib diisi.');
  if (!['gt', 'gte', 'lt', 'lte', 'drop_pct_gt', 'rise_pct_gt'].includes(input.operator)) {
    throw new AppError(400, 'invalid_operator', 'Operator alert tidak valid.');
  }
  const threshold = Number(input.threshold);
  if (!Number.isFinite(threshold)) {
    throw new AppError(400, 'invalid_threshold', 'Ambang batas harus angka valid.');
  }
  const channel = ['in_app', 'email', 'webhook'].includes(input.channel) ? input.channel : 'in_app';
  const id = newId('alr');
  db.prepare(`
    INSERT INTO alert_rules (id, workspace_id, profile_id, name, metric_key, operator, threshold, window_days, channel, enabled, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `).run(
    id, workspaceId, input.profile_id || null, name,
    String(input.metric_key || 'followers_total'), input.operator, threshold,
    Math.max(1, Number(input.window_days) || 7), channel, userId, new Date().toISOString(),
  );
  return db.prepare('SELECT * FROM alert_rules WHERE id = ?').get(id);
}

export function listAlertRules(db, userId, workspaceId) {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  return db.prepare('SELECT * FROM alert_rules WHERE workspace_id = ? ORDER BY created_at DESC').all(workspaceId);
}

export function evaluateAlertRules(db, userId, workspaceId, { dataset = 'real' } = {}) {
  requireWorkspaceRole(db, userId, workspaceId, 'analyst');
  const rules = db.prepare('SELECT * FROM alert_rules WHERE workspace_id = ? AND enabled = 1').all(workspaceId);
  const triggered = [];
  const today = new Date().toISOString().slice(0, 10);

  for (const rule of rules) {
    const profiles = rule.profile_id
      ? db.prepare('SELECT id, handle, platform FROM social_profiles WHERE id = ? AND workspace_id = ? AND dataset = ?').all(rule.profile_id, workspaceId, dataset)
      : db.prepare('SELECT id, handle, platform FROM social_profiles WHERE workspace_id = ? AND dataset = ?').all(workspaceId, dataset);

    for (const p of profiles) {
      let currentValue = null;
      let source = null;

      if (rule.metric_key === 'engagement_rate') {
        const ov = getProfileOverview(db, userId, workspaceId, p.id, { dataset });
        if (ov.engagement_rates.average_er_followers.value !== null) {
          currentValue = ov.engagement_rates.average_er_followers.value * 100; // threshold in %
          source = 'calculated_average_er_followers';
        }
      } else if (rule.operator === 'drop_pct_gt' || rule.operator === 'rise_pct_gt') {
        const gr = getProfileGrowth(db, userId, workspaceId, p.id, { dataset, metric_key: rule.metric_key });
        if (gr.overall.growth_ratio !== null) {
          currentValue = gr.overall.growth_ratio * 100;
          source = 'growth_tracker';
        }
      } else {
        const latest = getLatestProfileMetrics(db, workspaceId, p.id, dataset);
        const rec = latest[rule.metric_key];
        if (rec && rec.value_status === 'value') {
          currentValue = Number(rec.metric_value);
          source = rec.source_type;
        }
      }

      if (currentValue === null || !Number.isFinite(currentValue)) continue;

      let matched = false;
      if (rule.operator === 'gt') matched = currentValue > rule.threshold;
      else if (rule.operator === 'gte') matched = currentValue >= rule.threshold;
      else if (rule.operator === 'lt') matched = currentValue < rule.threshold;
      else if (rule.operator === 'lte') matched = currentValue <= rule.threshold;
      else if (rule.operator === 'drop_pct_gt') matched = currentValue < -Math.abs(rule.threshold);
      else if (rule.operator === 'rise_pct_gt') matched = currentValue > Math.abs(rule.threshold);

      if (!matched) continue;

      const dedupKey = `${rule.id}:${p.id}:${today}`;
      const exists = db.prepare('SELECT id FROM alert_events WHERE dedup_key = ?').get(dedupKey);
      if (exists) continue;

      const eventId = newId('ale');
      const evidence = {
        rule_name: rule.name,
        metric_key: rule.metric_key,
        operator: rule.operator,
        threshold: rule.threshold,
        observed_value: Number(currentValue.toFixed(4)),
        source,
        dataset,
      };
      const message = `Alert "${rule.name}" terpicu pada @${p.handle}: ${rule.metric_key}=${Number(currentValue.toFixed(2))} (ambang ${rule.operator} ${rule.threshold}).`;
      db.prepare(`
        INSERT INTO alert_events (id, workspace_id, rule_id, profile_id, dedup_key, severity, message, evidence_json, delivery_status, triggered_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'delivered', ?)
      `).run(eventId, workspaceId, rule.id, p.id, dedupKey, rule.operator.includes('drop') ? 'warning' : 'info', message, JSON.stringify(evidence), new Date().toISOString());
      triggered.push({ id: eventId, message, evidence });
    }
  }
  return { evaluated_rules: rules.length, triggered_count: triggered.length, triggered };
}

export function listAlertEvents(db, userId, workspaceId) {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  return db.prepare('SELECT * FROM alert_events WHERE workspace_id = ? ORDER BY triggered_at DESC LIMIT 100')
    .all(workspaceId)
    .map((e) => ({ ...e, evidence: JSON.parse(e.evidence_json || '{}'), acknowledged: Boolean(e.acknowledged) }));
}
