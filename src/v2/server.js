import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword, newId, randomToken, sha256, verifyPassword } from '../core/crypto.js';
import { toCsv } from '../core/csv.js';
import { generateSimplePdf } from '../analytics/pdf.js';
import { getValuationSettings, logSystemEvent, openV2Database } from './db.js';
import { fetchAndCacheCreator, getBudgetGuardStatus, seedInitialSampleCreators } from './providers.js';
import {
  computeAnalysisForCreator,
  createPayoutRecord,
  getAnalysisDetail,
  getCreatorAudience,
  getCreatorGrowth,
  getYoutubeAdRevenueEstimate,
} from './engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../../public');
const SESSION_COOKIE = 'pp_v2_session';
const MAX_BODY_BYTES = 2 * 1024 * 1024;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > -1) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    ...extraHeaders,
  });
  res.end(JSON.stringify(data));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY_BYTES) {
        const e = new Error('Ukuran payload melebihi batas.');
        e.status = 413;
        reject(e);
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw.trim()) return resolve({});
      try { resolve(JSON.parse(raw)); } catch {
        const e = new Error('Body JSON tidak valid.');
        e.status = 400;
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function makeCookie(token, maxAge = 604800) {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`;
}

function getSession(db, req) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE] || (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7).trim() : null);
  if (!token) return null;
  const row = db.prepare(`
    SELECT s.id AS session_id, s.expires_at, s.revoked_at, u.id, u.name, u.email, u.role
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ?
  `).get(sha256(token));
  if (!row || row.revoked_at || new Date(row.expires_at).getTime() <= Date.now()) return null;
  return { ...row, token };
}

function requireAuth(db, req) {
  const s = getSession(db, req);
  if (!s) {
    const e = new Error('Silakan login terlebih dahulu.');
    e.status = 401;
    throw e;
  }
  return s;
}

function requireAdmin(db, req) {
  const s = requireAuth(db, req);
  if (s.role !== 'admin') {
    const e = new Error('Akses ini hanya untuk Administrator.');
    e.status = 403;
    throw e;
  }
  return s;
}

export function createV2Server(db) {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const method = req.method || 'GET';
      const p = url.pathname;

      if (method === 'GET' && p === '/api/health') {
        return sendJson(res, 200, { status: 'ok', version: '2.0', model: 'one_time_purchase' });
      }

      // Auth (§12)
      if (method === 'POST' && p === '/api/auth/register') {
        const body = await readJson(req);
        const email = String(body.email || '').trim().toLowerCase();
        const name = String(body.name || email.split('@')[0] || 'User').trim();
        const password = String(body.password || '');
        if (!email.includes('@') || password.length < 8) {
          return sendJson(res, 400, { error: 'Email valid dan password minimal 8 karakter wajib diisi.' });
        }
        if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
          return sendJson(res, 409, { error: 'Email sudah terdaftar.' });
        }
        const id = newId('usr');
        const now = new Date().toISOString();
        db.prepare('INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)')
          .run(id, name, email, hashPassword(password), 'user', now);
        const token = randomToken(32);
        const exp = new Date(Date.now() + 7 * 86400000).toISOString();
        db.prepare('INSERT INTO sessions (id, user_id, token_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?)')
          .run(newId('ses'), id, sha256(token), now, exp);
        return sendJson(res, 201, { user: { id, name, email, role: 'user' } }, { 'Set-Cookie': makeCookie(token) });
      }

      if (method === 'POST' && p === '/api/auth/login') {
        const body = await readJson(req);
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
        if (!user || !verifyPassword(password, user.password_hash)) {
          return sendJson(res, 401, { error: 'Email atau password tidak sesuai.' });
        }
        const token = randomToken(32);
        const now = new Date().toISOString();
        const exp = new Date(Date.now() + 7 * 86400000).toISOString();
        db.prepare('INSERT INTO sessions (id, user_id, token_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?)')
          .run(newId('ses'), user.id, sha256(token), now, exp);
        return sendJson(res, 200, { user: { id: user.id, name: user.name, email: user.email, role: user.role } }, { 'Set-Cookie': makeCookie(token) });
      }

      if (method === 'POST' && p === '/api/auth/logout') {
        const s = getSession(db, req);
        if (s) db.prepare('UPDATE sessions SET revoked_at = ? WHERE id = ?').run(new Date().toISOString(), s.session_id);
        return sendJson(res, 200, { ok: true }, { 'Set-Cookie': makeCookie('', 0) });
      }

      if (method === 'GET' && p === '/api/auth/me') {
        const s = requireAuth(db, req);
        const platforms = db.prepare('SELECT id, name, display_name, is_active FROM platforms WHERE is_active = 1').all();
        return sendJson(res, 200, { user: { id: s.id, name: s.name, email: s.email, role: s.role }, platforms });
      }

      // Dashboard Summary
      if (method === 'GET' && p === '/api/dashboard') {
        requireAuth(db, req);
        const totalProfiles = db.prepare('SELECT COUNT(*) AS cnt FROM creator_profiles').get().cnt;
        const totalAnalyses = db.prepare('SELECT COUNT(*) AS cnt FROM creator_analyses').get().cnt;
        const platforms = db.prepare('SELECT id, name, display_name, is_active FROM platforms WHERE is_active = 1').all();
        const recent = db.prepare(`
          SELECT ca.id, ca.creator_id, ca.analysis_period, ca.quality_score, ca.engagement_rate_followers,
                 ca.confidence_level, ca.data_status, ca.analyzed_at,
                 cp.username, cp.display_name, cp.followers, cp.category, p.name AS platform
          FROM creator_analyses ca
          JOIN creator_profiles cp ON cp.id = ca.creator_id
          JOIN platforms p ON p.id = cp.platform_id
          ORDER BY ca.analyzed_at DESC LIMIT 12
        `).all();
        return sendJson(res, 200, {
          total_profiles_analyzed: totalProfiles,
          total_analyses: totalAnalyses,
          platforms,
          recent_analyses: recent,
          budget_guard: getBudgetGuardStatus(db),
        });
      }

      // Creator Search — Cache-first & DB-first + auto-analysis! (PRD v2.0 §5.1, §12)
      if (method === 'POST' && p === '/api/creators/search') {
        const user = requireAuth(db, req);
        const body = await readJson(req);
        const periodDays = [7, 30, 90].includes(Number(body.period_days)) ? Number(body.period_days) : 30;
        const fetched = await fetchAndCacheCreator(db, {
          platform: body.platform || 'instagram',
          username: body.username || '',
          forceRefresh: Boolean(body.force_refresh),
        });
        const analysisBundle = computeAnalysisForCreator(db, fetched.creator.id, {
          periodDays,
          requestedBy: user.id,
        });
        const growth = getCreatorGrowth(db, fetched.creator.id);
        const audience = getCreatorAudience(db, fetched.creator.id);
        const contents = db.prepare('SELECT * FROM creator_contents WHERE creator_id = ? ORDER BY published_at DESC').all(fetched.creator.id);
        const payouts = db.prepare('SELECT * FROM payout_records WHERE creator_id = ? ORDER BY created_at DESC').all(fetched.creator.id);
        return sendJson(res, 200, {
          creator: {
            ...fetched.creator,
            platform: String(body.platform || 'instagram').toLowerCase(),
          },
          cache_hit: fetched.cache_hit,
          stale_due_to_budget: Boolean(fetched.stale_due_to_budget),
          budget_guard: fetched.budget_guard,
          analysis: analysisBundle.analysis,
          valuations: analysisBundle.valuations,
          growth,
          audience,
          contents,
          payouts,
        });
      }

      if (method === 'GET' && p === '/api/creators') {
        requireAuth(db, req);
        const rows = db.prepare(`
          SELECT cp.*, p.name AS platform, p.display_name AS platform_display
          FROM creator_profiles cp
          JOIN platforms p ON p.id = cp.platform_id
          ORDER BY cp.updated_at DESC
        `).all();
        return sendJson(res, 200, { creators: rows });
      }

      if (method === 'POST' && p === '/api/creators/compare') {
        requireAuth(db, req);
        const body = await readJson(req);
        const ids = Array.isArray(body.creator_ids) ? body.creator_ids : [];
        const periodDays = [7, 30, 90].includes(Number(body.period_days)) ? Number(body.period_days) : 30;
        if (ids.length < 2) return sendJson(res, 400, { error: 'Pilih minimal 2 kreator untuk dibandingkan.' });
        const items = ids.map((cid) => {
          const latest = computeAnalysisForCreator(db, cid, { periodDays });
          const minRate = latest.valuations[0]?.minimum_rate ?? null;
          const maxRate = latest.valuations[latest.valuations.length - 1]?.maximum_rate ?? null;
          return {
            creator_id: cid,
            username: latest.analysis.username,
            display_name: latest.analysis.display_name,
            platform: latest.analysis.platform,
            category: latest.analysis.category,
            followers: latest.analysis.followers,
            engagement_rate_followers: latest.analysis.engagement_rate_followers,
            average_views: latest.analysis.average_views,
            average_likes: latest.analysis.average_likes,
            average_comments: latest.analysis.average_comments,
            quality_score: latest.analysis.quality_score,
            confidence_level: latest.analysis.confidence_level,
            data_status: latest.analysis.data_status,
            estimated_rate_min: minRate,
            estimated_rate_max: maxRate,
          };
        });
        return sendJson(res, 200, { period_days: periodDays, items });
      }

      const creatorMatch = p.match(/^\/api\/creators\/([^/]+)(\/contents|\/analyses|\/metrics|\/growth|\/valuation|\/payouts|\/audience)?$/);
      if (creatorMatch) {
        const user = requireAuth(db, req);
        const cid = decodeURIComponent(creatorMatch[1]);
        const sub = creatorMatch[2] || '';
        const creator = db.prepare(`
          SELECT cp.*, p.name AS platform FROM creator_profiles cp
          JOIN platforms p ON p.id = cp.platform_id WHERE cp.id = ?
        `).get(cid);
        if (!creator) return sendJson(res, 404, { error: 'Kreator tidak ditemukan.' });

        if (method === 'GET' && !sub) {
          return sendJson(res, 200, { creator });
        }
        if (method === 'GET' && sub === '/contents') {
          return sendJson(res, 200, {
            contents: db.prepare('SELECT * FROM creator_contents WHERE creator_id = ? ORDER BY published_at DESC').all(cid),
          });
        }
        if (method === 'GET' && sub === '/analyses') {
          const rows = db.prepare('SELECT * FROM creator_analyses WHERE creator_id = ? ORDER BY analyzed_at DESC').all(cid)
            .map((r) => getAnalysisDetail(db, r.id));
          return sendJson(res, 200, { analyses: rows });
        }
        if (method === 'GET' && sub === '/growth') {
          return sendJson(res, 200, getCreatorGrowth(db, cid));
        }
        if (method === 'GET' && sub === '/audience') {
          return sendJson(res, 200, getCreatorAudience(db, cid));
        }
        if (method === 'GET' && sub === '/metrics') {
          const period = Number(url.searchParams.get('period_days') || 30);
          return sendJson(res, 200, computeAnalysisForCreator(db, cid, { periodDays: period, requestedBy: user.id }));
        }
        if (method === 'GET' && sub === '/valuation') {
          const bundle = computeAnalysisForCreator(db, cid, { periodDays: 30, requestedBy: user.id });
          return sendJson(res, 200, {
            valuations: bundle.valuations,
            youtube_ad_revenue: getYoutubeAdRevenueEstimate(db, creator, bundle.analysis.average_views),
          });
        }
        if (method === 'GET' && sub === '/payouts') {
          return sendJson(res, 200, {
            payouts: db.prepare('SELECT * FROM payout_records WHERE creator_id = ? ORDER BY created_at DESC').all(cid),
          });
        }
        if (method === 'POST' && sub === '/payouts') {
          const body = await readJson(req);
          return sendJson(res, 201, { payout: createPayoutRecord(db, cid, body, user.id) });
        }
      }

      // Payout status update
      const payMatch = p.match(/^\/api\/payouts\/([^/]+)$/);
      if (method === 'PATCH' && payMatch) {
        requireAuth(db, req);
        const body = await readJson(req);
        const allowed = ['pending', 'calculated', 'approved', 'paid', 'rejected'];
        if (!allowed.includes(body.status)) return sendJson(res, 400, { error: 'Status payout tidak valid.' });
        db.prepare('UPDATE payout_records SET status = ? WHERE id = ?').run(body.status, decodeURIComponent(payMatch[1]));
        return sendJson(res, 200, { payout: db.prepare('SELECT * FROM payout_records WHERE id = ?').get(decodeURIComponent(payMatch[1])) });
      }

      // Analyses & Exports (§12)
      if (method === 'GET' && p === '/api/analyses') {
        requireAuth(db, req);
        const rows = db.prepare(`
          SELECT ca.*, cp.username, cp.display_name, cp.followers, p.name AS platform
          FROM creator_analyses ca
          JOIN creator_profiles cp ON cp.id = ca.creator_id
          JOIN platforms p ON p.id = cp.platform_id
          ORDER BY ca.analyzed_at DESC LIMIT 50
        `).all();
        return sendJson(res, 200, { analyses: rows });
      }
      if (method === 'POST' && p === '/api/analyses') {
        const user = requireAuth(db, req);
        const body = await readJson(req);
        return sendJson(res, 201, computeAnalysisForCreator(db, body.creator_id, { periodDays: body.period_days || 30, requestedBy: user.id }));
      }
      const anlMatch = p.match(/^\/api\/analyses\/([^/]+)(\/export\/pdf|\/export\/excel)?$/);
      if (anlMatch) {
        requireAuth(db, req);
        const aid = decodeURIComponent(anlMatch[1]);
        const suffix = anlMatch[2] || '';
        const detail = getAnalysisDetail(db, aid);
        if (!detail) return sendJson(res, 404, { error: 'Analisis tidak ditemukan.' });

        if (method === 'GET' && !suffix) return sendJson(res, 200, { analysis: detail });
        if (method === 'GET' && suffix === '/export/pdf') {
          const lines = [
            `Kreator: @${detail.username} (${detail.platform})`,
            `Nama: ${detail.display_name}`,
            `Kategori: ${detail.category}`,
            `Followers: ${detail.followers ?? 'N/A'}`,
            `Periode: ${detail.analysis_period} hari (${detail.posts_analyzed} konten)`,
            `Tanggal Analisis: ${detail.analyzed_at}`,
            `Sumber Data: ${detail.source_name} (${detail.data_status})`,
            '--- ENGAGEMENT METRICS ---',
            `ER by Followers: ${detail.engagement_rate_followers !== null ? detail.engagement_rate_followers.toFixed(2) + '%' : 'N/A'}`,
            `ER by Views: ${detail.engagement_rate_views !== null ? detail.engagement_rate_views.toFixed(2) + '%' : 'N/A'}`,
            `Avg Likes: ${detail.average_likes ?? 'N/A'} | Avg Comments: ${detail.average_comments ?? 'N/A'}`,
            `Avg Views: ${detail.average_views ?? 'N/A'} | Avg Shares: ${detail.average_shares ?? 'N/A'}`,
            '--- ACCOUNT QUALITY SCORE ---',
            `Score: ${detail.quality_score ?? 'N/A'} / 100 (${detail.quality_interpretation})`,
            `Confidence: ${detail.confidence_level}`,
            '--- ESTIMATED RATE CARD (Estimated Value) ---',
            ...detail.valuations.map((v) => `${v.content_format}: ${v.currency} ${v.minimum_rate.toLocaleString('id-ID')} - ${v.maximum_rate.toLocaleString('id-ID')} (avg ${v.average_rate.toLocaleString('id-ID')})`),
            '--- LIMITATIONS ---',
            ...detail.limitations,
          ];
          const pdf = generateSimplePdf(`ProfPulse Report - @${detail.username}`, lines);
          res.writeHead(200, {
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="profpulse-${detail.username}.pdf"`,
          });
          return res.end(pdf);
        }
        if (method === 'GET' && suffix === '/export/excel') {
          const headers = ['platform', 'username', 'followers', 'category', 'period_days', 'posts_analyzed', 'er_followers_pct', 'er_views_pct', 'avg_likes', 'avg_comments', 'avg_views', 'quality_score', 'confidence', 'content_format', 'min_rate', 'avg_rate', 'max_rate', 'currency', 'financial_label', 'source_name', 'data_status'];
          const rows = (detail.valuations.length ? detail.valuations : [{}]).map((v) => ({
            platform: detail.platform,
            username: detail.username,
            followers: detail.followers ?? 'N/A',
            category: detail.category,
            period_days: detail.analysis_period,
            posts_analyzed: detail.posts_analyzed,
            er_followers_pct: detail.engagement_rate_followers ?? 'N/A',
            er_views_pct: detail.engagement_rate_views ?? 'N/A',
            avg_likes: detail.average_likes ?? 'N/A',
            avg_comments: detail.average_comments ?? 'N/A',
            avg_views: detail.average_views ?? 'N/A',
            quality_score: detail.quality_score ?? 'N/A',
            confidence: detail.confidence_level,
            content_format: v.content_format || 'N/A',
            min_rate: v.minimum_rate ?? 'N/A',
            avg_rate: v.average_rate ?? 'N/A',
            max_rate: v.maximum_rate ?? 'N/A',
            currency: v.currency || 'IDR',
            financial_label: v.financial_label || 'Estimated Value',
            source_name: detail.source_name,
            data_status: detail.data_status,
          }));
          const csv = '\uFEFF' + toCsv(headers, rows);
          res.writeHead(200, {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': `attachment; filename="profpulse-${detail.username}.csv"`,
          });
          return res.end(csv);
        }
      }

      // Admin Endpoints (§12)
      if (method === 'GET' && p === '/api/admin/provider-usage') {
        requireAdmin(db, req);
        return sendJson(res, 200, {
          budget_guard: getBudgetGuardStatus(db),
          logs: db.prepare('SELECT * FROM provider_usage_logs ORDER BY created_at DESC LIMIT 100').all(),
        });
      }
      if (method === 'GET' && p === '/api/admin/provider-configurations') {
        requireAdmin(db, req);
        return sendJson(res, 200, {
          providers: db.prepare('SELECT id, provider_name, display_name, is_enabled, configuration_json, credential_reference, updated_at FROM provider_configurations').all()
            .map((r) => ({ ...r, is_enabled: Boolean(r.is_enabled), configuration: JSON.parse(r.configuration_json || '{}') })),
        });
      }
      const provMatch = p.match(/^\/api\/admin\/provider-configurations\/([^/]+)$/);
      if (method === 'PATCH' && provMatch) {
        requireAdmin(db, req);
        const body = await readJson(req);
        const id = decodeURIComponent(provMatch[1]);
        const cur = db.prepare('SELECT * FROM provider_configurations WHERE id = ?').get(id);
        if (!cur) return sendJson(res, 404, { error: 'Provider tidak ditemukan.' });
        const enabled = body.is_enabled !== undefined ? (body.is_enabled ? 1 : 0) : cur.is_enabled;
        const cfg = body.configuration !== undefined ? JSON.stringify(body.configuration) : cur.configuration_json;
        db.prepare('UPDATE provider_configurations SET is_enabled = ?, configuration_json = ?, updated_at = ? WHERE id = ?')
          .run(enabled, cfg, new Date().toISOString(), id);
        return sendJson(res, 200, { ok: true, id, is_enabled: Boolean(enabled) });
      }
      if (method === 'GET' && p === '/api/admin/valuation-settings') {
        requireAdmin(db, req);
        return sendJson(res, 200, { settings: getValuationSettings(db) });
      }
      if (method === 'PUT' && p === '/api/admin/valuation-settings') {
        requireAdmin(db, req);
        const body = await readJson(req);
        const merged = { ...getValuationSettings(db), ...body };
        db.prepare('UPDATE app_settings SET value_json = ?, updated_at = ? WHERE key = ?')
          .run(JSON.stringify(merged), new Date().toISOString(), 'valuation_settings');
        logSystemEvent(db, 'info', 'admin', 'Parameter valuasi/budget guard diperbarui.');
        return sendJson(res, 200, { settings: merged });
      }
      if (method === 'GET' && p === '/api/admin/users') {
        requireAdmin(db, req);
        return sendJson(res, 200, {
          users: db.prepare('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC').all(),
        });
      }
      if (method === 'GET' && p === '/api/admin/jobs') {
        requireAdmin(db, req);
        return sendJson(res, 200, {
          logs: db.prepare('SELECT * FROM system_logs ORDER BY created_at DESC LIMIT 100').all(),
        });
      }
      if (method === 'GET' && p === '/api/admin/system-health') {
        requireAdmin(db, req);
        return sendJson(res, 200, {
          status: 'ok',
          version: '2.0',
          budget_guard: getBudgetGuardStatus(db),
          counts: {
            users: db.prepare('SELECT COUNT(*) AS c FROM users').get().c,
            creators: db.prepare('SELECT COUNT(*) AS c FROM creator_profiles').get().c,
            analyses: db.prepare('SELECT COUNT(*) AS c FROM creator_analyses').get().c,
            payouts: db.prepare('SELECT COUNT(*) AS c FROM payout_records').get().c,
          },
        });
      }

      if (p.startsWith('/api/')) {
        return sendJson(res, 404, { error: 'Endpoint tidak ditemukan.' });
      }

      // Static frontend
      const rel = p === '/' ? 'index.html' : p.replace(/^\/+/, '');
      const fullPath = path.resolve(PUBLIC_DIR, rel);
      if (!fullPath.startsWith(PUBLIC_DIR)) return sendJson(res, 403, { error: 'Akses ditolak.' });
      if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
        res.writeHead(200, { 'Content-Type': MIME_TYPES[path.extname(fullPath)] || 'application/octet-stream' });
        return fs.createReadStream(fullPath).pipe(res);
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return fs.createReadStream(path.join(PUBLIC_DIR, 'index.html')).pipe(res);
    } catch (err) {
      const status = err.status || 500;
      if (status >= 500) console.error('V2 Server error:', err.message);
      return sendJson(res, status, { error: status >= 500 ? 'Terjadi kesalahan internal server.' : err.message });
    }
  });
}

// Start standalone when invoked directly
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const PORT = Number(process.env.PORT || 3456);
  const DB_PATH = process.env.DATABASE_PATH || path.resolve('data/profpulse_v2.sqlite');
  const db = openV2Database(DB_PATH);
  seedInitialSampleCreators(db);
  const server = createV2Server(db);
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`ProfPulse v2.0 berjalan di http://127.0.0.1:${PORT} (login default: admin@profpulse.local / admin12345)`);
  });
}
