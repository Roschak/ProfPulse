import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FORMULA_DEFINITIONS, METRIC_DEFINITIONS, PLATFORM_CAPABILITIES } from '../config.js';
import { AppError } from '../core/crypto.js';
import {
  acceptInvitation,
  changeMemberRole,
  createInvitation,
  createWorkspace,
  deleteWorkspace,
  downloadWorkspaceExport,
  exportWorkspaceData,
  listAuditEvents,
  listMembers,
  listUserWorkspaces,
  loginUser,
  logoutSession,
  registerUser,
  requireAuth,
  requireWorkspaceRole,
  updateWorkspace,
} from '../core/auth.js';
import { createProfile, deleteProfile, getProfile, listProfiles, updateProfile } from '../core/profiles.js';
import {
  getDataDiagnostics,
  upsertPost,
  writePostMetricSnapshots,
  writeProfileMetricSnapshots,
} from '../core/metrics.js';
import { CSV_TEMPLATES, commitCsvImport, listImportJobs, previewCsvImport } from '../core/csv.js';
import { clearDemoDataset, loadDemoDataset } from '../core/demo.js';
import { calculateProfileEr, listCalculations, saveCalculation } from '../analytics/er.js';
import { getProfileOverview } from '../analytics/overview.js';
import { analyzePosts } from '../analytics/posts.js';
import { getProfileGrowth } from '../analytics/growth.js';
import { getPerformanceDashboard } from '../analytics/dashboard.js';
import { compareProfiles } from '../analytics/compare.js';
import {
  createReport,
  createShareLink,
  exportReportCsv,
  exportReportPdf,
  getReport,
  listReports,
  readSharedReport,
  revokeShareLink,
} from '../analytics/reports.js';
import { listIntegrationPacks, updateIntegrationPackState } from '../platform/packs.js';
import { completeOAuthCallback, listConnections, revokeConnection, startOAuthConnection } from '../platform/oauth.js';
import { listSyncJobs, runSyncJob } from '../platform/sync.js';
import { createAlertRule, evaluateAlertRules, listAlertEvents, listAlertRules } from '../platform/alerts.js';
import { addDeliverable, addProfileToCampaign, createCampaign, getCampaign, listCampaigns } from '../intelligence/campaigns.js';
import { getAudienceInsights, saveAudienceSnapshot } from '../intelligence/audience.js';
import { calculateProfPulseScore, getActiveScoreConfig, saveScoreConfig } from '../intelligence/score.js';
import { generateAiInsights, listAiInsights, setAiConsent } from '../intelligence/ai.js';
import { discoverCreators } from '../intelligence/discovery.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../../public');
const SESSION_COOKIE = 'pp_session';
const MAX_BODY_BYTES = 5 * 1024 * 1024; // 5 MB

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function parseCookies(header) {
  const cookies = {};
  if (!header) return cookies;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    cookies[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return cookies;
}

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

function sendJson(res, status, data, extraHeaders = {}) {
  setSecurityHeaders(res);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new AppError(413, 'payload_too_large', 'Ukuran request melebihi batas 5 MB.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new AppError(400, 'invalid_json', 'Body JSON tidak valid.'));
      }
    });
    req.on('error', reject);
  });
}

function makeSessionCookie(token, maxAgeSec = 604800) {
  const secureFlag = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secureFlag}`;
}

export function createAppServer(db) {
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const method = req.method || 'GET';
      const pathname = url.pathname;
      const cookies = parseCookies(req.headers.cookie);
      const token = cookies[SESSION_COOKIE] || (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7).trim() : null);

      // Health & public metadata
      if (method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, { status: 'ok', service: 'ProfPulse' });
      }
      if (method === 'GET' && pathname === '/api/catalog') {
        return sendJson(res, 200, {
          metrics: METRIC_DEFINITIONS,
          formulas: FORMULA_DEFINITIONS,
          platforms: listIntegrationPacks(db),
        });
      }
      if (method === 'GET' && pathname === '/api/import-templates') {
        return sendJson(res, 200, CSV_TEMPLATES);
      }

      // Public read-only shared report link (F-14 V2)
      const shareMatch = pathname.match(/^\/api\/shared\/([^/]+)$/);
      if (method === 'GET' && shareMatch) {
        return sendJson(res, 200, readSharedReport(db, decodeURIComponent(shareMatch[1])));
      }

      // Auth routes (F-01)
      if (method === 'POST' && pathname === '/api/auth/register') {
        const body = await readJsonBody(req);
        const user = registerUser(db, { email: body.email, password: body.password, displayName: body.display_name });
        const login = loginUser(db, { email: body.email, password: body.password });
        return sendJson(res, 201, { user, session: { expires_at: login.session.expires_at } }, {
          'Set-Cookie': makeSessionCookie(login.session.token),
        });
      }
      if (method === 'POST' && pathname === '/api/auth/login') {
        const body = await readJsonBody(req);
        const result = loginUser(db, { email: body.email, password: body.password, oldToken: token });
        return sendJson(res, 200, { user: result.user, session: { expires_at: result.session.expires_at } }, {
          'Set-Cookie': makeSessionCookie(result.session.token),
        });
      }
      if (method === 'POST' && pathname === '/api/auth/logout') {
        logoutSession(db, token);
        return sendJson(res, 200, { ok: true }, { 'Set-Cookie': makeSessionCookie('', 0) });
      }
      if (method === 'GET' && pathname === '/api/auth/me') {
        const session = requireAuth(db, token);
        const workspaces = listUserWorkspaces(db, session.user_id);
        return sendJson(res, 200, {
          user: { id: session.user_id, email: session.email, display_name: session.display_name },
          workspaces,
        });
      }

      // Accept invitation (authenticated)
      if (method === 'POST' && pathname === '/api/invitations/accept') {
        const session = requireAuth(db, token);
        const body = await readJsonBody(req);
        return sendJson(res, 200, acceptInvitation(db, session.user_id, session.email, body.invite_token));
      }

      // Workspaces collection
      if (method === 'GET' && pathname === '/api/workspaces') {
        const session = requireAuth(db, token);
        return sendJson(res, 200, { workspaces: listUserWorkspaces(db, session.user_id) });
      }
      if (method === 'POST' && pathname === '/api/workspaces') {
        const session = requireAuth(db, token);
        const body = await readJsonBody(req);
        return sendJson(res, 201, { workspace: createWorkspace(db, session.user_id, body) });
      }

      // Workspace-scoped routes
      const wsMatch = pathname.match(/^\/api\/workspaces\/([^/]+)(.*)$/);
      if (wsMatch) {
        const session = requireAuth(db, token);
        const wsId = decodeURIComponent(wsMatch[1]);
        const sub = wsMatch[2] || '/';
        const dataset = url.searchParams.get('dataset') || 'real';

        if (method === 'GET' && sub === '/') {
          const { workspace, member } = requireWorkspaceRole(db, session.user_id, wsId, 'viewer');
          return sendJson(res, 200, {
            workspace: {
              ...workspace,
              role: member.role,
              onboarding_state: JSON.parse(workspace.onboarding_state || '{}'),
              selected_platforms: JSON.parse(workspace.selected_platforms_json || '[]'),
              ai_enabled: Boolean(workspace.ai_enabled),
            },
          });
        }
        if (method === 'PATCH' && sub === '/') {
          const body = await readJsonBody(req);
          return sendJson(res, 200, { workspace: updateWorkspace(db, session.user_id, wsId, body) });
        }
        if (method === 'DELETE' && sub === '/') {
          const body = await readJsonBody(req);
          return sendJson(res, 200, deleteWorkspace(db, session.user_id, wsId, body.confirm_name));
        }

        // Members & Invitations & Audit & Export (F-01)
        if (method === 'GET' && sub === '/members') {
          return sendJson(res, 200, { members: listMembers(db, session.user_id, wsId) });
        }
        if (method === 'POST' && sub === '/invitations') {
          const body = await readJsonBody(req);
          return sendJson(res, 201, createInvitation(db, session.user_id, wsId, body));
        }
        const roleMatch = sub.match(/^\/members\/([^/]+)\/role$/);
        if (method === 'PATCH' && roleMatch) {
          const body = await readJsonBody(req);
          return sendJson(res, 200, changeMemberRole(db, session.user_id, wsId, decodeURIComponent(roleMatch[1]), body.role));
        }
        if (method === 'GET' && sub === '/audit') {
          return sendJson(res, 200, { events: listAuditEvents(db, session.user_id, wsId, url.searchParams.get('limit') || 100) });
        }
        if (method === 'POST' && sub === '/export') {
          return sendJson(res, 201, exportWorkspaceData(db, session.user_id, wsId));
        }
        const dlMatch = sub.match(/^\/export\/([^/]+)\/download$/);
        if (method === 'GET' && dlMatch) {
          const payload = downloadWorkspaceExport(db, session.user_id, wsId, decodeURIComponent(dlMatch[1]), url.searchParams.get('token'));
          return sendJson(res, 200, payload);
        }

        // Demo dataset (F-05)
        if (method === 'POST' && sub === '/demo/load') {
          return sendJson(res, 201, loadDemoDataset(db, session.user_id, wsId));
        }
        if (method === 'DELETE' && sub === '/demo') {
          return sendJson(res, 200, clearDemoDataset(db, session.user_id, wsId));
        }

        // Profiles (F-02)
        if (method === 'GET' && sub === '/profiles') {
          const profiles = listProfiles(db, session.user_id, wsId, {
            dataset: url.searchParams.get('dataset') || undefined,
            platform: url.searchParams.get('platform') || undefined,
            status: url.searchParams.get('status') || undefined,
            niche: url.searchParams.get('niche') || undefined,
            q: url.searchParams.get('q') || undefined,
          });
          return sendJson(res, 200, { profiles });
        }
        if (method === 'POST' && sub === '/profiles') {
          const body = await readJsonBody(req);
          return sendJson(res, 201, { profile: createProfile(db, session.user_id, wsId, body) });
        }
        const profMatch = sub.match(/^\/profiles\/([^/]+)$/);
        if (profMatch) {
          const pid = decodeURIComponent(profMatch[1]);
          if (method === 'GET') return sendJson(res, 200, { profile: getProfile(db, session.user_id, wsId, pid) });
          if (method === 'PATCH') return sendJson(res, 200, { profile: updateProfile(db, session.user_id, wsId, pid, await readJsonBody(req)) });
          if (method === 'DELETE') return sendJson(res, 200, deleteProfile(db, session.user_id, wsId, pid));
        }

        // Profile sub-resources (F-06, F-07, F-11, F-17, F-18)
        const profSub = sub.match(/^\/profiles\/([^/]+)\/(.+)$/);
        if (profSub) {
          const pid = decodeURIComponent(profSub[1]);
          const action = profSub[2];
          if (method === 'POST' && action === 'snapshots') {
            requireWorkspaceRole(db, session.user_id, wsId, 'analyst');
            const body = await readJsonBody(req);
            const records = Array.isArray(body.records) ? body.records : [body];
            return sendJson(res, 201, { snapshots: writeProfileMetricSnapshots(db, wsId, pid, records) });
          }
          if (method === 'POST' && action === 'posts') {
            requireWorkspaceRole(db, session.user_id, wsId, 'analyst');
            const body = await readJsonBody(req);
            const post = upsertPost(db, wsId, pid, body);
            let metrics = [];
            if (Array.isArray(body.metrics) && body.metrics.length) {
              metrics = writePostMetricSnapshots(db, wsId, post.id, body.metrics);
            }
            return sendJson(res, 201, { post, metrics });
          }
          if (method === 'GET' && action === 'overview') {
            return sendJson(res, 200, getProfileOverview(db, session.user_id, wsId, pid, {
              dataset,
              period_start: url.searchParams.get('period_start') || null,
              period_end: url.searchParams.get('period_end') || null,
            }));
          }
          if (method === 'GET' && action === 'growth') {
            return sendJson(res, 200, getProfileGrowth(db, session.user_id, wsId, pid, {
              dataset,
              metric_key: url.searchParams.get('metric_key') || 'followers_total',
              period_start: url.searchParams.get('period_start') || null,
              period_end: url.searchParams.get('period_end') || null,
            }));
          }
          if (method === 'GET' && action === 'audience') {
            return sendJson(res, 200, getAudienceInsights(db, session.user_id, wsId, pid, { dataset }));
          }
          if (method === 'POST' && action === 'audience') {
            return sendJson(res, 201, saveAudienceSnapshot(db, session.user_id, wsId, pid, await readJsonBody(req)));
          }
          if (method === 'GET' && action === 'score') {
            return sendJson(res, 200, calculateProfPulseScore(db, session.user_id, wsId, pid, { dataset }));
          }
        }

        // Canonical Metric Diagnostics (F-06)
        if (method === 'GET' && sub === '/diagnostics') {
          return sendJson(res, 200, getDataDiagnostics(db, session.user_id, wsId, dataset));
        }

        // CSV Import (F-04)
        if (method === 'GET' && sub === '/imports') {
          return sendJson(res, 200, { jobs: listImportJobs(db, session.user_id, wsId) });
        }
        if (method === 'POST' && sub === '/imports/preview') {
          return sendJson(res, 201, previewCsvImport(db, session.user_id, wsId, await readJsonBody(req)));
        }
        const impCommit = sub.match(/^\/imports\/([^/]+)\/commit$/);
        if (method === 'POST' && impCommit) {
          return sendJson(res, 200, commitCsvImport(db, session.user_id, wsId, decodeURIComponent(impCommit[1])));
        }

        // Engagement Rate Calculator (F-08)
        if (method === 'POST' && sub === '/er/calculate') {
          requireWorkspaceRole(db, session.user_id, wsId, 'viewer');
          const body = await readJsonBody(req);
          const result = calculateProfileEr(db, wsId, body.profile_id, body);
          return sendJson(res, 200, result);
        }
        if (method === 'POST' && sub === '/er/save') {
          const body = await readJsonBody(req);
          const result = calculateProfileEr(db, wsId, body.profile_id, body);
          return sendJson(res, 201, saveCalculation(db, session.user_id, wsId, result));
        }
        if (method === 'GET' && sub === '/calculations') {
          return sendJson(res, 200, { calculations: listCalculations(db, session.user_id, wsId, dataset) });
        }

        // Post & Content Analyzer (F-09)
        if (method === 'GET' && sub === '/posts') {
          return sendJson(res, 200, analyzePosts(db, session.user_id, wsId, {
            dataset,
            profile_id: url.searchParams.get('profile_id') || null,
            content_type: url.searchParams.get('content_type') || null,
            sort_by: url.searchParams.get('sort_by') || 'interactions',
            order: url.searchParams.get('order') || 'desc',
          }));
        }

        // Performance Dashboard (F-10)
        if (method === 'GET' && sub === '/dashboard') {
          return sendJson(res, 200, getPerformanceDashboard(db, session.user_id, wsId, {
            dataset,
            platform: url.searchParams.get('platform') || null,
            profile_id: url.searchParams.get('profile_id') || null,
            content_type: url.searchParams.get('content_type') || null,
          }));
        }

        // Comparison & Benchmarking (F-12)
        if (method === 'POST' && sub === '/compare') {
          return sendJson(res, 200, compareProfiles(db, session.user_id, wsId, await readJsonBody(req)));
        }

        // Reports & Export (F-14)
        if (method === 'GET' && sub === '/reports') {
          return sendJson(res, 200, { reports: listReports(db, session.user_id, wsId, url.searchParams.get('dataset') || null) });
        }
        if (method === 'POST' && sub === '/reports') {
          return sendJson(res, 201, createReport(db, session.user_id, wsId, await readJsonBody(req)));
        }
        const rptMatch = sub.match(/^\/reports\/([^/]+)(\/csv|\/pdf|\/share)?$/);
        if (rptMatch) {
          const rptId = decodeURIComponent(rptMatch[1]);
          const suffix = rptMatch[2] || '';
          if (method === 'GET' && !suffix) return sendJson(res, 200, getReport(db, session.user_id, wsId, rptId));
          if (method === 'GET' && suffix === '/csv') {
            const csv = exportReportCsv(db, session.user_id, wsId, rptId);
            setSecurityHeaders(res);
            res.writeHead(200, {
              'Content-Type': 'text/csv; charset=utf-8',
              'Content-Disposition': `attachment; filename="profpulse-${rptId}.csv"`,
            });
            return res.end(csv);
          }
          if (method === 'GET' && suffix === '/pdf') {
            const pdf = exportReportPdf(db, session.user_id, wsId, rptId);
            setSecurityHeaders(res);
            res.writeHead(200, {
              'Content-Type': 'application/pdf',
              'Content-Disposition': `attachment; filename="profpulse-${rptId}.pdf"`,
            });
            return res.end(pdf);
          }
          if (method === 'POST' && suffix === '/share') {
            const body = await readJsonBody(req);
            return sendJson(res, 201, createShareLink(db, session.user_id, wsId, rptId, body.ttl_hours));
          }
          if (method === 'DELETE' && suffix === '/share') {
            return sendJson(res, 200, revokeShareLink(db, session.user_id, wsId, rptId));
          }
        }

        // Integration Packs (F-21)
        if (method === 'GET' && sub === '/packs') {
          requireWorkspaceRole(db, session.user_id, wsId, 'viewer');
          return sendJson(res, 200, { packs: listIntegrationPacks(db) });
        }
        const packMatch = sub.match(/^\/packs\/([^/]+)$/);
        if (method === 'PATCH' && packMatch) {
          return sendJson(res, 200, updateIntegrationPackState(db, session.user_id, wsId, decodeURIComponent(packMatch[1]), await readJsonBody(req)));
        }

        // Connections & OAuth (F-03)
        if (method === 'GET' && sub === '/connections') {
          return sendJson(res, 200, { connections: listConnections(db, session.user_id, wsId) });
        }
        if (method === 'POST' && sub === '/connections/oauth/start') {
          return sendJson(res, 201, startOAuthConnection(db, session.user_id, wsId, await readJsonBody(req)));
        }
        if (method === 'POST' && sub === '/connections/oauth/callback') {
          return sendJson(res, 200, completeOAuthCallback(db, session.user_id, wsId, await readJsonBody(req)));
        }
        const conRevoke = sub.match(/^\/connections\/([^/]+)\/revoke$/);
        if (method === 'POST' && conRevoke) {
          return sendJson(res, 200, revokeConnection(db, session.user_id, wsId, decodeURIComponent(conRevoke[1])));
        }

        // Sync Jobs (F-15)
        if (method === 'GET' && sub === '/sync/jobs') {
          return sendJson(res, 200, { jobs: listSyncJobs(db, session.user_id, wsId) });
        }
        if (method === 'POST' && sub === '/sync/run') {
          return sendJson(res, 201, runSyncJob(db, session.user_id, wsId, await readJsonBody(req)));
        }

        // Alerts (F-16)
        if (method === 'GET' && sub === '/alerts/rules') {
          return sendJson(res, 200, { rules: listAlertRules(db, session.user_id, wsId) });
        }
        if (method === 'POST' && sub === '/alerts/rules') {
          return sendJson(res, 201, createAlertRule(db, session.user_id, wsId, await readJsonBody(req)));
        }
        if (method === 'POST' && sub === '/alerts/evaluate') {
          return sendJson(res, 200, evaluateAlertRules(db, session.user_id, wsId, await readJsonBody(req)));
        }
        if (method === 'GET' && sub === '/alerts/events') {
          return sendJson(res, 200, { events: listAlertEvents(db, session.user_id, wsId) });
        }

        // Campaigns (F-13)
        if (method === 'GET' && sub === '/campaigns') {
          return sendJson(res, 200, { campaigns: listCampaigns(db, session.user_id, wsId, url.searchParams.get('dataset') || null) });
        }
        if (method === 'POST' && sub === '/campaigns') {
          return sendJson(res, 201, createCampaign(db, session.user_id, wsId, await readJsonBody(req)));
        }
        const cmpMatch = sub.match(/^\/campaigns\/([^/]+)(\/profiles)?$/);
        if (cmpMatch) {
          const cid = decodeURIComponent(cmpMatch[1]);
          if (method === 'GET' && !cmpMatch[2]) return sendJson(res, 200, getCampaign(db, session.user_id, wsId, cid));
          if (method === 'POST' && cmpMatch[2] === '/profiles') {
            return sendJson(res, 201, addProfileToCampaign(db, session.user_id, wsId, cid, await readJsonBody(req)));
          }
        }
        const dlvMatch = sub.match(/^\/campaign-profiles\/([^/]+)\/deliverables$/);
        if (method === 'POST' && dlvMatch) {
          return sendJson(res, 201, addDeliverable(db, session.user_id, wsId, decodeURIComponent(dlvMatch[1]), await readJsonBody(req)));
        }

        // ProfPulse Score (F-18)
        if (method === 'GET' && sub === '/score/config') {
          requireWorkspaceRole(db, session.user_id, wsId, 'viewer');
          return sendJson(res, 200, getActiveScoreConfig(db, wsId));
        }
        if (method === 'PUT' && sub === '/score/config') {
          return sendJson(res, 200, saveScoreConfig(db, session.user_id, wsId, await readJsonBody(req)));
        }

        // AI Insights (F-19)
        if (method === 'POST' && sub === '/ai/consent') {
          const body = await readJsonBody(req);
          return sendJson(res, 200, setAiConsent(db, session.user_id, wsId, Boolean(body.enabled)));
        }
        if (method === 'POST' && sub === '/ai/insights') {
          return sendJson(res, 201, generateAiInsights(db, session.user_id, wsId, await readJsonBody(req)));
        }
        if (method === 'GET' && sub === '/ai/insights') {
          return sendJson(res, 200, { insights: listAiInsights(db, session.user_id, wsId, url.searchParams.get('dataset') || null) });
        }

        // Creator/KOL Discovery (F-20)
        if (method === 'GET' && sub === '/discovery') {
          return sendJson(res, 200, discoverCreators(db, session.user_id, wsId, {
            dataset,
            platform: url.searchParams.get('platform') || undefined,
            niche: url.searchParams.get('niche') || undefined,
            country: url.searchParams.get('country') || undefined,
            tier: url.searchParams.get('tier') || undefined,
            q: url.searchParams.get('q') || undefined,
            min_followers: url.searchParams.get('min_followers') ?? undefined,
            max_followers: url.searchParams.get('max_followers') ?? undefined,
          }));
        }

        return sendJson(res, 404, { error: { code: 'not_found', message: 'Endpoint tidak ditemukan.' } });
      }

      if (pathname.startsWith('/api/')) {
        return sendJson(res, 404, { error: { code: 'not_found', message: 'Endpoint tidak ditemukan.' } });
      }

      // Static frontend serving (safe path normalization)
      let relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const fullPath = path.resolve(PUBLIC_DIR, relPath);
      if (!fullPath.startsWith(PUBLIC_DIR)) {
        return sendJson(res, 403, { error: { code: 'forbidden', message: 'Akses ditolak.' } });
      }
      if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
        const ext = path.extname(fullPath);
        setSecurityHeaders(res);
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        return fs.createReadStream(fullPath).pipe(res);
      }
      const indexFile = path.join(PUBLIC_DIR, 'index.html');
      if (fs.existsSync(indexFile)) {
        setSecurityHeaders(res);
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return fs.createReadStream(indexFile).pipe(res);
      }
      return sendJson(res, 404, { error: { code: 'not_found', message: 'File tidak ditemukan.' } });
    } catch (err) {
      if (err instanceof AppError) {
        return sendJson(res, err.status, {
          error: { code: err.code, message: err.message, details: err.details || undefined },
        });
      }
      console.error('Unhandled error:', err.message);
      return sendJson(res, 500, {
        error: { code: 'internal_error', message: 'Terjadi kesalahan internal server.' },
      });
    }
  });

  return server;
}
