import { CAMPAIGN_PROFILE_STATUSES, DATASETS, isValidCurrency } from '../config.js';
import { AppError, newId } from '../core/crypto.js';
import { requireWorkspaceRole, writeAuditEvent } from '../core/auth.js';

export function createCampaign(db, userId, workspaceId, input) {
  const { workspace } = requireWorkspaceRole(db, userId, workspaceId, 'analyst');
  const name = String(input.name || '').trim();
  if (!name) throw new AppError(400, 'missing_name', 'Nama kampanye wajib diisi.');
  const currency = String(input.currency || workspace.currency).toUpperCase();
  if (!isValidCurrency(currency)) throw new AppError(400, 'invalid_currency', 'Kode mata uang tidak valid.');
  const budget = input.budget_amount !== undefined && input.budget_amount !== null && input.budget_amount !== ''
    ? Number(input.budget_amount)
    : null;
  if (budget !== null && (!Number.isFinite(budget) || budget < 0)) {
    throw new AppError(400, 'invalid_budget', 'Anggaran harus angka valid >= 0.');
  }
  const dataset = DATASETS.includes(input.dataset) ? input.dataset : 'real';
  const id = newId('cmp');
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO campaigns (id, workspace_id, name, objective, start_date, end_date, budget_amount, currency, target_niche, status, dataset, created_by, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?)
  `).run(id, workspaceId, name, input.objective || null, input.start_date || null, input.end_date || null, budget, currency, input.target_niche || null, dataset, userId, now, now);

  writeAuditEvent(db, {
    workspaceId,
    actorId: userId,
    action: 'campaign.created',
    targetType: 'campaign',
    targetId: id,
    metadata: { name, currency, dataset },
  });
  return getCampaign(db, userId, workspaceId, id);
}

export function listCampaigns(db, userId, workspaceId, dataset = null) {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  const rows = dataset
    ? db.prepare('SELECT * FROM campaigns WHERE workspace_id = ? AND dataset = ? ORDER BY created_at DESC').all(workspaceId, dataset)
    : db.prepare('SELECT * FROM campaigns WHERE workspace_id = ? ORDER BY created_at DESC').all(workspaceId);
  return rows.map((c) => {
    const { cnt } = db.prepare('SELECT COUNT(*) AS cnt FROM campaign_profiles WHERE campaign_id = ?').get(c.id);
    return { ...c, profile_count: cnt };
  });
}

export function getCampaign(db, userId, workspaceId, campaignId) {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  const camp = db.prepare('SELECT * FROM campaigns WHERE id = ? AND workspace_id = ?').get(campaignId, workspaceId);
  if (!camp) throw new AppError(404, 'campaign_not_found', 'Kampanye tidak ditemukan.');
  const profiles = db.prepare(`
    SELECT cp.*, sp.platform, sp.handle, sp.display_name, sp.dataset
    FROM campaign_profiles cp
    JOIN social_profiles sp ON sp.id = cp.profile_id
    WHERE cp.campaign_id = ?
  `).all(campaignId).map((r) => ({
    ...r,
    expected_metrics: JSON.parse(r.expected_metrics_json || '{}'),
    deliverables: db.prepare('SELECT * FROM campaign_deliverables WHERE campaign_profile_id = ?').all(r.id),
  }));
  const posts = db.prepare('SELECT * FROM campaign_posts WHERE campaign_id = ? ORDER BY created_at DESC').all(campaignId);

  // Never silently sum fees across different currencies (OQ-06)
  const feeTotalsByCurrency = {};
  for (const p of profiles) {
    if (p.fee_amount !== null && Number.isFinite(Number(p.fee_amount))) {
      const cur = p.currency || camp.currency;
      feeTotalsByCurrency[cur] = (feeTotalsByCurrency[cur] || 0) + Number(p.fee_amount);
    }
  }
  return { ...camp, profiles, posts, fee_totals_by_currency: feeTotalsByCurrency };
}

export function addProfileToCampaign(db, userId, workspaceId, campaignId, input) {
  requireWorkspaceRole(db, userId, workspaceId, 'analyst');
  const camp = db.prepare('SELECT * FROM campaigns WHERE id = ? AND workspace_id = ?').get(campaignId, workspaceId);
  if (!camp) throw new AppError(404, 'campaign_not_found', 'Kampanye tidak ditemukan.');
  const profile = db.prepare('SELECT * FROM social_profiles WHERE id = ? AND workspace_id = ?').get(input.profile_id, workspaceId);
  if (!profile) throw new AppError(404, 'profile_not_found', 'Profil tidak ditemukan pada workspace ini.');
  if (profile.dataset !== camp.dataset) {
    throw new AppError(400, 'dataset_mismatch', 'Profil demo tidak dapat dimasukkan ke kampanye data nyata.');
  }
  const status = CAMPAIGN_PROFILE_STATUSES.includes(input.status) ? input.status : 'shortlisted';
  const fee = input.fee_amount !== undefined && input.fee_amount !== null && input.fee_amount !== ''
    ? Number(input.fee_amount)
    : null;
  if (fee !== null && (!Number.isFinite(fee) || fee < 0)) {
    throw new AppError(400, 'invalid_fee', 'Biaya harus angka valid >= 0.');
  }
  const id = newId('cp');
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO campaign_profiles (id, campaign_id, workspace_id, profile_id, status, fee_amount, currency, expected_metrics_json, notes, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(campaign_id, profile_id) DO UPDATE SET
      status = excluded.status, fee_amount = excluded.fee_amount, currency = excluded.currency, notes = excluded.notes, updated_at = excluded.updated_at
  `).run(id, campaignId, workspaceId, profile.id, status, fee, (input.currency || camp.currency).toUpperCase(), JSON.stringify(input.expected_metrics || {}), input.notes || null, now);

  return getCampaign(db, userId, workspaceId, campaignId);
}

export function addDeliverable(db, userId, workspaceId, campaignProfileId, input) {
  requireWorkspaceRole(db, userId, workspaceId, 'analyst');
  const cp = db.prepare('SELECT * FROM campaign_profiles WHERE id = ? AND workspace_id = ?').get(campaignProfileId, workspaceId);
  if (!cp) throw new AppError(404, 'campaign_profile_not_found', 'Kandidat kampanye tidak ditemukan.');
  const qty = Number(input.quantity || 1);
  if (!Number.isInteger(qty) || qty <= 0) throw new AppError(400, 'invalid_quantity', 'Jumlah deliverable harus bilangan bulat > 0.');
  const id = newId('dlv');
  db.prepare(`
    INSERT INTO campaign_deliverables (id, campaign_profile_id, workspace_id, content_type, quantity, unit, due_date, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'planned')
  `).run(id, campaignProfileId, workspaceId, String(input.content_type || 'reel_short'), qty, String(input.unit || 'post'), input.due_date || null);
  return db.prepare('SELECT * FROM campaign_deliverables WHERE id = ?').get(id);
}
