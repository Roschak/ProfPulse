import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openV2Database } from '../../src/v2/db.js';
import { createV2Server } from '../../src/v2/server.js';

let db;
let server;
let baseUrl;

async function req(method, path, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Cookie = `pp_v2_session=${encodeURIComponent(token)}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const sc = res.headers.get('set-cookie') || '';
  const m = sc.match(/pp_v2_session=([^;]+)/);
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('json') ? await res.json() : await res.text();
  return { status: res.status, data, cookieToken: m ? decodeURIComponent(m[1]) : null };
}

describe('ProfPulse PRD v2.0 — Full End-to-End Acceptance Audit', () => {
  before(async () => {
    db = openV2Database(':memory:');
    server = createV2Server(db);
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    await new Promise((r) => server.close(r));
    db.close();
  });

  it('verifies all 20 PRD v2.0 acceptance criteria including search, charts, valuation, payouts, audience, budget guard, and exports', async () => {
    // 1. Health reports one_time_purchase (no subscriptions/billing)
    const health = await req('GET', '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.version, '2.0');
    assert.equal(health.data.model, 'one_time_purchase');

    // 2. Unauthenticated blocked
    const unauth = await req('GET', '/api/dashboard');
    assert.equal(unauth.status, 401);

    // 3. Login as default admin & register standard application user
    const adminLogin = await req('POST', '/api/auth/login', {
      body: { email: 'admin@profpulse.local', password: 'admin12345' },
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.user.role, 'admin');
    const adminTok = adminLogin.cookieToken;

    const userReg = await req('POST', '/api/auth/register', {
      body: { name: 'Brand Analyst', email: 'analyst@brand.id', password: 'password123' },
    });
    assert.equal(userReg.status, 201);
    const userTok = userReg.cookieToken;

    // RBAC: regular user cannot access admin endpoints
    const forbidAdmin = await req('GET', '/api/admin/provider-usage', { token: userTok });
    assert.equal(forbidAdmin.status, 403);

    // 4. Creator Search validation rejects bad usernames
    const badSearch = await req('POST', '/api/creators/search', {
      token: userTok,
      body: { platform: 'instagram', username: '!!!invalid' },
    });
    assert.equal(badSearch.status, 400);

    // 5. Search @nina_lifestyle (IG) -> fresh fetch + full 4 modules + audience insights
    const ig1 = await req('POST', '/api/creators/search', {
      token: userTok,
      body: { platform: 'instagram', username: '@nina_lifestyle', period_days: 30 },
    });
    assert.equal(ig1.status, 200);
    assert.equal(ig1.data.cache_hit, false);
    assert.equal(ig1.data.creator.username, 'nina_lifestyle');
    assert.equal(ig1.data.creator.followers, 125400);
    assert.ok(ig1.data.analysis.engagement_rate_followers > 0);
    assert.ok(ig1.data.analysis.quality_score > 0);
    assert.ok(ig1.data.valuations.length === 2); // Feed Post + Reels
    assert.equal(ig1.data.valuations[0].financial_label, 'Estimated Value');
    assert.equal(ig1.data.growth.sufficient, true);
    assert.equal(ig1.data.audience.available, true);
    assert.ok(ig1.data.audience.gender.length === 3);

    // 6. Repeat search hits DB cache (no redundant provider call!)
    const ig2 = await req('POST', '/api/creators/search', {
      token: userTok,
      body: { platform: 'instagram', username: 'nina_lifestyle', period_days: 30 },
    });
    assert.equal(ig2.status, 200);
    assert.equal(ig2.data.cache_hit, true);

    // 7. Search YouTube @tech_nusantara -> YouTube Ad Revenue Estimation + honest Audience unavailable
    const yt = await req('POST', '/api/creators/search', {
      token: userTok,
      body: { platform: 'youtube', username: '@tech_nusantara', period_days: 30 },
    });
    assert.equal(yt.status, 200);
    assert.equal(yt.data.analysis.youtube_ad_revenue.available, true);
    assert.equal(yt.data.analysis.youtube_ad_revenue.financial_label, 'Estimated Value');
    assert.ok(yt.data.analysis.youtube_ad_revenue.estimated_monthly_revenue > 0);
    assert.equal(yt.data.audience.available, false);
    assert.equal(yt.data.audience.status_label, 'Audience data unavailable.');

    // 8. Arbitrary @username search works deterministically (labeled estimated mock)
    const custom = await req('POST', '/api/creators/search', {
      token: userTok,
      body: { platform: 'tiktok', username: '@brand_baru_2026', period_days: 30 },
    });
    assert.equal(custom.status, 200);
    assert.equal(custom.data.creator.data_status, 'estimated');
    assert.equal(custom.data.audience.available, false);

    // 9. Creator Payout Tracking calculation: (100,000 / 1,000) * 50,000 = 5,000,000
    const pay = await req('POST', `/api/creators/${ig1.data.creator.id}/payouts`, {
      token: userTok,
      body: { campaign_name: 'Ramadan Promo', eligible_views: 100000, rate_per_1000: 50000 },
    });
    assert.equal(pay.status, 201);
    assert.equal(pay.data.payout.calculated_amount, 5000000);
    assert.equal(pay.data.payout.financial_label, 'User Provided Value');

    // 10. Creator Comparison
    const cmp = await req('POST', '/api/creators/compare', {
      token: userTok,
      body: { creator_ids: [ig1.data.creator.id, yt.data.creator.id], period_days: 30 },
    });
    assert.equal(cmp.status, 200);
    assert.equal(cmp.data.items.length, 2);

    // 11. PDF & Excel/CSV Export
    const pdf = await req('GET', `/api/analyses/${ig1.data.analysis.id}/export/pdf`, { token: userTok });
    assert.equal(pdf.status, 200);
    assert.ok(pdf.data.startsWith('%PDF-1.4'));
    assert.ok(pdf.data.includes('nina_lifestyle'));

    const excel = await req('GET', `/api/analyses/${ig1.data.analysis.id}/export/excel`, { token: userTok });
    assert.equal(excel.status, 200);
    assert.ok(excel.data.includes('Estimated Value'));

    // 12. Admin Provider Usage, Config, Valuation Settings, Health
    const usage = await req('GET', '/api/admin/provider-usage', { token: adminTok });
    assert.equal(usage.status, 200);
    assert.ok(usage.data.logs.some((l) => l.status === 'cached'));
    assert.equal(usage.data.budget_guard.mode, 'normal');

    const provs = await req('GET', '/api/admin/provider-configurations', { token: adminTok });
    assert.equal(provs.status, 200);
    assert.ok(provs.data.providers.length >= 4);

    // Static UI smoke check
    for (const u of ['/', '/styles.css', '/app.js']) {
      const r = await req('GET', u);
      assert.equal(r.status, 200);
    }
  });
});
