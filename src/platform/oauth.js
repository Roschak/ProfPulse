import { PLATFORM_CAPABILITIES } from '../config.js';
import { AppError, decryptSecret, encryptSecret, newId, randomToken, sha256 } from '../core/crypto.js';
import { requireWorkspaceRole, writeAuditEvent } from '../core/auth.js';

export function startOAuthConnection(db, userId, workspaceId, { platform, external_account_id, scopes = ['read_profile', 'read_insights'] }) {
  requireWorkspaceRole(db, userId, workspaceId, 'admin');
  if (!PLATFORM_CAPABILITIES[platform]) {
    throw new AppError(400, 'invalid_platform', `Platform tidak didukung: ${platform}`);
  }
  const acctId = String(external_account_id || '').trim();
  if (!acctId) throw new AppError(400, 'missing_account_id', 'external_account_id wajib diisi.');

  const state = randomToken(24);
  const codeVerifier = randomToken(32);
  const id = newId('con');
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO platform_connections
      (id, workspace_id, platform, external_account_id, display_name, scopes_json, status,
       oauth_state_hash, code_verifier_hash, connected_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)
  `).run(id, workspaceId, platform, acctId, `${platform}:${acctId}`, JSON.stringify(scopes), sha256(state), sha256(codeVerifier), userId, now);

  writeAuditEvent(db, {
    workspaceId,
    actorId: userId,
    action: 'connection.oauth_started',
    targetType: 'platform_connection',
    targetId: id,
    metadata: { platform, external_account_id: acctId, scopes },
  });

  // Never store raw state/verifier in DB; return once to caller for redirect/callback verification.
  return {
    connection_id: id,
    platform,
    status: 'pending',
    oauth_state: state,
    code_verifier: codeVerifier,
    authorize_note: 'Gunakan OAuth resmi platform bila kredensial developer tersedia.',
  };
}

export function completeOAuthCallback(db, userId, workspaceId, { connection_id, oauth_state, access_token, expires_in_seconds = 3600 }) {
  requireWorkspaceRole(db, userId, workspaceId, 'admin');
  const conn = db.prepare('SELECT * FROM platform_connections WHERE id = ? AND workspace_id = ?').get(connection_id, workspaceId);
  if (!conn) throw new AppError(404, 'connection_not_found', 'Koneksi tidak ditemukan.');
  if (conn.status === 'revoked') throw new AppError(409, 'connection_revoked', 'Koneksi sudah dicabut.');
  if (!oauth_state || sha256(oauth_state) !== conn.oauth_state_hash) {
    writeAuditEvent(db, {
      workspaceId,
      actorId: userId,
      action: 'connection.csrf_mismatch',
      targetType: 'platform_connection',
      targetId: connection_id,
    });
    throw new AppError(403, 'invalid_oauth_state', 'State OAuth tidak valid (perlindungan CSRF).');
  }
  if (!access_token || String(access_token).length < 8) {
    throw new AppError(400, 'invalid_access_token', 'Token akses tidak valid.');
  }

  const encrypted = encryptSecret(access_token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + Number(expires_in_seconds) * 1000).toISOString();

  db.prepare(`
    INSERT INTO oauth_credentials (id, connection_id, ciphertext, iv, auth_tag, key_version, expires_at, refreshed_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(connection_id) DO UPDATE SET
      ciphertext = excluded.ciphertext, iv = excluded.iv, auth_tag = excluded.auth_tag,
      key_version = excluded.key_version, expires_at = excluded.expires_at, refreshed_at = excluded.refreshed_at
  `).run(newId('crd'), conn.id, encrypted.ciphertext, encrypted.iv, encrypted.auth_tag, encrypted.key_version, expiresAt, now.toISOString());

  db.prepare(`
    UPDATE platform_connections
    SET status = 'active', connected_at = ?, oauth_state_hash = NULL, code_verifier_hash = NULL
    WHERE id = ?
  `).run(now.toISOString(), conn.id);

  writeAuditEvent(db, {
    workspaceId,
    actorId: userId,
    action: 'connection.activated',
    targetType: 'platform_connection',
    targetId: conn.id,
    metadata: { platform: conn.platform, key_version: encrypted.key_version, expires_at: expiresAt },
  });

  // Never return token or ciphertext to clients!
  return getConnectionSafe(db, conn.id, workspaceId);
}

export function getConnectionSafe(db, connectionId, workspaceId) {
  const row = db.prepare(`
    SELECT id, workspace_id, platform, external_account_id, display_name, scopes_json, status,
           connected_by, connected_at, last_sync_at, revoked_at, created_at
    FROM platform_connections WHERE id = ? AND workspace_id = ?
  `).get(connectionId, workspaceId);
  if (!row) return null;
  const cred = db.prepare('SELECT key_version, expires_at, refreshed_at FROM oauth_credentials WHERE connection_id = ?').get(row.id);
  return {
    ...row,
    scopes: JSON.parse(row.scopes_json || '[]'),
    has_credential: Boolean(cred),
    credential_meta: cred || null,
  };
}

export function listConnections(db, userId, workspaceId) {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  const rows = db.prepare('SELECT id FROM platform_connections WHERE workspace_id = ? ORDER BY created_at DESC').all(workspaceId);
  return rows.map((r) => getConnectionSafe(db, r.id, workspaceId));
}

export function revokeConnection(db, userId, workspaceId, connectionId) {
  requireWorkspaceRole(db, userId, workspaceId, 'admin');
  const conn = db.prepare('SELECT * FROM platform_connections WHERE id = ? AND workspace_id = ?').get(connectionId, workspaceId);
  if (!conn) throw new AppError(404, 'connection_not_found', 'Koneksi tidak ditemukan.');

  const now = new Date().toISOString();
  db.prepare('DELETE FROM oauth_credentials WHERE connection_id = ?').run(connectionId);
  db.prepare("UPDATE platform_connections SET status = 'revoked', revoked_at = ? WHERE id = ?").run(now, connectionId);

  writeAuditEvent(db, {
    workspaceId,
    actorId: userId,
    action: 'connection.revoked',
    targetType: 'platform_connection',
    targetId: connectionId,
    metadata: { platform: conn.platform },
  });
  return getConnectionSafe(db, connectionId, workspaceId);
}

// Internal-only helper for server-side sync workers.
export function getDecryptedTokenInternal(db, connectionId) {
  const cred = db.prepare('SELECT * FROM oauth_credentials WHERE connection_id = ?').get(connectionId);
  if (!cred) return null;
  if (cred.expires_at && new Date(cred.expires_at).getTime() <= Date.now()) {
    return { expired: true, token: null };
  }
  return { expired: false, token: decryptSecret(cred) };
}
