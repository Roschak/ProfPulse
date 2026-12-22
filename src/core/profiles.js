import {
  PLATFORMS,
  PROFILE_TYPES,
  PROFILE_STATUSES,
  SOURCE_TYPES,
  DATASETS,
} from '../config.js';
import { AppError, newId } from './crypto.js';
import { requireWorkspaceRole, writeAuditEvent } from './auth.js';

function normalizeHandle(handle) {
  return String(handle || '').trim().replace(/^@+/, '').toLowerCase();
}

export function formatProfile(row) {
  if (!row) return null;
  return {
    id: row.id,
    workspace_id: row.workspace_id,
    platform: row.platform,
    platform_profile_id: row.platform_profile_id,
    handle: row.handle,
    display_name: row.display_name,
    profile_url: row.profile_url,
    profile_type: row.profile_type,
    niche: row.niche,
    country: row.country,
    tier: row.tier,
    tags: JSON.parse(row.tags_json || '[]'),
    notes: row.notes,
    data_owner: row.data_owner,
    source_type: row.source_type,
    dataset: row.dataset,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function createProfile(db, userId, workspaceId, input) {
  requireWorkspaceRole(db, userId, workspaceId, 'analyst');
  const platform = String(input.platform || '').toLowerCase();
  if (!PLATFORMS.includes(platform)) {
    throw new AppError(400, 'invalid_platform', `Platform tidak didukung: ${platform}`);
  }
  const handle = normalizeHandle(input.handle);
  if (!handle) throw new AppError(400, 'invalid_handle', 'Handle profil wajib diisi.');
  const displayName = String(input.display_name || `@${handle}`).trim();
  const profileType = PROFILE_TYPES.includes(input.profile_type) ? input.profile_type : 'creator';
  const sourceType = SOURCE_TYPES.includes(input.source_type) ? input.source_type : 'user_import';
  const dataset = DATASETS.includes(input.dataset) ? input.dataset : (sourceType === 'demo' ? 'demo' : 'real');
  const status = PROFILE_STATUSES.includes(input.status) ? input.status : 'active';
  const tags = Array.isArray(input.tags)
    ? input.tags.map((t) => String(t).trim()).filter(Boolean)
    : [];

  const existing = db.prepare(`
    SELECT id FROM social_profiles
    WHERE workspace_id = ? AND platform = ? AND handle = ? AND dataset = ?
  `).get(workspaceId, platform, handle, dataset);
  if (existing) {
    throw new AppError(409, 'duplicate_profile', `Profil ${platform}/@${handle} sudah ada pada dataset ${dataset}.`);
  }

  const id = newId('prf');
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO social_profiles
      (id, workspace_id, platform, platform_profile_id, handle, display_name, profile_url,
       profile_type, niche, country, tier, tags_json, notes, data_owner, source_type, dataset, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, workspaceId, platform, input.platform_profile_id || null, handle, displayName,
    input.profile_url || null, profileType, input.niche || null, input.country || null,
    input.tier || null, JSON.stringify(tags), input.notes || null, input.data_owner || null,
    sourceType, dataset, status, now, now,
  );

  writeAuditEvent(db, {
    workspaceId,
    actorId: userId,
    action: 'profile.created',
    targetType: 'social_profile',
    targetId: id,
    metadata: { platform, handle, dataset },
  });
  return formatProfile(db.prepare('SELECT * FROM social_profiles WHERE id = ?').get(id));
}

export function listProfiles(db, userId, workspaceId, filters = {}) {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  const clauses = ['workspace_id = ?'];
  const params = [workspaceId];

  if (filters.dataset && DATASETS.includes(filters.dataset)) {
    clauses.push('dataset = ?');
    params.push(filters.dataset);
  }
  if (filters.platform && PLATFORMS.includes(filters.platform)) {
    clauses.push('platform = ?');
    params.push(filters.platform);
  }
  if (filters.status && PROFILE_STATUSES.includes(filters.status)) {
    clauses.push('status = ?');
    params.push(filters.status);
  }
  if (filters.niche) {
    clauses.push('LOWER(niche) = LOWER(?)');
    params.push(filters.niche);
  }
  if (filters.q) {
    const q = `%${String(filters.q).trim().toLowerCase()}%`;
    clauses.push('(LOWER(handle) LIKE ? OR LOWER(display_name) LIKE ? OR LOWER(tags_json) LIKE ?)');
    params.push(q, q, q);
  }

  const rows = db.prepare(`
    SELECT * FROM social_profiles WHERE ${clauses.join(' AND ')}
    ORDER BY created_at DESC
  `).all(...params);
  return rows.map(formatProfile);
}

export function getProfile(db, userId, workspaceId, profileId) {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  const row = db.prepare('SELECT * FROM social_profiles WHERE id = ? AND workspace_id = ?').get(profileId, workspaceId);
  if (!row) throw new AppError(404, 'profile_not_found', 'Profil tidak ditemukan.');
  return formatProfile(row);
}

export function updateProfile(db, userId, workspaceId, profileId, patch) {
  requireWorkspaceRole(db, userId, workspaceId, 'analyst');
  const current = db.prepare('SELECT * FROM social_profiles WHERE id = ? AND workspace_id = ?').get(profileId, workspaceId);
  if (!current) throw new AppError(404, 'profile_not_found', 'Profil tidak ditemukan.');

  const status = patch.status !== undefined ? patch.status : current.status;
  if (!PROFILE_STATUSES.includes(status)) {
    throw new AppError(400, 'invalid_status', 'Status profil tidak valid.');
  }
  const profileType = patch.profile_type !== undefined ? patch.profile_type : current.profile_type;
  if (!PROFILE_TYPES.includes(profileType)) {
    throw new AppError(400, 'invalid_profile_type', 'Jenis profil tidak valid.');
  }
  const tags = Array.isArray(patch.tags)
    ? patch.tags.map((t) => String(t).trim()).filter(Boolean)
    : JSON.parse(current.tags_json || '[]');

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE social_profiles
    SET display_name = ?, profile_url = ?, profile_type = ?, niche = ?, country = ?,
        tier = ?, tags_json = ?, notes = ?, data_owner = ?, status = ?, updated_at = ?
    WHERE id = ? AND workspace_id = ?
  `).run(
    patch.display_name ?? current.display_name,
    patch.profile_url ?? current.profile_url,
    profileType,
    patch.niche ?? current.niche,
    patch.country ?? current.country,
    patch.tier ?? current.tier,
    JSON.stringify(tags),
    patch.notes ?? current.notes,
    patch.data_owner ?? current.data_owner,
    status,
    now,
    profileId,
    workspaceId,
  );
  writeAuditEvent(db, {
    workspaceId,
    actorId: userId,
    action: 'profile.updated',
    targetType: 'social_profile',
    targetId: profileId,
    metadata: { status },
  });
  return formatProfile(db.prepare('SELECT * FROM social_profiles WHERE id = ?').get(profileId));
}

export function deleteProfile(db, userId, workspaceId, profileId) {
  requireWorkspaceRole(db, userId, workspaceId, 'admin');
  const existing = db.prepare('SELECT id FROM social_profiles WHERE id = ? AND workspace_id = ?').get(profileId, workspaceId);
  if (!existing) throw new AppError(404, 'profile_not_found', 'Profil tidak ditemukan.');
  db.prepare('DELETE FROM social_profiles WHERE id = ? AND workspace_id = ?').run(profileId, workspaceId);
  writeAuditEvent(db, {
    workspaceId,
    actorId: userId,
    action: 'profile.deleted',
    targetType: 'social_profile',
    targetId: profileId,
  });
  return { deleted: true, id: profileId };
}
