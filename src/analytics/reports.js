import { AppError, newId, randomToken, sha256 } from '../core/crypto.js';
import { requireWorkspaceRole, writeAuditEvent } from '../core/auth.js';
import { toCsv } from '../core/csv.js';
import { assertDatasetSeparated } from '../core/metrics.js';
import { getPerformanceDashboard } from './dashboard.js';
import { getProfileOverview } from './overview.js';
import { analyzePosts } from './posts.js';
import { generateSimplePdf } from './pdf.js';

export function createReport(db, userId, workspaceId, { type = 'dashboard', title, dataset = 'real', params = {} }) {
  requireWorkspaceRole(db, userId, workspaceId, 'analyst');
  assertDatasetSeparated(dataset);
  if (!['profile_overview', 'dashboard', 'comparison', 'campaign', 'posts'].includes(type)) {
    throw new AppError(400, 'invalid_report_type', 'Jenis laporan tidak valid.');
  }

  let snapshot;
  if (type === 'profile_overview' && params.profile_id) {
    snapshot = getProfileOverview(db, userId, workspaceId, params.profile_id, { dataset });
  } else if (type === 'posts') {
    snapshot = analyzePosts(db, userId, workspaceId, { ...params, dataset });
  } else {
    snapshot = getPerformanceDashboard(db, userId, workspaceId, { ...params, dataset });
  }

  const id = newId('rpt');
  const now = new Date().toISOString();
  const reportTitle = String(title || `Laporan ${type} (${dataset})`).trim();
  db.prepare(`
    INSERT INTO reports (id, workspace_id, type, title, dataset, params_json, snapshot_json, data_cutoff, generated_by, generated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, workspaceId, type, reportTitle, dataset, JSON.stringify(params), JSON.stringify(snapshot), now, userId, now);

  writeAuditEvent(db, {
    workspaceId,
    actorId: userId,
    action: 'report.created',
    targetType: 'report',
    targetId: id,
    metadata: { type, dataset },
  });

  return { id, workspace_id: workspaceId, type, title: reportTitle, dataset, data_cutoff: now, generated_at: now, snapshot };
}

export function listReports(db, userId, workspaceId, dataset = null) {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  const rows = dataset
    ? db.prepare('SELECT id, workspace_id, type, title, dataset, data_cutoff, generated_at, share_expires_at, share_revoked_at FROM reports WHERE workspace_id = ? AND dataset = ? ORDER BY generated_at DESC').all(workspaceId, dataset)
    : db.prepare('SELECT id, workspace_id, type, title, dataset, data_cutoff, generated_at, share_expires_at, share_revoked_at FROM reports WHERE workspace_id = ? ORDER BY generated_at DESC').all(workspaceId);
  return rows;
}

export function getReport(db, userId, workspaceId, reportId) {
  requireWorkspaceRole(db, userId, workspaceId, 'viewer');
  const row = db.prepare('SELECT * FROM reports WHERE id = ? AND workspace_id = ?').get(reportId, workspaceId);
  if (!row) throw new AppError(404, 'report_not_found', 'Laporan tidak ditemukan.');
  return {
    id: row.id,
    workspace_id: row.workspace_id,
    type: row.type,
    title: row.title,
    dataset: row.dataset,
    data_cutoff: row.data_cutoff,
    generated_at: row.generated_at,
    params: JSON.parse(row.params_json),
    snapshot: JSON.parse(row.snapshot_json),
  };
}

export function exportReportCsv(db, userId, workspaceId, reportId) {
  const report = getReport(db, userId, workspaceId, reportId);
  if (report.type === 'posts') {
    const headers = ['platform', 'handle', 'platform_post_id', 'content_type', 'caption', 'likes', 'comments', 'shares', 'saves', 'views', 'reach', 'interactions', 'engagement_rate', 'er_status', 'er_reason', 'source_type', 'dataset'];
    const rows = (report.snapshot.posts || []).map((p) => ({
      ...p,
      engagement_rate: p.engagement_rate !== null ? (p.engagement_rate * 100).toFixed(2) + '%' : 'N/A',
    }));
    return toCsv(headers, rows);
  }
  const headers = ['platform', 'handle', 'display_name', 'followers', 'followers_status', 'er_average_pct', 'er_median_pct', 'er_status', 'posts_analyzed', 'data_coverage', 'dataset'];
  const list = report.snapshot.profiles || (report.snapshot.profile ? [{
    platform: report.snapshot.profile.platform,
    handle: report.snapshot.profile.handle,
    display_name: report.snapshot.profile.display_name,
    followers: report.snapshot.followers,
    er_followers: report.snapshot.engagement_rates?.average_er_followers,
    posts_analyzed: report.snapshot.posts_analyzed,
    data_coverage: report.snapshot.data_coverage,
  }] : []);
  const rows = list.map((p) => ({
    platform: p.platform,
    handle: p.handle,
    display_name: p.display_name,
    followers: p.followers?.value ?? 'N/A',
    followers_status: p.followers?.value_status || 'missing',
    er_average_pct: p.er_followers?.value !== null && p.er_followers?.value !== undefined ? (p.er_followers.value * 100).toFixed(2) + '%' : 'N/A',
    er_median_pct: p.er_followers?.median !== null && p.er_followers?.median !== undefined ? (p.er_followers.median * 100).toFixed(2) + '%' : 'N/A',
    er_status: p.er_followers?.status || 'not_available',
    posts_analyzed: p.posts_analyzed,
    data_coverage: p.data_coverage,
    dataset: report.dataset,
  }));
  return toCsv(headers, rows);
}

export function exportReportPdf(db, userId, workspaceId, reportId) {
  const report = getReport(db, userId, workspaceId, reportId);
  const lines = [
    `Dataset: ${report.dataset.toUpperCase()}`,
    `Jenis: ${report.type}`,
    `Data Cutoff: ${report.data_cutoff}`,
    `Dibuat: ${report.generated_at}`,
    '---',
    'Provenance: Nilai hilang/unsupported ditampilkan sebagai N/A, bukan 0.',
    'Persentase ER dihitung dari rasio penuh dan diformat x100 saat tampilan.',
    '',
  ];
  if (report.type === 'posts') {
    for (const p of (report.snapshot.posts || []).slice(0, 30)) {
      const erTxt = p.engagement_rate !== null ? `${(p.engagement_rate * 100).toFixed(2)}%` : `N/A (${p.er_reason || 'missing'})`;
      lines.push(`[${p.platform}] @${p.handle} | ${p.platform_post_id} | likes=${p.likes ?? 'N/A'} | views=${p.views ?? 'N/A'} | ER=${erTxt}`);
    }
  } else if (report.snapshot.profiles) {
    for (const p of report.snapshot.profiles) {
      const erTxt = p.er_followers?.value !== null && p.er_followers?.value !== undefined ? `${(p.er_followers.value * 100).toFixed(2)}%` : 'N/A';
      lines.push(`[${p.platform}] @${p.handle} | followers=${p.followers?.value ?? 'N/A'} | posts=${p.posts_analyzed} | avgER=${erTxt} (${p.er_followers?.status || 'not_available'})`);
    }
  } else if (report.snapshot.profile) {
    const p = report.snapshot.profile;
    lines.push(`Profil: [${p.platform}] @${p.handle} (${p.display_name})`);
    lines.push(`Followers: ${report.snapshot.followers?.value ?? 'N/A'} (${report.snapshot.followers?.value_status || 'missing'})`);
    lines.push(`Posts Analyzed: ${report.snapshot.posts_analyzed}`);
    lines.push(`Coverage: ${Math.round((report.snapshot.data_coverage || 0) * 100)}%`);
  }
  return generateSimplePdf(`ProfPulse — ${report.title}`, lines);
}

export function createShareLink(db, userId, workspaceId, reportId, ttlHours = 72) {
  requireWorkspaceRole(db, userId, workspaceId, 'admin');
  const report = db.prepare('SELECT id FROM reports WHERE id = ? AND workspace_id = ?').get(reportId, workspaceId);
  if (!report) throw new AppError(404, 'report_not_found', 'Laporan tidak ditemukan.');
  const rawToken = randomToken(24);
  const expiresAt = new Date(Date.now() + Math.max(1, Number(ttlHours) || 72) * 3600000).toISOString();
  db.prepare('UPDATE reports SET share_token_hash = ?, share_expires_at = ?, share_revoked_at = NULL WHERE id = ?')
    .run(sha256(rawToken), expiresAt, reportId);
  writeAuditEvent(db, {
    workspaceId,
    actorId: userId,
    action: 'report.share_created',
    targetType: 'report',
    targetId: reportId,
    metadata: { expires_at: expiresAt },
  });
  return { report_id: reportId, share_token: rawToken, expires_at: expiresAt };
}

export function revokeShareLink(db, userId, workspaceId, reportId) {
  requireWorkspaceRole(db, userId, workspaceId, 'admin');
  db.prepare('UPDATE reports SET share_revoked_at = ? WHERE id = ? AND workspace_id = ?')
    .run(new Date().toISOString(), reportId, workspaceId);
  return { revoked: true, report_id: reportId };
}

export function readSharedReport(db, rawToken) {
  if (!rawToken) throw new AppError(404, 'share_not_found', 'Tautan tidak ditemukan.');
  const row = db.prepare('SELECT * FROM reports WHERE share_token_hash = ?').get(sha256(rawToken));
  if (!row || row.share_revoked_at) throw new AppError(404, 'share_not_found', 'Tautan tidak ditemukan atau telah dicabut.');
  if (row.share_expires_at && new Date(row.share_expires_at).getTime() <= Date.now()) {
    throw new AppError(410, 'share_expired', 'Tautan laporan telah kedaluwarsa.');
  }
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    dataset: row.dataset,
    data_cutoff: row.data_cutoff,
    generated_at: row.generated_at,
    read_only: true,
    snapshot: JSON.parse(row.snapshot_json),
  };
}
