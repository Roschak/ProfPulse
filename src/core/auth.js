import {
  ROLE_RANK,
  ROLES,
  WORKSPACE_PURPOSES,
  PLATFORMS,
  isValidCurrency,
  isValidTimezone,
} from '../config.js';
import {
  AppError,
  hashPassword,
  verifyPassword,
  newId,
  randomToken,
  redactMetadata,
  sha256,
} from './crypto.js';
import { withTransaction } from '../db/database.js';

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const INVITE_TTL_MS = 1000 * 60 * 60 * 24 * 7;
const EXPORT_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function writeAuditEvent(db, { workspaceId = null, actorId = null, action, targetType, targetId = null, metadata = {} }) {
  const id = newId('aud');
  db.prepare(`
    INSERT INTO audit_events (id, workspace_id, actor_id, action, target_type, target_id, metadata_redacted, occurred_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    workspaceId,
    actorId,
    action,
    targetType,
    targetId,
    JSON.stringify(redactMetadata(metadata)),
    new Date().toISOString(),
  );
  return id;
}

export function registerUser(db, { email, password, displayName }) {
  const emailNormalized = normalizeEmail(email);
  if (!emailNormalized || !emailNormalized.includes('@')) {
    throw new AppError(400, 'invalid_email', 'Alamat email tidak valid.');
  }
  if (typeof password !== 'string' || password.length < 8) {
    throw new AppError(400, 'weak_password', 'Password minimal 8 karakter.');
  }
  const name = String(displayName || emailNormalized.split('@')[0]).trim();
  if (!name) throw new AppError(400, 'invalid_name', 'Nama tampilan wajib diisi.');

  const existing = db.prepare('SELECT id FROM users WHERE email_normalized = ?').get(emailNormalized);
  if (existing) {
    throw new AppError(409, 'email_exists', 'Tidak dapat mendaftar dengan email tersebut.');
  }
  const id = newId('usr');
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO users (id, email_normalized, display_name, password_hash, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, emailNormalized, name, hashPassword(password), now);

  return { id, email: emailNormalized, display_name: name, created_at: now };
}

export function createSession(db, userId, activeWorkspaceId = null) {
  const token = randomToken(32);
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_MS);
  const id = newId('ses');
  db.prepare(`
    INSERT INTO sessions (id, user_id, token_hash, active_workspace_id, created_at, expires_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, userId, sha256(token), activeWorkspaceId, now.toISOString(), expires.toISOString());
  return { id, token, expires_at: expires.toISOString() };
}

export function loginUser(db, { email, password, oldToken = null }) {
  const emailNormalized = normalizeEmail(email);
  const user = db.prepare('SELECT * FROM users WHERE email_normalized = ?').get(emailNormalized);
  // Generic error to avoid email enumeration
  if (!user || !verifyPassword(password, user.password_hash)) {
    throw new AppError(401, 'invalid_credentials', 'Email atau password tidak sesuai.');
  }
  // Session fixation protection: revoke old session and issue a brand new token
  if (oldToken) {
    db.prepare('UPDATE sessions SET revoked_at = ? WHERE token_hash = ?').run(new Date().toISOString(), sha256(oldToken));
  }
  const firstMembership = db.prepare(`
    SELECT wm.workspace_id FROM workspace_members wm
    JOIN workspaces w ON w.id = wm.workspace_id
    WHERE wm.user_id = ? AND wm.status = 'active' AND w.status = 'active'
    ORDER BY wm.joined_at ASC LIMIT 1
  `).get(user.id);
  const session = createSession(db, user.id, firstMembership?.workspace_id || null);
  return {
    user: { id: user.id, email: user.email_normalized, display_name: user.display_name },
    session,
  };
}

export function getSessionUser(db, token) {
  if (!token) return null;
  const row = db.prepare(`
    SELECT s.id AS session_id, s.user_id, s.active_workspace_id, s.expires_at, s.revoked_at,
           u.email_normalized AS email, u.display_name
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ?
  `).get(sha256(token));
  if (!row || row.revoked_at) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) return null;
  return row;
}

export function logoutSession(db, token) {
  if (!token) return;
  db.prepare('UPDATE sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL')
    .run(new Date().toISOString(), sha256(token));
}

export function requireAuth(db, token) {
  const session = getSessionUser(db, token);
  if (!session) throw new AppError(401, 'unauthenticated', 'Sesi tidak valid atau telah berakhir.');
  return session;
}

export function requireWorkspaceRole(db, userId, workspaceId, minRole = 'viewer') {
  const ws = db.prepare("SELECT * FROM workspaces WHERE id = ? AND status = 'active'").get(workspaceId);
  if (!ws) {
    throw new AppError(404, 'workspace_not_found', 'Workspace tidak ditemukan.');
  }
  const member = db.prepare(`
    SELECT * FROM workspace_members
    WHERE workspace_id = ? AND user_id = ? AND status = 'active'
  `).get(workspaceId, userId);
  if (!member) {
    writeAuditEvent(db, {
      workspaceId,
      actorId: userId,
      action: 'access.denied',
      targetType: 'workspace',
      targetId: workspaceId,
      metadata: { reason: 'not_member', required_role: minRole },
    });
    // Return 404 to avoid leaking workspace existence to non-members (FR-01-05)
    throw new AppError(404, 'workspace_not_found', 'Workspace tidak ditemukan.');
  }
  if ((ROLE_RANK[member.role] || 0) < (ROLE_RANK[minRole] || 99)) {
    writeAuditEvent(db, {
      workspaceId,
      actorId: userId,
      action: 'access.forbidden',
      targetType: 'workspace',
      targetId: workspaceId,
      metadata: { role: member.role, required_role: minRole },
    });
    throw new AppError(403, 'forbidden', `Aksi ini membutuhkan role minimal ${minRole}.`);
  }
  return { workspace: ws, member };
}

export function createWorkspace(db, userId, { name, purpose = 'agency', timezone = 'Asia/Jakarta', currency = 'IDR', selected_platforms = [], consent_accepted = false }) {
  const cleanName = String(name || '').trim();
  if (!cleanName || cleanName.length > 120) {
    throw new AppError(400, 'invalid_workspace_name', 'Nama workspace wajib 1–120 karakter.');
  }
  if (!WORKSPACE_PURPOSES.includes(purpose)) {
    throw new AppError(400, 'invalid_purpose', 'Tujuan workspace tidak valid.');
  }
  if (!isValidTimezone(timezone)) {
    throw new AppError(400, 'invalid_timezone', 'Zona waktu IANA tidak valid.');
  }
  const upperCurrency = String(currency || '').toUpperCase();
  if (!isValidCurrency(upperCurrency)) {
    throw new AppError(400, 'invalid_currency', 'Kode mata uang ISO 4217 tidak valid.');
  }
  const validPlatforms = Array.isArray(selected_platforms)
    ? selected_platforms.filter((p) => PLATFORMS.includes(p))
    : [];

  return withTransaction(db, () => {
    const id = newId('ws');
    const now = new Date().toISOString();
    const onboardingState = {
      data_paths_acknowledged: Boolean(consent_accepted),
      platforms_selected: validPlatforms.length > 0,
      completed: Boolean(consent_accepted && validPlatforms.length > 0),
    };
    db.prepare(`
      INSERT INTO workspaces
        (id, name, purpose, timezone, currency, status, onboarding_state, selected_platforms_json, consent_version, consented_at, created_by, created_at)
      VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      cleanName,
      purpose,
      timezone,
      upperCurrency,
      JSON.stringify(onboardingState),
      JSON.stringify(validPlatforms),
      consent_accepted ? '1' : null,
      consent_accepted ? now : null,
      userId,
      now,
    );
    db.prepare(`
      INSERT INTO workspace_members (workspace_id, user_id, role, status, invited_by, joined_at)
      VALUES (?, ?, 'owner', 'active', ?, ?)
    `).run(id, userId, userId, now);

    db.prepare(`
      INSERT INTO freshness_policies (workspace_id, context, fresh_hours, stale_days)
      VALUES (?, 'default', 24, 7)
    `).run(id);

    writeAuditEvent(db, {
      workspaceId: id,
      actorId: userId,
      action: 'workspace.created',
      targetType: 'workspace',
      targetId: id,
      metadata: { name: cleanName, purpose, timezone, currency: upperCurrency },
    });

    return formatWorkspace(db.prepare('SELECT * FROM workspaces WHERE id = ?').get(id), 'owner');
  });
}

export function formatWorkspace(ws, role = null) {
  if (!ws) return null;
  return {
    id: ws.id,
    name: ws.name,
    purpose: ws.purpose,
    timezone: ws.timezone,
    currency: ws.currency,
    status: ws.status,
    role,
    onboarding_state: JSON.parse(ws.onboarding_state || '{}'),
    selected_platforms: JSON.parse(ws.selected_platforms_json || '[]'),
    consent_version: ws.consent_version,
    consented_at: ws.consented_at,
    ai_enabled: Boolean(ws.ai_enabled),
    ai_consented_at: ws.ai_consented_at,
    retention_policy: JSON.parse(ws.retention_policy_json || '{}'),
    created_at: ws.created_at,
  };
}

export function listUserWorkspaces(db, userId) {
  const rows = db.prepare(`
    SELECT w.*, wm.role FROM workspaces w
    JOIN workspace_members wm ON wm.workspace_id = w.id
    WHERE wm.user_id = ? AND wm.status = 'active' AND w.status = 'active'
    ORDER BY w.created_at ASC
  `).all(userId);
  return rows.map((r) => formatWorkspace(r, r.role));
}

export function updateWorkspace(db, userId, workspaceId, patch) {
  const { workspace } = requireWorkspaceRole(db, userId, workspaceId, 'admin');
  const nextName = patch.name !== undefined ? String(patch.name).trim() : workspace.name;
  if (!nextName || nextName.length > 120) {
    throw new AppError(400, 'invalid_workspace_name', 'Nama workspace wajib 1–120 karakter.');
  }
  const nextTz = patch.timezone !== undefined ? patch.timezone : workspace.timezone;
  if (!isValidTimezone(nextTz)) throw new AppError(400, 'invalid_timezone', 'Zona waktu IANA tidak valid.');
  const nextCurrency = patch.currency !== undefined ? String(patch.currency).toUpperCase() : workspace.currency;
  if (!isValidCurrency(nextCurrency)) throw new AppError(400, 'invalid_currency', 'Kode mata uang tidak valid.');
  const nextPurpose = patch.purpose !== undefined ? patch.purpose : workspace.purpose;
  if (!WORKSPACE_PURPOSES.includes(nextPurpose)) throw new AppError(400, 'invalid_purpose', 'Tujuan tidak valid.');

  const currentPlatforms = JSON.parse(workspace.selected_platforms_json || '[]');
  const nextPlatforms = Array.isArray(patch.selected_platforms)
    ? patch.selected_platforms.filter((p) => PLATFORMS.includes(p))
    : currentPlatforms;

  const currentOnboarding = JSON.parse(workspace.onboarding_state || '{}');
  const nextConsentAt = patch.consent_accepted && !workspace.consented_at
    ? new Date().toISOString()
    : workspace.consented_at;
  const nextConsentVersion = patch.consent_accepted ? (workspace.consent_version || '1') : workspace.consent_version;
  const nextOnboarding = {
    ...currentOnboarding,
    data_paths_acknowledged: Boolean(patch.consent_accepted ?? currentOnboarding.data_paths_acknowledged),
    platforms_selected: nextPlatforms.length > 0,
    completed: Boolean((patch.consent_accepted ?? currentOnboarding.data_paths_acknowledged) && nextPlatforms.length > 0),
  };

  db.prepare(`
    UPDATE workspaces
    SET name = ?, purpose = ?, timezone = ?, currency = ?, selected_platforms_json = ?,
        onboarding_state = ?, consent_version = ?, consented_at = ?
    WHERE id = ?
  `).run(
    nextName, nextPurpose, nextTz, nextCurrency, JSON.stringify(nextPlatforms),
    JSON.stringify(nextOnboarding), nextConsentVersion, nextConsentAt, workspaceId,
  );

  writeAuditEvent(db, {
    workspaceId,
    actorId: userId,
    action: 'workspace.updated',
    targetType: 'workspace',
    targetId: workspaceId,
    metadata: { name: nextName, timezone: nextTz, currency: nextCurrency },
  });

  const { member } = requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  return formatWorkspace(db.prepare('SELECT * FROM workspaces WHERE id = ?').get(workspaceId), member.role);
}

export function listMembers(db, userId, workspaceId) {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  return db.prepare(`
    SELECT wm.workspace_id, wm.user_id, wm.role, wm.status, wm.joined_at,
           u.email_normalized AS email, u.display_name
    FROM workspace_members wm
    JOIN users u ON u.id = wm.user_id
    WHERE wm.workspace_id = ?
    ORDER BY wm.joined_at ASC
  `).all(workspaceId);
}

export function createInvitation(db, userId, workspaceId, { email, role }) {
  requireWorkspaceRole(db, userId, workspaceId, 'admin');
  const emailNormalized = normalizeEmail(email);
  if (!emailNormalized || !emailNormalized.includes('@')) {
    throw new AppError(400, 'invalid_email', 'Email undangan tidak valid.');
  }
  if (!['admin', 'analyst', 'viewer'].includes(role)) {
    throw new AppError(400, 'invalid_role', 'Role undangan harus admin, analyst, atau viewer.');
  }
  const rawToken = randomToken(24);
  const id = newId('inv');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + INVITE_TTL_MS).toISOString();
  db.prepare(`
    INSERT INTO invitations (id, workspace_id, email_normalized, role, token_hash, invited_by, created_at, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, workspaceId, emailNormalized, role, sha256(rawToken), userId, now.toISOString(), expiresAt);

  writeAuditEvent(db, {
    workspaceId,
    actorId: userId,
    action: 'member.invited',
    targetType: 'invitation',
    targetId: id,
    metadata: { email: emailNormalized, role, expires_at: expiresAt },
  });

  // Raw token is returned ONCE to the inviter; only token_hash is stored in DB.
  return { id, workspace_id: workspaceId, email: emailNormalized, role, expires_at: expiresAt, invite_token: rawToken };
}

export function acceptInvitation(db, userId, userEmail, rawToken) {
  if (!rawToken) throw new AppError(400, 'missing_token', 'Token undangan wajib diisi.');
  const inv = db.prepare('SELECT * FROM invitations WHERE token_hash = ?').get(sha256(rawToken));
  if (!inv || inv.revoked_at || inv.accepted_at) {
    throw new AppError(400, 'invalid_invitation', 'Undangan tidak valid atau sudah digunakan.');
  }
  if (new Date(inv.expires_at).getTime() <= Date.now()) {
    throw new AppError(400, 'invitation_expired', 'Undangan telah kedaluwarsa.');
  }
  if (normalizeEmail(userEmail) !== inv.email_normalized) {
    throw new AppError(403, 'invitation_email_mismatch', 'Email akun tidak cocok dengan undangan.');
  }
  return withTransaction(db, () => {
    const now = new Date().toISOString();
    db.prepare('UPDATE invitations SET accepted_at = ? WHERE id = ?').run(now, inv.id);
    db.prepare(`
      INSERT INTO workspace_members (workspace_id, user_id, role, status, invited_by, joined_at)
      VALUES (?, ?, ?, 'active', ?, ?)
      ON CONFLICT(workspace_id, user_id) DO UPDATE SET role = excluded.role, status = 'active'
    `).run(inv.workspace_id, userId, inv.role, inv.invited_by, now);

    writeAuditEvent(db, {
      workspaceId: inv.workspace_id,
      actorId: userId,
      action: 'member.joined',
      targetType: 'workspace_member',
      targetId: userId,
      metadata: { role: inv.role },
    });
    return { workspace_id: inv.workspace_id, role: inv.role, joined_at: now };
  });
}

export function changeMemberRole(db, actorId, workspaceId, targetUserId, newRole) {
  requireWorkspaceRole(db, actorId, workspaceId, 'admin');
  if (!ROLES.includes(newRole)) {
    throw new AppError(400, 'invalid_role', 'Role tidak valid.');
  }
  const target = db.prepare(`
    SELECT * FROM workspace_members WHERE workspace_id = ? AND user_id = ? AND status = 'active'
  `).get(workspaceId, targetUserId);
  if (!target) throw new AppError(404, 'member_not_found', 'Anggota tidak ditemukan.');

  if (target.role === 'owner' && newRole !== 'owner') {
    const { cnt } = db.prepare(`
      SELECT COUNT(*) AS cnt FROM workspace_members
      WHERE workspace_id = ? AND role = 'owner' AND status = 'active'
    `).get(workspaceId);
    if (cnt <= 1) {
      throw new AppError(409, 'last_owner_required', 'Workspace wajib memiliki minimal satu owner aktif.');
    }
  }

  db.prepare('UPDATE workspace_members SET role = ? WHERE workspace_id = ? AND user_id = ?')
    .run(newRole, workspaceId, targetUserId);

  writeAuditEvent(db, {
    workspaceId,
    actorId,
    action: 'member.role_changed',
    targetType: 'workspace_member',
    targetId: targetUserId,
    metadata: { from: target.role, to: newRole },
  });
  return { workspace_id: workspaceId, user_id: targetUserId, role: newRole };
}

export function exportWorkspaceData(db, actorId, workspaceId) {
  const { workspace } = requireWorkspaceRole(db, actorId, workspaceId, 'admin');
  const data = {
    workspace: formatWorkspace(workspace),
    social_profiles: db.prepare('SELECT * FROM social_profiles WHERE workspace_id = ?').all(workspaceId),
    profile_metric_snapshots: db.prepare('SELECT * FROM profile_metric_snapshots WHERE workspace_id = ?').all(workspaceId),
    posts: db.prepare('SELECT * FROM posts WHERE workspace_id = ?').all(workspaceId),
    post_metric_snapshots: db.prepare('SELECT * FROM post_metric_snapshots WHERE workspace_id = ?').all(workspaceId),
    calculations: db.prepare('SELECT * FROM calculations WHERE workspace_id = ?').all(workspaceId),
    campaigns: db.prepare('SELECT * FROM campaigns WHERE workspace_id = ?').all(workspaceId),
    reports: db.prepare('SELECT id, workspace_id, type, title, dataset, params_json, data_cutoff, generated_at FROM reports WHERE workspace_id = ?').all(workspaceId),
    audit_events: db.prepare('SELECT id, actor_id, action, target_type, target_id, metadata_redacted, occurred_at FROM audit_events WHERE workspace_id = ?').all(workspaceId),
  };
  const manifest = {
    schema_version: '1',
    exported_at: new Date().toISOString(),
    workspace_id: workspaceId,
    counts: Object.fromEntries(
      Object.entries(data).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.length]),
    ),
  };
  const id = newId('exp');
  const downloadToken = randomToken(24);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + EXPORT_TTL_MS).toISOString();
  db.prepare(`
    INSERT INTO data_export_jobs (id, workspace_id, requested_by, status, token_hash, manifest_json, payload_json, created_at, expires_at)
    VALUES (?, ?, ?, 'ready', ?, ?, ?, ?, ?)
  `).run(id, workspaceId, actorId, sha256(downloadToken), JSON.stringify(manifest), JSON.stringify({ manifest, data }), now.toISOString(), expiresAt);

  writeAuditEvent(db, {
    workspaceId,
    actorId,
    action: 'workspace.exported',
    targetType: 'data_export_job',
    targetId: id,
    metadata: manifest.counts,
  });

  return { id, status: 'ready', manifest, expires_at: expiresAt, download_token: downloadToken };
}

export function downloadWorkspaceExport(db, actorId, workspaceId, jobId, token) {
  requireWorkspaceRole(db, actorId, workspaceId, 'admin');
  const job = db.prepare('SELECT * FROM data_export_jobs WHERE id = ? AND workspace_id = ?').get(jobId, workspaceId);
  if (!job) throw new AppError(404, 'export_not_found', 'Ekspor tidak ditemukan.');
  if (sha256(token || '') !== job.token_hash) {
    throw new AppError(403, 'invalid_export_token', 'Token unduhan tidak valid.');
  }
  if (new Date(job.expires_at).getTime() <= Date.now()) {
    throw new AppError(410, 'export_expired', 'Tautan unduhan telah kedaluwarsa.');
  }
  return JSON.parse(job.payload_json);
}

export function deleteWorkspace(db, actorId, workspaceId, confirmName) {
  const { workspace } = requireWorkspaceRole(db, actorId, workspaceId, 'owner');
  if (String(confirmName || '').trim() !== workspace.name) {
    throw new AppError(400, 'confirm_name_mismatch', 'Ketik ulang nama workspace secara persis untuk mengonfirmasi penghapusan.');
  }
  return withTransaction(db, () => {
    const now = new Date().toISOString();
    // Revoke OAuth tokens and stop connections before deletion (FR-01-09)
    db.prepare('DELETE FROM oauth_credentials WHERE connection_id IN (SELECT id FROM platform_connections WHERE workspace_id = ?)').run(workspaceId);
    db.prepare("UPDATE platform_connections SET status = 'revoked', revoked_at = ? WHERE workspace_id = ?").run(now, workspaceId);
    db.prepare("UPDATE workspaces SET status = 'deleted', deleted_at = ? WHERE id = ?").run(now, workspaceId);
    db.prepare('DELETE FROM social_profiles WHERE workspace_id = ?').run(workspaceId);
    db.prepare('DELETE FROM campaigns WHERE workspace_id = ?').run(workspaceId);
    db.prepare('DELETE FROM reports WHERE workspace_id = ?').run(workspaceId);
    db.prepare('DELETE FROM data_export_jobs WHERE workspace_id = ?').run(workspaceId);
    db.prepare('UPDATE sessions SET active_workspace_id = NULL WHERE active_workspace_id = ?').run(workspaceId);

    writeAuditEvent(db, {
      workspaceId,
      actorId,
      action: 'workspace.deleted',
      targetType: 'workspace',
      targetId: workspaceId,
      metadata: { name_hash: sha256(workspace.name).slice(0, 12) },
    });
    return { deleted: true, workspace_id: workspaceId, deleted_at: now };
  });
}

export function listAuditEvents(db, userId, workspaceId, limit = 100) {
  requireWorkspaceRole(db, userId, workspaceId, 'admin');
  return db.prepare(`
    SELECT id, workspace_id, actor_id, action, target_type, target_id, metadata_redacted, occurred_at
    FROM audit_events
    WHERE workspace_id = ?
    ORDER BY occurred_at DESC
    LIMIT ?
  `).all(workspaceId, Math.min(Math.max(1, Number(limit) || 100), 500)).map((r) => ({
    ...r,
    metadata: JSON.parse(r.metadata_redacted || '{}'),
  }));
}
