import { AppError, newId } from '../core/crypto.js';
import { requireWorkspaceRole, writeAuditEvent } from '../core/auth.js';
import { writeProfileMetricSnapshots } from '../core/metrics.js';
import { mapMockAdapterPayload } from './packs.js';
import { getDecryptedTokenInternal } from './oauth.js';

export function runSyncJob(db, userId, workspaceId, { connection_id, profile_id = null, simulate = null, idempotency_key = null, schedule_mode = 'manual' }) {
  requireWorkspaceRole(db, userId, workspaceId, 'analyst');
  const conn = db.prepare('SELECT * FROM platform_connections WHERE id = ? AND workspace_id = ?').get(connection_id, workspaceId);
  if (!conn) throw new AppError(404, 'connection_not_found', 'Koneksi tidak ditemukan.');

  if (idempotency_key) {
    const existing = db.prepare('SELECT * FROM sync_jobs WHERE idempotency_key = ? AND workspace_id = ?').get(idempotency_key, workspaceId);
    if (existing) return { ...existing, idempotent_replay: true };
  }

  const jobId = newId('syn');
  const startedAt = new Date().toISOString();

  // Failure path: revoked or expired token NEVER overwrites valid metrics (protocol 05 §7)
  if (conn.status === 'revoked') {
    db.prepare(`
      INSERT INTO sync_jobs (id, workspace_id, connection_id, schedule_mode, status, idempotency_key, error_code, error_message, started_at, finished_at)
      VALUES (?, ?, ?, ?, 'failed', ?, 'connection_revoked', 'Koneksi telah dicabut.', ?, ?)
    `).run(jobId, workspaceId, connection_id, schedule_mode, idempotency_key, startedAt, new Date().toISOString());
    return db.prepare('SELECT * FROM sync_jobs WHERE id = ?').get(jobId);
  }

  const credState = getDecryptedTokenInternal(db, connection_id);
  if (!credState || credState.expired) {
    db.prepare("UPDATE platform_connections SET status = 'needs_reauth' WHERE id = ?").run(connection_id);
    db.prepare(`
      INSERT INTO sync_jobs (id, workspace_id, connection_id, schedule_mode, status, idempotency_key, error_code, error_message, started_at, finished_at)
      VALUES (?, ?, ?, ?, 'failed', ?, 'token_expired', 'Token kedaluwarsa; perlu otorisasi ulang. Data lama dipertahankan.', ?, ?)
    `).run(jobId, workspaceId, connection_id, schedule_mode, idempotency_key, startedAt, new Date().toISOString());
    return db.prepare('SELECT * FROM sync_jobs WHERE id = ?').get(jobId);
  }

  if (simulate === 'rate_limit') {
    db.prepare(`
      INSERT INTO sync_jobs (id, workspace_id, connection_id, schedule_mode, status, idempotency_key, error_code, error_message, started_at, finished_at)
      VALUES (?, ?, ?, ?, 'rate_limited', ?, 'http_429', 'Rate limit platform tercapai; coba ulang nanti. Data valid lama tidak diubah.', ?, ?)
    `).run(jobId, workspaceId, connection_id, schedule_mode, idempotency_key, startedAt, new Date().toISOString());
    return db.prepare('SELECT * FROM sync_jobs WHERE id = ?').get(jobId);
  }

  if (simulate === 'error') {
    db.prepare(`
      INSERT INTO sync_jobs (id, workspace_id, connection_id, schedule_mode, status, idempotency_key, error_code, error_message, started_at, finished_at)
      VALUES (?, ?, ?, ?, 'failed', ?, 'upstream_error', 'Gagal menghubungi platform. Data valid lama tidak diubah.', ?, ?)
    `).run(jobId, workspaceId, connection_id, schedule_mode, idempotency_key, startedAt, new Date().toISOString());
    return db.prepare('SELECT * FROM sync_jobs WHERE id = ?').get(jobId);
  }

  // Contract mock execution (clearly labeled non-live)
  const payload = mapMockAdapterPayload(conn.platform, conn.external_account_id);
  let written = 0;
  if (profile_id) {
    const snaps = payload.profile_metrics.map((m, idx) => ({
      ...m,
      idempotency_key: idempotency_key ? `${idempotency_key}:${idx}` : `${jobId}:${idx}`,
      dataset: 'real',
    }));
    const saved = writeProfileMetricSnapshots(db, workspaceId, profile_id, snaps);
    written = saved.length;
  }
  const finishedAt = new Date().toISOString();
  db.prepare(`
    INSERT INTO sync_jobs (id, workspace_id, connection_id, schedule_mode, status, idempotency_key, metrics_written, started_at, finished_at)
    VALUES (?, ?, ?, ?, 'succeeded', ?, ?, ?, ?)
  `).run(jobId, workspaceId, connection_id, schedule_mode, idempotency_key, written, startedAt, finishedAt);
  db.prepare('UPDATE platform_connections SET last_sync_at = ? WHERE id = ?').run(finishedAt, connection_id);

  writeAuditEvent(db, {
    workspaceId,
    actorId: userId,
    action: 'sync.completed',
    targetType: 'sync_job',
    targetId: jobId,
    metadata: { platform: conn.platform, adapter_mode: 'contract_mock', metrics_written: written },
  });
  return { ...db.prepare('SELECT * FROM sync_jobs WHERE id = ?').get(jobId), adapter_mode: 'contract_mock' };
}

export function listSyncJobs(db, userId, workspaceId) {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  return db.prepare(`
    SELECT sj.*, pc.platform, pc.external_account_id
    FROM sync_jobs sj
    JOIN platform_connections pc ON pc.id = sj.connection_id
    WHERE sj.workspace_id = ?
    ORDER BY sj.started_at DESC LIMIT 50
  `).all(workspaceId);
}
