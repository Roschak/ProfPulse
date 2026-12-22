import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase } from '../../src/db/database.js';
import { createAppServer } from '../../src/server/app.js';

let server;
let baseUrl;
let db;

async function req(method, path, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Cookie = `pp_session=${encodeURIComponent(token)}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.get('set-cookie') || '';
  const match = setCookie.match(/pp_session=([^;]+)/);
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('json') ? await res.json() : await res.text();
  return { status: res.status, data, cookieToken: match ? decodeURIComponent(match[1]) : null, headers: res.headers };
}

describe('End-to-End Audit — All 21 Features (F-01 through F-21)', () => {
  before(async () => {
    db = openDatabase(':memory:');
    server = createAppServer(db);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });

  it('audits F-01 through F-21 end-to-end including RBAC, isolation, failure paths, and security', async () => {
    // 1. Health & catalog
    const health = await req('GET', '/api/health');
    assert.equal(health.status, 200);
    const catalog = await req('GET', '/api/catalog');
    assert.equal(catalog.status, 200);
    assert.ok(catalog.data.metrics.length >= 15);
    assert.equal(catalog.data.formulas.length, 5);
    assert.equal(catalog.data.platforms.length, 9);

    // 2. Unauthenticated access rejected
    const unauth = await req('GET', '/api/workspaces');
    assert.equal(unauth.status, 401);

    // 3. F-01: Register owner & viewer & outsider
    const ownerReg = await req('POST', '/api/auth/register', { body: { email: 'owner@test.id', password: 'password123', display_name: 'Owner' } });
    assert.equal(ownerReg.status, 201);
    const ownerTok = ownerReg.cookieToken;
    assert.ok(ownerTok);

    const viewerReg = await req('POST', '/api/auth/register', { body: { email: 'viewer@test.id', password: 'password123', display_name: 'Viewer' } });
    assert.equal(viewerReg.status, 201);
    const viewerTok = viewerReg.cookieToken;

    const outsiderReg = await req('POST', '/api/auth/register', { body: { email: 'outsider@test.id', password: 'password123', display_name: 'Outsider' } });
    const outsiderTok = outsiderReg.cookieToken;

    // Create workspace
    const wsRes = await req('POST', '/api/workspaces', {
      token: ownerTok,
      body: { name: 'Agensi Audit', purpose: 'agency', timezone: 'Asia/Jakarta', currency: 'IDR', selected_platforms: ['instagram', 'youtube'], consent_accepted: true },
    });
    assert.equal(wsRes.status, 201);
    const wsId = wsRes.data.workspace.id;

    // Cross-workspace isolation returns 404
    const cross = await req('GET', `/api/workspaces/${wsId}/profiles`, { token: outsiderTok });
    assert.equal(cross.status, 404);

    // Invite viewer & accept
    const inv = await req('POST', `/api/workspaces/${wsId}/invitations`, {
      token: ownerTok,
      body: { email: 'viewer@test.id', role: 'viewer' },
    });
    assert.equal(inv.status, 201);
    const badAccept = await req('POST', '/api/invitations/accept', { token: outsiderTok, body: { invite_token: inv.data.invite_token } });
    assert.equal(badAccept.status, 403);
    const goodAccept = await req('POST', '/api/invitations/accept', { token: viewerTok, body: { invite_token: inv.data.invite_token } });
    assert.equal(goodAccept.status, 200);

    // RBAC: Viewer cannot create profiles or export workspace
    const viewerWrite = await req('POST', `/api/workspaces/${wsId}/profiles`, { token: viewerTok, body: { platform: 'instagram', handle: 'forbidden' } });
    assert.equal(viewerWrite.status, 403);
    const viewerExport = await req('POST', `/api/workspaces/${wsId}/export`, { token: viewerTok });
    assert.equal(viewerExport.status, 403);

    // Last owner cannot be demoted
    const ownerMe = await req('GET', '/api/auth/me', { token: ownerTok });
    const demote = await req('PATCH', `/api/workspaces/${wsId}/members/${ownerMe.data.user.id}/role`, {
      token: ownerTok,
      body: { role: 'viewer' },
    });
    assert.equal(demote.status, 409);

    // 4. F-05: Load demo dataset & verify isolation from real
    const demoLoad = await req('POST', `/api/workspaces/${wsId}/demo/load`, { token: ownerTok });
    assert.equal(demoLoad.status, 201);
    assert.equal(demoLoad.data.profiles_count, 3);
    const realProfilesBefore = await req('GET', `/api/workspaces/${wsId}/profiles?dataset=real`, { token: ownerTok });
    assert.equal(realProfilesBefore.data.profiles.length, 0);
    const demoProfiles = await req('GET', `/api/workspaces/${wsId}/profiles?dataset=demo`, { token: ownerTok });
    assert.equal(demoProfiles.data.profiles.length, 3);

    // 5. F-02 & F-06: Create real profile, write conflicting snapshots from two sources
    const profRes = await req('POST', `/api/workspaces/${wsId}/profiles`, {
      token: ownerTok,
      body: { platform: 'instagram', handle: 'real_creator', display_name: 'Real Creator', niche: 'beauty', source_type: 'user_import', dataset: 'real' },
    });
    assert.equal(profRes.status, 201);
    const realPid = profRes.data.profile.id;

    // Duplicate handle rejected
    const dupProf = await req('POST', `/api/workspaces/${wsId}/profiles`, {
      token: ownerTok,
      body: { platform: 'instagram', handle: 'real_creator', dataset: 'real' },
    });
    assert.equal(dupProf.status, 409);

    // Two sources report different follower counts on the same date -> conflict detected
    await req('POST', `/api/workspaces/${wsId}/profiles/${realPid}/snapshots`, {
      token: ownerTok,
      body: {
        metric_key: 'followers_total', metric_value: 10000, value_status: 'value',
        source_type: 'user_import', source_provider: 'csv_a', access_scope: 'imported',
        collected_at: '2026-12-10T00:00:00Z', idempotency_key: 'k1',
      },
    });
    await req('POST', `/api/workspaces/${wsId}/profiles/${realPid}/snapshots`, {
      token: ownerTok,
      body: {
        metric_key: 'followers_total', metric_value: 10500, value_status: 'value',
        source_type: 'public_data', source_provider: 'api_b', access_scope: 'public',
        collected_at: '2026-12-10T00:00:00Z', idempotency_key: 'k2',
      },
    });
    // Idempotent replay does not duplicate
    const replay = await req('POST', `/api/workspaces/${wsId}/profiles/${realPid}/snapshots`, {
      token: ownerTok,
      body: {
        metric_key: 'followers_total', metric_value: 10000, value_status: 'value',
        source_type: 'user_import', source_provider: 'csv_a', access_scope: 'imported',
        collected_at: '2026-12-10T00:00:00Z', idempotency_key: 'k1',
      },
    });
    assert.equal(replay.data.snapshots[0].idempotent_replay, true);

    const diag = await req('GET', `/api/workspaces/${wsId}/diagnostics?dataset=real`, { token: ownerTok });
    assert.equal(diag.status, 200);
    assert.ok(diag.data.open_conflicts.length >= 1);
    const diagViewer = await req('GET', `/api/workspaces/${wsId}/diagnostics?dataset=real`, { token: viewerTok });
    assert.equal(diagViewer.status, 403);

    // 6. F-04: CSV Preview + Commit + Invalid Row Isolation + Idempotent Retry
    const csvText = [
      'platform,handle,platform_post_id,published_at,content_type,caption,likes,comments,shares,saves,views,collected_at',
      'instagram,real_creator,P-1,2026-12-01T10:00:00Z,reel_short,"=SUM(A1)",500,50,20,30,10000,2026-12-02T10:00:00Z',
      'instagram,real_creator,P-2,2026-12-05T10:00:00Z,image,"Normal",0,0,,,2000,2026-12-06T10:00:00Z',
      'invalid_plat,real_creator,P-BAD,2026-12-05T10:00:00Z,image,"Bad",10,1,,,100,2026-12-06T10:00:00Z',
    ].join('\n');
    const prev = await req('POST', `/api/workspaces/${wsId}/imports/preview`, {
      token: ownerTok,
      body: { import_type: 'posts', file_name: 'audit.csv', csv_text: csvText },
    });
    assert.equal(prev.status, 201);
    assert.equal(prev.data.row_counts.valid, 2);
    assert.equal(prev.data.row_counts.invalid, 1);

    const commit = await req('POST', `/api/workspaces/${wsId}/imports/${prev.data.id}/commit`, { token: ownerTok });
    assert.equal(commit.status, 200);
    assert.equal(commit.data.rows_committed, 2);

    const commitAgain = await req('POST', `/api/workspaces/${wsId}/imports/${prev.data.id}/commit`, { token: ownerTok });
    assert.equal(commitAgain.data.idempotent_replay, true);

    // 7. F-07, F-08, F-09, F-10, F-11, F-12
    const igDemoPid = demoProfiles.data.profiles.find((p) => p.platform === 'instagram').id;
    const ytDemoPid = demoProfiles.data.profiles.find((p) => p.platform === 'youtube').id;

    const overview = await req('GET', `/api/workspaces/${wsId}/profiles/${igDemoPid}/overview?dataset=demo`, { token: viewerTok });
    assert.equal(overview.status, 200);
    assert.equal(overview.data.followers.value, 125400);
    assert.ok(overview.data.engagement_rates.average_er_followers.value > 0);

    const erCalc = await req('POST', `/api/workspaces/${wsId}/er/calculate`, {
      token: viewerTok,
      body: { profile_id: realPid, formula_key: 'average_er_followers', dataset: 'real' },
    });
    assert.equal(erCalc.status, 200);
    assert.equal(erCalc.data.coverage.total_posts, 2);

    const erSaveViewer = await req('POST', `/api/workspaces/${wsId}/er/save`, {
      token: viewerTok,
      body: { profile_id: realPid, formula_key: 'average_er_followers', dataset: 'real' },
    });
    assert.equal(erSaveViewer.status, 403);

    const posts = await req('GET', `/api/workspaces/${wsId}/posts?dataset=demo`, { token: viewerTok });
    assert.equal(posts.status, 200);
    assert.ok(posts.data.posts.some((p) => p.is_outlier));

    const dash = await req('GET', `/api/workspaces/${wsId}/dashboard?dataset=demo`, { token: viewerTok });
    assert.equal(dash.status, 200);
    assert.equal(dash.data.is_demo, true);

    const growth = await req('GET', `/api/workspaces/${wsId}/profiles/${igDemoPid}/growth?dataset=demo`, { token: viewerTok });
    assert.equal(growth.status, 200);
    assert.equal(growth.data.snapshot_count, 4);
    assert.equal(growth.data.no_interpolation, true);

    const compare = await req('POST', `/api/workspaces/${wsId}/compare`, {
      token: viewerTok,
      body: { profile_ids: [igDemoPid, ytDemoPid], dataset: 'demo' },
    });
    assert.equal(compare.status, 200);
    assert.equal(compare.data.compatibility_status, 'warning'); // different platforms

    // 8. F-14: Reports, CSV formula escape, searchable PDF, share link + revoke
    const rpt = await req('POST', `/api/workspaces/${wsId}/reports`, {
      token: ownerTok,
      body: { type: 'posts', title: 'Audit Posts', dataset: 'real' },
    });
    assert.equal(rpt.status, 201);
    const csvExport = await req('GET', `/api/workspaces/${wsId}/reports/${rpt.data.id}/csv`, { token: ownerTok });
    assert.equal(csvExport.status, 200);
    assert.ok(csvExport.data.includes("'=SUM(A1)")); // formula injection neutralized

    const pdfExport = await req('GET', `/api/workspaces/${wsId}/reports/${rpt.data.id}/pdf`, { token: ownerTok });
    assert.equal(pdfExport.status, 200);
    assert.ok(pdfExport.data.startsWith('%PDF-1.4'));

    const share = await req('POST', `/api/workspaces/${wsId}/reports/${rpt.data.id}/share`, { token: ownerTok, body: { ttl_hours: 1 } });
    assert.equal(share.status, 201);
    const sharedRead = await req('GET', `/api/shared/${share.data.share_token}`);
    assert.equal(sharedRead.status, 200);
    assert.equal(sharedRead.data.read_only, true);
    await req('DELETE', `/api/workspaces/${wsId}/reports/${rpt.data.id}/share`, { token: ownerTok });
    const afterRevoke = await req('GET', `/api/shared/${share.data.share_token}`);
    assert.equal(afterRevoke.status, 404);

    // 9. F-21, F-03, F-15: Integration pack compliance gate, OAuth CSRF + token safety, Sync failure safety
    const badLive = await req('PATCH', `/api/workspaces/${wsId}/packs/instagram`, {
      token: ownerTok,
      body: { adapter_mode: 'live', compliance_verified: false },
    });
    assert.equal(badLive.status, 400);

    const startOAuth = await req('POST', `/api/workspaces/${wsId}/connections/oauth/start`, {
      token: ownerTok,
      body: { platform: 'instagram', external_account_id: 'ig_acct_1' },
    });
    assert.equal(startOAuth.status, 201);

    const badCsrf = await req('POST', `/api/workspaces/${wsId}/connections/oauth/callback`, {
      token: ownerTok,
      body: { connection_id: startOAuth.data.connection_id, oauth_state: 'wrong', access_token: 'tok_secret_12345' },
    });
    assert.equal(badCsrf.status, 403);

    const okOAuth = await req('POST', `/api/workspaces/${wsId}/connections/oauth/callback`, {
      token: ownerTok,
      body: { connection_id: startOAuth.data.connection_id, oauth_state: startOAuth.data.oauth_state, access_token: 'tok_secret_12345' },
    });
    assert.equal(okOAuth.status, 200);
    assert.equal(okOAuth.data.status, 'active');
    assert.ok(!JSON.stringify(okOAuth.data).includes('tok_secret_12345')); // token never returned!

    const rateLim = await req('POST', `/api/workspaces/${wsId}/sync/run`, {
      token: ownerTok,
      body: { connection_id: startOAuth.data.connection_id, profile_id: realPid, simulate: 'rate_limit' },
    });
    assert.equal(rateLim.data.status, 'rate_limited');
    assert.equal(rateLim.data.metrics_written, 0);

    const syncOk = await req('POST', `/api/workspaces/${wsId}/sync/run`, {
      token: ownerTok,
      body: { connection_id: startOAuth.data.connection_id, profile_id: realPid, idempotency_key: 'sync_1' },
    });
    assert.equal(syncOk.data.status, 'succeeded');
    assert.equal(syncOk.data.adapter_mode, 'contract_mock');

    const revokeConn = await req('POST', `/api/workspaces/${wsId}/connections/${startOAuth.data.connection_id}/revoke`, { token: ownerTok });
    assert.equal(revokeConn.data.status, 'revoked');

    // 10. F-16: Alerts + dedup
    const rule = await req('POST', `/api/workspaces/${wsId}/alerts/rules`, {
      token: ownerTok,
      body: { name: 'Followers > 50000', metric_key: 'followers_total', operator: 'gt', threshold: 50000 },
    });
    assert.equal(rule.status, 201);
    const ev1 = await req('POST', `/api/workspaces/${wsId}/alerts/evaluate`, { token: ownerTok, body: { dataset: 'demo' } });
    assert.ok(ev1.data.triggered_count >= 1);
    const ev2 = await req('POST', `/api/workspaces/${wsId}/alerts/evaluate`, { token: ownerTok, body: { dataset: 'demo' } });
    assert.equal(ev2.data.triggered_count, 0); // deduplicated same day

    // 11. F-13: Campaign Workspace (demo/real mismatch blocked)
    const camp = await req('POST', `/api/workspaces/${wsId}/campaigns`, {
      token: ownerTok,
      body: { name: 'Q1 Launch', budget_amount: 10000000, currency: 'IDR', dataset: 'real' },
    });
    assert.equal(camp.status, 201);
    const badMix = await req('POST', `/api/workspaces/${wsId}/campaigns/${camp.data.id}/profiles`, {
      token: ownerTok,
      body: { profile_id: igDemoPid, status: 'shortlisted' },
    });
    assert.equal(badMix.status, 400);
    const okAdd = await req('POST', `/api/workspaces/${wsId}/campaigns/${camp.data.id}/profiles`, {
      token: ownerTok,
      body: { profile_id: realPid, status: 'approved', fee_amount: 2500000, currency: 'IDR' },
    });
    assert.equal(okAdd.status, 201);
    assert.equal(okAdd.data.fee_totals_by_currency.IDR, 2500000);

    // 12. F-17, F-18, F-19, F-20: Audience, Score, AI consent/grounding, Discovery
    const aud = await req('GET', `/api/workspaces/${wsId}/profiles/${igDemoPid}/audience?dataset=demo`, { token: viewerTok });
    assert.equal(aud.data.demographics_available, true);

    const scoreInsufficient = await req('GET', `/api/workspaces/${wsId}/profiles/${realPid}/score?dataset=real`, { token: viewerTok });
    assert.equal(scoreInsufficient.data.eligibility_status, 'insufficient_data');
    assert.equal(scoreInsufficient.data.total_score, null);

    const badWeights = await req('PUT', `/api/workspaces/${wsId}/score/config`, {
      token: ownerTok,
      body: { weights: { engagement_rate: 50, median_interactions: 10, growth_trend: 0, posting_consistency: 0, data_coverage: 0 }, targets: { engagement_rate: 0.05, median_interactions: 500 } },
    });
    assert.equal(badWeights.status, 400);

    // AI disabled by default
    const aiBlocked = await req('POST', `/api/workspaces/${wsId}/ai/insights`, {
      token: ownerTok,
      body: { profile_id: igDemoPid, dataset: 'demo' },
    });
    assert.equal(aiBlocked.status, 403);
    await req('POST', `/api/workspaces/${wsId}/ai/consent`, { token: ownerTok, body: { enabled: true } });
    const aiOk = await req('POST', `/api/workspaces/${wsId}/ai/insights`, {
      token: ownerTok,
      body: { profile_id: igDemoPid, dataset: 'demo' },
    });
    assert.equal(aiOk.status, 201);
    assert.equal(aiOk.data.validation_status, 'validated');
    assert.ok(aiOk.data.citations.length >= 2);

    const disc = await req('GET', `/api/workspaces/${wsId}/discovery?dataset=demo&min_followers=60000`, { token: viewerTok });
    assert.equal(disc.status, 200);
    assert.equal(disc.data.total, 2);

    // 13. F-01 Export & Delete workspace with confirmation
    const wsExp = await req('POST', `/api/workspaces/${wsId}/export`, { token: ownerTok });
    assert.equal(wsExp.status, 201);
    const dl = await req('GET', `/api/workspaces/${wsId}/export/${wsExp.data.id}/download?token=${wsExp.data.download_token}`, { token: ownerTok });
    assert.equal(dl.status, 200);
    assert.ok(dl.data.manifest.counts.social_profiles >= 4);

    const badDel = await req('DELETE', `/api/workspaces/${wsId}`, { token: ownerTok, body: { confirm_name: 'Salah' } });
    assert.equal(badDel.status, 400);
    const okDel = await req('DELETE', `/api/workspaces/${wsId}`, { token: ownerTok, body: { confirm_name: 'Agensi Audit' } });
    assert.equal(okDel.status, 200);
    const afterDel = await req('GET', `/api/workspaces/${wsId}/profiles`, { token: ownerTok });
    assert.equal(afterDel.status, 404);
  });
});
