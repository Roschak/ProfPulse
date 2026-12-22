import { CONTENT_TYPES, PLATFORMS } from '../config.js';
import { AppError, newId, sha256 } from './crypto.js';
import { withTransaction } from '../db/database.js';
import { requireWorkspaceRole, writeAuditEvent } from './auth.js';
import { upsertPost, writePostMetricSnapshots, writeProfileMetricSnapshots } from './metrics.js';

// Escape spreadsheet formula injection (=, +, -, @) per protocol 05 §8.
export function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsv(headers, rows) {
  const headLine = headers.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => headers.map((h) => escapeCsvCell(row[h])).join(','));
  return [headLine, ...bodyLines].join('\r\n');
}

export function parseCsv(text) {
  const input = String(text || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"' && input[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && input[i + 1] === '\n') i++;
      row.push(field);
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field);
  if (row.some((c) => c !== '')) rows.push(row);
  if (rows.length === 0) return { headers: [], records: [] };

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const records = rows.slice(1).map((cols, idx) => {
    const obj = { __row: idx + 2 };
    headers.forEach((h, colIdx) => {
      obj[h] = cols[colIdx] !== undefined ? cols[colIdx].trim() : '';
    });
    return obj;
  });
  return { headers, records };
}

function parseOptionalCount(raw, fieldName) {
  if (raw === '' || raw === null || raw === undefined) {
    return { status: 'missing', value: null, reason: 'not_imported' };
  }
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) {
    throw new Error(`Nilai ${fieldName} tidak valid: "${raw}"`);
  }
  return { status: 'value', value: num, reason: null };
}

export function previewCsvImport(db, userId, workspaceId, { import_type = 'posts', file_name = 'import.csv', csv_text }) {
  requireWorkspaceRole(db, userId, workspaceId, 'analyst');
  if (!['profiles', 'profile_snapshots', 'posts'].includes(import_type)) {
    throw new AppError(400, 'invalid_import_type', 'Tipe impor harus profiles, profile_snapshots, atau posts.');
  }
  if (!csv_text || !String(csv_text).trim()) {
    throw new AppError(400, 'empty_csv', 'Isi CSV kosong.');
  }
  const { records } = parseCsv(csv_text);
  const validRows = [];
  const errors = [];

  for (const r of records) {
    try {
      if (import_type === 'profiles') {
        const platform = (r.platform || '').toLowerCase();
        const handle = (r.handle || '').replace(/^@+/, '').toLowerCase();
        if (!PLATFORMS.includes(platform)) throw new Error(`Platform tidak valid: ${platform}`);
        if (!handle) throw new Error('Handle wajib diisi');
        validRows.push({
          __row: r.__row,
          platform,
          handle,
          display_name: r.display_name || `@${handle}`,
          profile_type: r.profile_type || 'creator',
          niche: r.niche || null,
          country: r.country || null,
          tier: r.tier || null,
          followers_total: parseOptionalCount(r.followers_total, 'followers_total'),
          collected_at: r.collected_at || new Date().toISOString(),
        });
      } else if (import_type === 'profile_snapshots') {
        const platform = (r.platform || '').toLowerCase();
        const handle = (r.handle || '').replace(/^@+/, '').toLowerCase();
        if (!PLATFORMS.includes(platform) || !handle) throw new Error('platform dan handle wajib diisi');
        if (!r.collected_at || Number.isNaN(new Date(r.collected_at).getTime())) {
          throw new Error('collected_at wajib tanggal/timestamp valid');
        }
        validRows.push({
          __row: r.__row,
          platform,
          handle,
          collected_at: new Date(r.collected_at).toISOString(),
          followers_total: parseOptionalCount(r.followers_total, 'followers_total'),
          following_total: parseOptionalCount(r.following_total, 'following_total'),
          posts_total: parseOptionalCount(r.posts_total, 'posts_total'),
        });
      } else {
        const platform = (r.platform || '').toLowerCase();
        const handle = (r.handle || '').replace(/^@+/, '').toLowerCase();
        const postId = r.platform_post_id || '';
        if (!PLATFORMS.includes(platform) || !handle || !postId) {
          throw new Error('platform, handle, dan platform_post_id wajib diisi');
        }
        const contentType = CONTENT_TYPES.includes((r.content_type || '').toLowerCase())
          ? r.content_type.toLowerCase()
          : 'other';
        const publishedAt = r.published_at ? new Date(r.published_at) : null;
        if (publishedAt && Number.isNaN(publishedAt.getTime())) {
          throw new Error('published_at tidak valid');
        }
        validRows.push({
          __row: r.__row,
          platform,
          handle,
          platform_post_id: postId,
          url: r.url || null,
          published_at: publishedAt ? publishedAt.toISOString() : null,
          content_type: contentType,
          caption: r.caption || null,
          collected_at: r.collected_at ? new Date(r.collected_at).toISOString() : new Date().toISOString(),
          metrics: {
            likes: parseOptionalCount(r.likes, 'likes'),
            comments: parseOptionalCount(r.comments, 'comments'),
            shares: parseOptionalCount(r.shares, 'shares'),
            saves: parseOptionalCount(r.saves, 'saves'),
            views: parseOptionalCount(r.views, 'views'),
            reach: parseOptionalCount(r.reach, 'reach'),
            impressions: parseOptionalCount(r.impressions, 'impressions'),
          },
          row_hash: sha256(JSON.stringify(r)),
        });
      }
    } catch (err) {
      errors.push({ row: r.__row, message: err.message });
    }
  }

  const id = newId('imp');
  const rowCounts = { total: records.length, valid: validRows.length, invalid: errors.length };
  db.prepare(`
    INSERT INTO import_jobs
      (id, workspace_id, created_by, import_type, file_name, template_version, status, row_counts_json, preview_rows_json, error_report_json, created_at)
    VALUES (?, ?, ?, ?, ?, '1', 'previewed', ?, ?, ?, ?)
  `).run(id, workspaceId, userId, import_type, String(file_name), JSON.stringify(rowCounts), JSON.stringify(validRows), JSON.stringify(errors), new Date().toISOString());

  return {
    id,
    status: 'previewed',
    import_type,
    file_name,
    row_counts: rowCounts,
    preview_rows: validRows.slice(0, 50),
    errors,
  };
}

export function commitCsvImport(db, userId, workspaceId, jobId) {
  requireWorkspaceRole(db, userId, workspaceId, 'analyst');
  const job = db.prepare('SELECT * FROM import_jobs WHERE id = ? AND workspace_id = ?').get(jobId, workspaceId);
  if (!job) throw new AppError(404, 'import_job_not_found', 'Import job tidak ditemukan.');
  if (job.status === 'committed') {
    return {
      id: job.id,
      status: 'committed',
      idempotent_replay: true,
      row_counts: JSON.parse(job.row_counts_json),
      errors: JSON.parse(job.error_report_json),
    };
  }
  const rows = JSON.parse(job.preview_rows_json || '[]');
  const now = new Date().toISOString();
  let written = 0;

  withTransaction(db, () => {
    for (const r of rows) {
      let profile = db.prepare(`
        SELECT id FROM social_profiles WHERE workspace_id = ? AND platform = ? AND handle = ? AND dataset = 'real'
      `).get(workspaceId, r.platform, r.handle);

      if (!profile) {
        const pid = newId('prf');
        db.prepare(`
          INSERT INTO social_profiles
            (id, workspace_id, platform, handle, display_name, profile_type, niche, country, tier, source_type, dataset, status, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'user_import', 'real', 'active', ?, ?)
        `).run(pid, workspaceId, r.platform, r.handle, r.display_name || `@${r.handle}`, r.profile_type || 'creator', r.niche || null, r.country || null, r.tier || null, now, now);
        profile = { id: pid };
      }

      if (job.import_type === 'profiles' && r.followers_total) {
        writeProfileMetricSnapshots(db, workspaceId, profile.id, [{
          metric_key: 'followers_total',
          metric_value: r.followers_total.value,
          value_status: r.followers_total.status,
          unavailable_reason: r.followers_total.reason,
          source_type: 'user_import',
          source_provider: 'csv_import',
          access_scope: 'imported',
          collected_at: r.collected_at,
          import_job_id: job.id,
          idempotency_key: `${job.id}:prof:${r.__row}:followers`,
          dataset: 'real',
        }]);
        written++;
      } else if (job.import_type === 'profile_snapshots') {
        const snaps = [];
        for (const k of ['followers_total', 'following_total', 'posts_total']) {
          const item = r[k];
          if (!item) continue;
          snaps.push({
            metric_key: k,
            metric_value: item.value,
            value_status: item.status,
            unavailable_reason: item.reason,
            source_type: 'user_import',
            source_provider: 'csv_import',
            access_scope: 'imported',
            collected_at: r.collected_at,
            import_job_id: job.id,
            idempotency_key: `${job.id}:psnap:${r.__row}:${k}`,
            dataset: 'real',
          });
        }
        if (snaps.length) {
          writeProfileMetricSnapshots(db, workspaceId, profile.id, snaps);
          written += snaps.length;
        }
      } else if (job.import_type === 'posts') {
        const post = upsertPost(db, workspaceId, profile.id, {
          platform_post_id: r.platform_post_id,
          url: r.url,
          published_at: r.published_at,
          content_type: r.content_type,
          caption: r.caption,
          source_type: 'user_import',
          access_scope: 'imported',
          dataset: 'real',
        });
        const snaps = Object.entries(r.metrics).map(([metricKey, item]) => ({
          metric_key: metricKey,
          metric_value: item.value,
          value_status: item.status,
          unavailable_reason: item.reason,
          source_type: 'user_import',
          source_provider: 'csv_import',
          access_scope: 'imported',
          collected_at: r.collected_at,
          import_job_id: job.id,
          idempotency_key: `${job.id}:${r.row_hash}:${metricKey}`,
          dataset: 'real',
        }));
        writePostMetricSnapshots(db, workspaceId, post.id, snaps);
        written += snaps.length;
      }
    }
    db.prepare("UPDATE import_jobs SET status = 'committed', committed_at = ? WHERE id = ?").run(now, job.id);
    writeAuditEvent(db, {
      workspaceId,
      actorId: userId,
      action: 'import.committed',
      targetType: 'import_job',
      targetId: job.id,
      metadata: { import_type: job.import_type, rows_committed: rows.length, metrics_written: written },
    });
  });

  return {
    id: job.id,
    status: 'committed',
    rows_committed: rows.length,
    metrics_written: written,
    row_counts: JSON.parse(job.row_counts_json),
    errors: JSON.parse(job.error_report_json),
  };
}

export function listImportJobs(db, userId, workspaceId) {
  requireWorkspaceRole(db, userId, workspaceId, 'analyst');
  return db.prepare(`
    SELECT id, import_type, file_name, status, row_counts_json, error_report_json, created_at, committed_at
    FROM import_jobs WHERE workspace_id = ? ORDER BY created_at DESC LIMIT 50
  `).all(workspaceId).map((j) => ({
    ...j,
    row_counts: JSON.parse(j.row_counts_json),
    errors: JSON.parse(j.error_report_json),
  }));
}

export const CSV_TEMPLATES = Object.freeze({
  profiles: 'platform,handle,display_name,profile_type,niche,country,tier,followers_total,collected_at\ninstagram,contoh_kreator,Contoh Kreator,creator,lifestyle,ID,micro,25000,2026-12-01T00:00:00Z\n',
  profile_snapshots: 'platform,handle,collected_at,followers_total,following_total,posts_total\ninstagram,contoh_kreator,2026-12-01T00:00:00Z,25000,450,120\n',
  posts: 'platform,handle,platform_post_id,url,published_at,content_type,caption,likes,comments,shares,saves,views,reach,impressions,collected_at\ninstagram,contoh_kreator,IG-001,https://instagram.com/p/IG-001,2026-12-01T10:00:00Z,reel_short,Contoh Reel,1200,85,40,95,18000,14500,21000,2026-12-02T10:00:00Z\n',
});
