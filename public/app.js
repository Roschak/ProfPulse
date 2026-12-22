/* ProfPulse v2.0 — Search-First Creator Analytics & Valuation UI */
const state = {
  user: null,
  platforms: [],
  view: 'dashboard',
  currentResult: null,
  periodDays: 30,
};

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtNum = (v) => (v === null || v === undefined || !Number.isFinite(Number(v)) ? 'N/A' : Math.round(Number(v)).toLocaleString('id-ID'));
const fmtPct = (v) => (v === null || v === undefined || !Number.isFinite(Number(v)) ? 'N/A' : `${Number(v).toFixed(2)}%`);
const fmtRp = (v) => (v === null || v === undefined || !Number.isFinite(Number(v)) ? 'N/A' : `Rp ${Math.round(Number(v)).toLocaleString('id-ID')}`);

function badge(label, tone = 'info') {
  return `<span class="badge badge-${tone}">${esc(label)}</span>`;
}
function statusBadge(st) {
  if (['available', 'high', 'success', 'paid', 'approved', 'normal'].includes(st)) return badge(st, 'ok');
  if (['estimated', 'medium', 'stale', 'pending', 'calculated', 'moderate', 'user_provided'].includes(st)) return badge(st, 'warn');
  if (['unavailable', 'low', 'failed', 'rejected', 'critical', 'exhausted', 'insufficient_data'].includes(st)) return badge(st, 'err');
  return badge(st || '-', 'info');
}

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.add('hidden'), 3200);
}

async function api(url, opts = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    ...opts,
  });
  const ct = res.headers.get('content-type') || '';
  if (!res.ok) {
    const body = ct.includes('json') ? await res.json().catch(() => ({})) : {};
    throw new Error(body.error || `HTTP ${res.status}`);
  }
  return ct.includes('json') ? res.json() : res.text();
}

// Inline SVG Charts (zero external dependencies)
function renderGrowthLineSvg(points) {
  if (!points || points.length < 2) {
    return '<div class="alert alert-info">Data historis belum mencukupi untuk membuat grafik pertumbuhan (minimal 2 snapshot tersimpan).</div>';
  }
  const vals = points.map((p) => Number(p.followers || 0));
  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);
  const range = Math.max(1, maxV - minV);
  const w = 640; const h = 210; const padX = 48; const padY = 24;
  const xFor = (i) => padX + (i / (points.length - 1)) * (w - padX * 2);
  const yFor = (v) => h - padY - ((v - minV) / range) * (h - padY * 2);
  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(p.followers).toFixed(1)}`).join(' ');
  const areaD = `${pathD} L ${xFor(points.length - 1).toFixed(1)} ${h - padY} L ${xFor(0).toFixed(1)} ${h - padY} Z`;

  return `
    <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Grafik pertumbuhan followers" style="width:100%;height:auto;max-height:240px;">
      <defs>
        <linearGradient id="ppGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#2563eb" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#2563eb" stop-opacity="0.01" />
        </linearGradient>
      </defs>
      <line x1="${padX}" y1="${padY}" x2="${w - padX}" y2="${padY}" stroke="#e2e8f0" stroke-dasharray="4" />
      <line x1="${padX}" y1="${h - padY}" x2="${w - padX}" y2="${h - padY}" stroke="#cbd5e1" />
      <path d="${areaD}" fill="url(#ppGrad)" />
      <path d="${pathD}" fill="none" stroke="#2563eb" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
      ${points.map((p, i) => `
        <circle cx="${xFor(i).toFixed(1)}" cy="${yFor(p.followers).toFixed(1)}" r="4.5" fill="#fff" stroke="#2563eb" stroke-width="2.5">
          <title>${esc((p.recorded_at || '').slice(0, 10))}: ${fmtNum(p.followers)} followers</title>
        </circle>
        <text x="${xFor(i).toFixed(1)}" y="${h - 6}" text-anchor="middle" font-size="10" fill="#64748b">${esc((p.recorded_at || '').slice(5, 10))}</text>
      `).join('')}
      <text x="${padX - 6}" y="${padY + 4}" text-anchor="end" font-size="10" fill="#64748b">${fmtNum(maxV)}</text>
      <text x="${padX - 6}" y="${h - padY + 4}" text-anchor="end" font-size="10" fill="#64748b">${fmtNum(minV)}</text>
    </svg>
  `;
}

function renderScoreGaugeSvg(score) {
  const val = score === null || score === undefined ? 0 : Math.max(0, Math.min(100, Number(score)));
  const r = 46; const c = 2 * Math.PI * r;
  const offset = c * (1 - val / 100);
  const color = score === null ? '#94a3b8' : val >= 75 ? '#10b981' : val >= 60 ? '#f59e0b' : '#ef4444';
  return `
    <svg width="118" height="118" viewBox="0 0 118 118" role="img" aria-label="Account Quality Score ${score ?? 'N/A'}">
      <circle cx="59" cy="59" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="11" />
      <circle cx="59" cy="59" r="${r}" fill="none" stroke="${color}" stroke-width="11"
              stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"
              stroke-linecap="round" transform="rotate(-90 59 59)" />
      <text x="59" y="57" text-anchor="middle" font-size="24" font-weight="800" fill="#0f172a">${score !== null ? score : 'N/A'}</text>
      <text x="59" y="75" text-anchor="middle" font-size="10" fill="#64748b">/ 100</text>
    </svg>
  `;
}

function renderDonutSvg(items) {
  const colors = ['#2563eb', '#06b6d4', '#8b5cf6', '#f59e0b'];
  const total = items.reduce((s, x) => s + Number(x.percentage || 0), 0) || 1;
  const r = 42; const c = 2 * Math.PI * r;
  let acc = 0;
  const slices = items.map((item, i) => {
    const frac = Number(item.percentage || 0) / total;
    const dash = frac * c;
    const dashOffset = -acc * c;
    acc += frac;
    return `<circle cx="56" cy="56" r="${r}" fill="none" stroke="${colors[i % colors.length]}" stroke-width="18"
            stroke-dasharray="${dash.toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="${dashOffset.toFixed(2)}"
            transform="rotate(-90 56 56)" />`;
  }).join('');
  return `
    <div class="donut-wrap">
      <svg width="112" height="112" viewBox="0 0 112 112" role="img" aria-label="Distribusi Gender Audiens">${slices}</svg>
      <div>
        ${items.map((item, i) => `
          <div class="legend-item">
            <span class="legend-dot" style="background:${colors[i % colors.length]}"></span>
            <span>${esc(item.label)}: <strong>${item.percentage}%</strong></span>
          </div>`).join('')}
      </div>
    </div>
  `;
}

function renderBarList(items) {
  return items.map((item) => `
    <div class="bar-row">
      <span>${esc(item.label)}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, Number(item.percentage || 0))}%"></div></div>
      <strong>${item.percentage}%</strong>
    </div>`).join('');
}

function renderSearchBoxHtml() {
  return `
    <section class="search-hero" aria-label="Pencarian akun kreator">
      <h2>Analisis Akun Kreator &amp; Valuasi Instan</h2>
      <p>Pilih platform, masukkan <code>@username</code>, lalu tekan <strong>Enter</strong> untuk melihat Engagement, Quality Score, Estimasi Rate Card, Grafik Pertumbuhan, dan Audience Insights.</p>
      <form id="global-search-form" class="search-bar">
        <select name="platform" aria-label="Pilih platform">
          <option value="instagram">Instagram</option>
          <option value="tiktok">TikTok</option>
          <option value="youtube">YouTube</option>
        </select>
        <input type="text" name="username" placeholder="Masukkan @namaprofil lalu tekan Enter..." required aria-label="Username kreator" />
        <button type="submit" class="btn btn-primary">Analisis</button>
      </form>
      <div class="search-chips">
        <span>Coba cepat:</span>
        <button type="button" class="chip" data-quick-plat="instagram" data-quick-user="nina_lifestyle">@nina_lifestyle (IG)</button>
        <button type="button" class="chip" data-quick-plat="youtube" data-quick-user="tech_nusantara">@tech_nusantara (YT)</button>
        <button type="button" class="chip" data-quick-plat="tiktok" data-quick-user="masak_cepat_id">@masak_cepat_id (TikTok)</button>
      </div>
    </section>
  `;
}

function bindSearchBox(root) {
  const form = root.querySelector('#global-search-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      await runCreatorSearch(fd.get('platform'), fd.get('username'), state.periodDays);
    });
  }
  root.querySelectorAll('[data-quick-user]').forEach((chip) => {
    chip.addEventListener('click', () => runCreatorSearch(chip.dataset.quickPlat, chip.dataset.quickUser, state.periodDays));
  });
}

async function runCreatorSearch(platform, username, periodDays = 30, forceRefresh = false) {
  const root = $('#view-root');
  root.innerHTML = `<div class="card">Memproses analisis <strong>${esc(platform)} / ${esc(username)}</strong>…</div>`;
  try {
    const res = await api('/api/creators/search', {
      method: 'POST',
      body: JSON.stringify({ platform, username, period_days: periodDays, force_refresh: forceRefresh }),
    });
    state.currentResult = res;
    state.periodDays = periodDays;
    state.view = 'result';
    setActiveNav('search');
    renderCreatorResult(root, res);
    toast(res.cache_hit ? 'Data dimuat dari cache database (hemat kuota).' : 'Data baru diambil & dianalisis.');
  } catch (err) {
    root.innerHTML = `${renderSearchBoxHtml()}<div class="alert alert-error" role="alert">${esc(err.message)}</div>`;
    bindSearchBox(root);
  }
}

function setActiveNav(viewName) {
  document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.view === viewName));
}

async function renderView() {
  const root = $('#view-root');
  root.innerHTML = '<div class="muted">Memuat…</div>';
  try {
    if (state.view === 'dashboard') await viewDashboard(root);
    else if (state.view === 'search') {
      root.innerHTML = renderSearchBoxHtml();
      bindSearchBox(root);
    } else if (state.view === 'result' && state.currentResult) {
      renderCreatorResult(root, state.currentResult);
    } else if (state.view === 'history') await viewHistory(root);
    else if (state.view === 'compare') await viewCompare(root);
    else if (state.view === 'admin-providers') await viewAdminProviders(root);
    else if (state.view === 'admin-usage') await viewAdminUsage(root);
    else if (state.view === 'admin-valuation') await viewAdminValuation(root);
    else if (state.view === 'admin-system') await viewAdminSystem(root);
    else await viewDashboard(root);
  } catch (err) {
    root.innerHTML = `<div class="alert alert-error" role="alert">${esc(err.message)}</div>`;
  }
}

async function viewDashboard(root) {
  const d = await api('/api/dashboard');
  const bg = d.budget_guard;
  root.innerHTML = `
    ${renderSearchBoxHtml()}
    <div class="grid-kpi">
      <div class="card"><div class="kpi-label">Total Profil Dianalisis</div><div class="kpi-value">${fmtNum(d.total_profiles_analyzed)}</div></div>
      <div class="card"><div class="kpi-label">Total Riwayat Analisis</div><div class="kpi-value">${fmtNum(d.total_analyses)}</div></div>
      <div class="card"><div class="kpi-label">Platform Aktif</div><div class="kpi-value">${d.platforms.length}</div><div class="small muted">${d.platforms.map((p) => esc(p.display_name)).join(', ')}</div></div>
      <div class="card"><div class="kpi-label">Budget Guard</div><div class="kpi-value">${bg.usage_pct}%</div><div>${statusBadge(bg.mode)}</div></div>
    </div>
    <div class="card">
      <h3>Analisis Terbaru</h3>
      <div class="table-wrap"><table>
        <thead><tr><th>Platform</th><th>Kreator</th><th>Followers</th><th>ER</th><th>Quality Score</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>
          ${d.recent_analyses.map((a) => `
            <tr>
              <td>${esc(a.platform)}</td>
              <td><strong>@${esc(a.username)}</strong><div class="small muted">${esc(a.display_name)}</div></td>
              <td>${fmtNum(a.followers)}</td>
              <td>${fmtPct(a.engagement_rate_followers)}</td>
              <td>${a.quality_score ?? 'N/A'}</td>
              <td>${statusBadge(a.data_status)}</td>
              <td><button type="button" class="btn btn-sm" data-open-plat="${esc(a.platform)}" data-open-user="${esc(a.username)}">Buka</button></td>
            </tr>`).join('') || '<tr><td colspan="7" class="muted">Belum ada analisis. Ketik @username di search bar di atas!</td></tr>'}
        </tbody>
      </table></div>
    </div>
  `;
  bindSearchBox(root);
  root.querySelectorAll('[data-open-user]').forEach((b) => {
    b.addEventListener('click', () => runCreatorSearch(b.dataset.openPlat, b.dataset.openUser, state.periodDays));
  });
}

function renderCreatorResult(root, res) {
  const { creator, analysis, valuations, growth, audience, contents, payouts } = res;
  const ytRev = analysis.youtube_ad_revenue;
  const initial = (creator.display_name || creator.username || '?').replace(/^@/, '').slice(0, 1).toUpperCase();

  root.innerHTML = `
    <div class="card">
      <div class="profile-hero">
        <div class="profile-id">
          <div class="avatar">${esc(initial)}</div>
          <div>
            <h2 style="margin:0;">${esc(creator.display_name)} <span class="muted small">@${esc(creator.username)}</span></h2>
            <div style="display:flex;gap:0.4rem;flex-wrap:wrap;margin-top:0.25rem;">
              ${badge(creator.platform.toUpperCase(), 'info')}
              ${badge(creator.category, 'info')}
              ${statusBadge(creator.data_status)}
              ${res.cache_hit ? badge('Cache Hit', 'ok') : badge('Fresh Fetch', 'ok')}
            </div>
            <p class="small muted" style="margin:0.35rem 0 0;">${esc(creator.biography || '')}</p>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:0.45rem;align-items:center;">
          <div class="period-pills">
            ${[7, 30, 90].map((d) => `<button type="button" class="period-btn ${analysis.analysis_period === d ? 'active' : ''}" data-period="${d}">${d}h</button>`).join('')}
          </div>
          <a class="btn btn-sm" href="/api/analyses/${esc(analysis.id)}/export/pdf" target="_blank">Ekspor PDF</a>
          <a class="btn btn-sm" href="/api/analyses/${esc(analysis.id)}/export/excel" target="_blank">Ekspor Excel/CSV</a>
          <button type="button" class="btn btn-sm" id="btn-refresh-creator">Refresh Data</button>
        </div>
      </div>
    </div>

    <!-- MODUL 1: Account Overview & Quality Score -->
    <div class="grid-2">
      <div class="card">
        <h3>1. Account Overview</h3>
        <div class="grid-kpi" style="margin-bottom:0;">
          <div><div class="kpi-label">Followers / Subscribers</div><div class="kpi-value">${fmtNum(creator.followers)}</div></div>
          <div><div class="kpi-label">Following</div><div class="kpi-value">${fmtNum(creator.following)}</div></div>
          <div><div class="kpi-label">Total Posts</div><div class="kpi-value">${fmtNum(creator.total_posts)}</div></div>
          <div><div class="kpi-label">Konten Dianalisis</div><div class="kpi-value">${analysis.posts_analyzed}</div></div>
        </div>
      </div>
      <div class="card">
        <h3>Account Quality Score ${statusBadge(analysis.confidence_level)}</h3>
        <div class="score-wrap">
          ${renderScoreGaugeSvg(analysis.quality_score)}
          <div style="flex:1;min-width:190px;">
            <div style="font-weight:700;margin-bottom:0.4rem;">${esc(analysis.quality_interpretation)}</div>
            ${analysis.quality_factors.map((f) => `
              <div class="bar-row" style="grid-template-columns:135px 1fr 42px;">
                <span class="small">${esc(f.name)}</span>
                <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, f.score)}%"></div></div>
                <strong class="small">${f.score}</strong>
              </div>`).join('') || '<p class="small muted">Data belum mencukupi untuk rincian faktor.</p>'}
            <p class="small muted" style="margin:0.4rem 0 0;">Bukan bukti pasti adanya fake followers atau bot.</p>
          </div>
        </div>
      </div>
    </div>

    <!-- MODUL 2: Engagement Metrics & Growth Chart -->
    <div class="card">
      <h3>2. Engagement Metrics (${analysis.analysis_period} Hari) ${badge(`Formula ${analysis.formula_version}`, 'info')}</h3>
      <div class="grid-kpi">
        <div><div class="kpi-label">ER by Followers</div><div class="kpi-value">${fmtPct(analysis.engagement_rate_followers)}</div></div>
        <div><div class="kpi-label">ER by Views</div><div class="kpi-value">${fmtPct(analysis.engagement_rate_views)}</div></div>
        <div><div class="kpi-label">Avg Likes</div><div class="kpi-value">${fmtNum(analysis.average_likes)}</div></div>
        <div><div class="kpi-label">Avg Comments</div><div class="kpi-value">${fmtNum(analysis.average_comments)}</div></div>
        <div><div class="kpi-label">Avg Views</div><div class="kpi-value">${fmtNum(analysis.average_views)}</div></div>
        <div><div class="kpi-label">Total Engagement</div><div class="kpi-value">${fmtNum(analysis.total_engagement)}</div></div>
      </div>
      <h3 style="margin-top:0.75rem;">Growth Chart (${growth.snapshot_count} snapshot aktual)</h3>
      ${renderGrowthLineSvg(growth.points)}
    </div>

    <!-- MODUL 3: Valuation & Earnings -->
    <div class="card">
      <h3>3. Valuation &amp; Earnings ${badge('Estimated Value', 'warn')}</h3>
      <div class="table-wrap"><table>
        <thead><tr><th>Content Format</th><th>Minimum Rate</th><th>Average Rate</th><th>Maximum Rate</th><th>Label</th><th>Confidence</th></tr></thead>
        <tbody>
          ${valuations.map((v) => `
            <tr>
              <td><strong>${esc(v.content_format)}</strong></td>
              <td>${fmtRp(v.minimum_rate)}</td>
              <td><strong>${fmtRp(v.average_rate)}</strong></td>
              <td>${fmtRp(v.maximum_rate)}</td>
              <td>${badge(v.financial_label, 'warn')}</td>
              <td>${statusBadge(v.confidence_level)}</td>
            </tr>`).join('')}
        </tbody>
      </table></div>
      ${ytRev && ytRev.available ? `
        <div class="alert alert-info" style="margin-top:0.85rem;">
          <strong>YouTube Ad Revenue Estimation (Estimated Value):</strong>
          Bulanan ~<strong>${fmtRp(ytRev.estimated_monthly_revenue)}</strong> | Tahunan ~<strong>${fmtRp(ytRev.estimated_yearly_revenue)}</strong>
          (RPM ${fmtRp(ytRev.estimated_rpm)}, asumsi ${fmtNum(ytRev.estimated_monthly_views)} views/bln). ${esc(ytRev.disclaimer)}
        </div>` : ''}
      <h3 style="margin-top:1.1rem;">Creator Payout Tracking ${badge('User Provided Value', 'info')}</h3>
      <form id="form-payout" class="form-row" style="margin-bottom:0.8rem;">
        <label>Nama Kampanye<input name="campaign_name" required placeholder="Promo Ramadan" /></label>
        <label>Eligible Views<input name="eligible_views" type="number" min="0" required value="100000" /></label>
        <label>Rate / 1.000 Views (Rp)<input name="rate_per_1000" type="number" min="0" required value="50000" /></label>
        <label>&nbsp;<button type="submit" class="btn btn-primary">Catat Payout</button></label>
      </form>
      <div class="table-wrap"><table>
        <thead><tr><th>Kampanye</th><th>Eligible Views</th><th>Rate / 1K</th><th>Total Insentif</th><th>Status</th></tr></thead>
        <tbody>
          ${(payouts || []).map((py) => `
            <tr>
              <td>${esc(py.campaign_name)}</td>
              <td>${fmtNum(py.eligible_views)}</td>
              <td>${fmtRp(py.rate_per_1000)}</td>
              <td><strong>${fmtRp(py.calculated_amount)}</strong></td>
              <td>${statusBadge(py.status)}</td>
            </tr>`).join('') || '<tr><td colspan="5" class="muted">Belum ada catatan payout.</td></tr>'}
        </tbody>
      </table></div>
    </div>

    <!-- MODUL 4: Audience Insights -->
    <div class="card">
      <h3>4. Audience Insights</h3>
      ${!audience.available ? `<div class="alert alert-warn"><strong>${esc(audience.status_label)}</strong> ${esc(audience.message)}</div>` : `
        <div class="grid-2">
          <div><h4>Gender (Donut Chart)</h4>${renderDonutSvg(audience.gender)}</div>
          <div><h4>Age Range (Bar Chart)</h4>${renderBarList(audience.age)}</div>
        </div>
        <div class="grid-2" style="margin-top:0.5rem;">
          <div><h4>Country Distribution</h4>${renderBarList(audience.country)}</div>
          <div><h4>City Distribution</h4>${renderBarList(audience.city)}</div>
        </div>
        <p class="small muted">Sumber: ${esc(audience.source)} · Diperbarui: ${esc((audience.retrieved_at || '').slice(0, 10))}</p>
      `}
    </div>

    <!-- Contents Table -->
    <div class="card">
      <h3>Konten Dianalisis (${contents.length})</h3>
      <div class="table-wrap"><table>
        <thead><tr><th>Tipe</th><th>Caption</th><th>Published</th><th>Likes</th><th>Comments</th><th>Shares</th><th>Views</th></tr></thead>
        <tbody>
          ${contents.map((c) => `
            <tr>
              <td>${badge(c.content_type, 'info')}</td>
              <td>${esc(c.caption || c.external_content_id)}</td>
              <td class="small muted">${esc((c.published_at || '').slice(0, 10))}</td>
              <td>${fmtNum(c.likes)}</td>
              <td>${fmtNum(c.comments)}</td>
              <td>${fmtNum(c.shares)}</td>
              <td>${fmtNum(c.views)}</td>
            </tr>`).join('')}
        </tbody>
      </table></div>
    </div>

    <div class="card small muted">
      <strong>Metodologi &amp; Keterbatasan:</strong> Sumber <code>${esc(analysis.source_name)}</code> · Diperbarui <code>${esc(analysis.analyzed_at)}</code>.
      <ul style="margin:0.4rem 0 0;padding-left:1.2rem;">
        ${analysis.limitations.map((l) => `<li>${esc(l)}</li>`).join('')}
      </ul>
    </div>
  `;

  root.querySelectorAll('[data-period]').forEach((btn) => {
    btn.addEventListener('click', () => runCreatorSearch(creator.platform, creator.username, Number(btn.dataset.period)));
  });
  $('#btn-refresh-creator')?.addEventListener('click', () => runCreatorSearch(creator.platform, creator.username, analysis.analysis_period, true));
  $('#form-payout')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const created = await api(`/api/creators/${creator.id}/payouts`, {
      method: 'POST',
      body: JSON.stringify(Object.fromEntries(fd)),
    });
    res.payouts = [created.payout, ...(res.payouts || [])];
    renderCreatorResult(root, res);
    toast(`Payout dicatat: ${fmtRp(created.payout.calculated_amount)}`);
  });
}

async function viewHistory(root) {
  const data = await api('/api/analyses');
  root.innerHTML = `
    <div class="view-header"><h2>Riwayat Analisis</h2></div>
    <div class="card"><div class="table-wrap"><table>
      <thead><tr><th>Tanggal</th><th>Platform</th><th>Kreator</th><th>Periode</th><th>Followers</th><th>ER Followers</th><th>Quality Score</th><th>Ekspor</th></tr></thead>
      <tbody>
        ${data.analyses.map((a) => `
          <tr>
            <td class="small muted">${esc((a.analyzed_at || '').slice(0, 16).replace('T', ' '))}</td>
            <td>${esc(a.platform)}</td>
            <td>@${esc(a.username)}</td>
            <td>${a.analysis_period}h</td>
            <td>${fmtNum(a.followers)}</td>
            <td>${fmtPct(a.engagement_rate_followers)}</td>
            <td>${a.quality_score ?? 'N/A'}</td>
            <td>
              <a class="btn btn-sm" href="/api/analyses/${esc(a.id)}/export/pdf" target="_blank">PDF</a>
              <a class="btn btn-sm" href="/api/analyses/${esc(a.id)}/export/excel" target="_blank">Excel</a>
            </td>
          </tr>`).join('') || '<tr><td colspan="8" class="muted">Belum ada riwayat analisis.</td></tr>'}
      </tbody>
    </table></div></div>
  `;
}

async function viewCompare(root) {
  const { creators } = await api('/api/creators');
  root.innerHTML = `
    <div class="view-header"><h2>Perbandingan Kreator</h2></div>
    <div class="card">
      <form id="form-compare" class="form-stack">
        <div style="display:flex;gap:0.9rem;flex-wrap:wrap;">
          ${creators.map((c) => `<label style="flex-direction:row;align-items:center;gap:0.4rem;"><input type="checkbox" name="cid" value="${esc(c.id)}" checked /> @${esc(c.username)} (${esc(c.platform)})</label>`).join('')}
        </div>
        <button type="submit" class="btn btn-primary" style="align-self:flex-start;">Bandingkan Sekarang</button>
      </form>
    </div>
    <div id="cmp-out"></div>
  `;
  $('#form-compare').addEventListener('submit', async (e) => {
    e.preventDefault();
    const ids = [...e.target.querySelectorAll('input[name="cid"]:checked')].map((x) => x.value);
    const out = await api('/api/creators/compare', { method: 'POST', body: JSON.stringify({ creator_ids: ids, period_days: 30 }) });
    $('#cmp-out').innerHTML = `
      <div class="card"><div class="table-wrap"><table>
        <thead><tr><th>Kreator</th><th>Platform</th><th>Followers</th><th>ER</th><th>Avg Views</th><th>Quality Score</th><th>Estimasi Rate</th><th>Status</th></tr></thead>
        <tbody>
          ${out.items.map((x) => `
            <tr>
              <td><strong>@${esc(x.username)}</strong></td>
              <td>${esc(x.platform)}</td>
              <td>${fmtNum(x.followers)}</td>
              <td>${fmtPct(x.engagement_rate_followers)}</td>
              <td>${fmtNum(x.average_views)}</td>
              <td>${x.quality_score ?? 'N/A'}</td>
              <td>${fmtRp(x.estimated_rate_min)} – ${fmtRp(x.estimated_rate_max)}</td>
              <td>${statusBadge(x.data_status)}</td>
            </tr>`).join('')}
        </tbody>
      </table></div></div>
    `;
  });
}

async function viewAdminProviders(root) {
  const data = await api('/api/admin/provider-configurations');
  root.innerHTML = `
    <div class="view-header"><h2>Provider Configuration</h2></div>
    <div class="card"><div class="table-wrap"><table>
      <thead><tr><th>Provider</th><th>Ref Kredensial</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>
        ${data.providers.map((p) => `
          <tr>
            <td><strong>${esc(p.display_name)}</strong><div class="small muted">${esc(p.provider_name)}</div></td>
            <td><code>${esc(p.credential_reference || '-')}</code></td>
            <td>${p.is_enabled ? badge('enabled', 'ok') : badge('disabled', 'err')}</td>
            <td><button type="button" class="btn btn-sm" data-toggle-prov="${esc(p.id)}" data-next="${!p.is_enabled}">${p.is_enabled ? 'Nonaktifkan' : 'Aktifkan'}</button></td>
          </tr>`).join('')}
      </tbody>
    </table></div></div>
  `;
  root.querySelectorAll('[data-toggle-prov]').forEach((b) => {
    b.addEventListener('click', async () => {
      await api(`/api/admin/provider-configurations/${b.dataset.toggleProv}`, { method: 'PATCH', body: JSON.stringify({ is_enabled: b.dataset.next === 'true' }) });
      toast('Status provider diperbarui.');
      renderView();
    });
  });
}

async function viewAdminUsage(root) {
  const data = await api('/api/admin/provider-usage');
  const bg = data.budget_guard;
  const fillCls = bg.usage_pct >= 90 ? 'danger' : bg.usage_pct >= 50 ? 'warn' : '';
  root.innerHTML = `
    <div class="view-header"><h2>Provider Usage &amp; Internal Budget Guard</h2></div>
    <div class="card">
      <h3>Bulan ${esc(bg.month)}: ${bg.used_units} / ${bg.limit_units} unit (${bg.usage_pct}%) ${statusBadge(bg.mode)}</h3>
      <div class="budget-meter"><div class="budget-fill ${fillCls}" style="width:${bg.usage_pct}%"></div></div>
      <p class="small muted">${esc(bg.description)}</p>
    </div>
    <div class="card"><h3>Log Penggunaan Terbaru</h3><div class="table-wrap"><table>
      <thead><tr><th>Waktu</th><th>Provider</th><th>Request</th><th>Actual</th><th>Status</th></tr></thead>
      <tbody>
        ${data.logs.map((l) => `<tr><td class="small muted">${esc(l.created_at.slice(0, 19).replace('T', ' '))}</td><td>${esc(l.provider_name)}</td><td>${esc(l.request_type)}</td><td>${l.actual_usage}</td><td>${statusBadge(l.status)}</td></tr>`).join('')}
      </tbody>
    </table></div></div>
  `;
}

async function viewAdminValuation(root) {
  const { settings } = await api('/api/admin/valuation-settings');
  root.innerHTML = `
    <div class="view-header"><h2>Parameter Valuasi &amp; Budget Guard</h2></div>
    <div class="card">
      <form id="form-val-settings" class="form-row">
        <label>Base CPM Instagram (Rp)<input name="ig" type="number" value="${settings.base_cpm_idr.instagram}" /></label>
        <label>Base CPM TikTok (Rp)<input name="tt" type="number" value="${settings.base_cpm_idr.tiktok}" /></label>
        <label>Base CPM YouTube (Rp)<input name="yt" type="number" value="${settings.base_cpm_idr.youtube}" /></label>
        <label>Limit Budget Guard / Bulan<input name="limit" type="number" value="${settings.budget_guard.monthly_limit_units}" /></label>
        <label>&nbsp;<button type="submit" class="btn btn-primary">Simpan Konfigurasi</button></label>
      </form>
    </div>
  `;
  $('#form-val-settings').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await api('/api/admin/valuation-settings', {
      method: 'PUT',
      body: JSON.stringify({
        base_cpm_idr: { instagram: Number(fd.get('ig')), tiktok: Number(fd.get('tt')), youtube: Number(fd.get('yt')) },
        budget_guard: { ...settings.budget_guard, monthly_limit_units: Number(fd.get('limit')) },
      }),
    });
    toast('Parameter valuasi diperbarui.');
  });
}

async function viewAdminSystem(root) {
  const users = await api('/api/admin/users');
  const jobs = await api('/api/admin/jobs');
  root.innerHTML = `
    <div class="view-header"><h2>User Management &amp; System Logs</h2></div>
    <div class="card"><h3>Pengguna (${users.users.length})</h3><div class="table-wrap"><table>
      <thead><tr><th>Nama</th><th>Email</th><th>Role</th><th>Dibuat</th></tr></thead>
      <tbody>${users.users.map((u) => `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${badge(u.role, u.role === 'admin' ? 'info' : 'ok')}</td><td class="small muted">${esc(u.created_at.slice(0, 10))}</td></tr>`).join('')}</tbody>
    </table></div></div>
    <div class="card"><h3>System Logs (${jobs.logs.length})</h3><div class="table-wrap"><table>
      <thead><tr><th>Waktu</th><th>Level</th><th>Context</th><th>Pesan</th></tr></thead>
      <tbody>${jobs.logs.map((l) => `<tr><td class="small muted">${esc(l.created_at.slice(0, 19).replace('T', ' '))}</td><td>${badge(l.level, l.level === 'error' ? 'err' : 'info')}</td><td>${esc(l.context)}</td><td>${esc(l.message)}</td></tr>`).join('')}</tbody>
    </table></div></div>
  `;
}

async function bootstrap() {
  try {
    const me = await api('/api/auth/me');
    state.user = me.user;
    state.platforms = me.platforms || [];
    $('#auth-view').classList.add('hidden');
    $('#app-view').classList.remove('hidden');
    $('#user-badge').innerHTML = `<strong>${esc(state.user.name)}</strong> (${esc(state.user.role)})<div class="muted">${esc(state.user.email)}</div>`;
    $('#admin-nav-section').classList.toggle('hidden', state.user.role !== 'admin');
    renderView();
  } catch {
    $('#auth-view').classList.remove('hidden');
    $('#app-view').classList.add('hidden');
  }
}

document.querySelectorAll('[data-auth-tab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-auth-tab]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const isLogin = btn.dataset.authTab === 'login';
    $('#login-form').classList.toggle('hidden', !isLogin);
    $('#register-form').classList.toggle('hidden', isLogin);
  });
});

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/auth/login', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(e.target))) });
    await bootstrap();
  } catch (err) {
    $('#auth-error').textContent = err.message;
    $('#auth-error').classList.remove('hidden');
  }
});

$('#register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/auth/register', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(e.target))) });
    await bootstrap();
  } catch (err) {
    $('#auth-error').textContent = err.message;
    $('#auth-error').classList.remove('hidden');
  }
});

$('#btn-logout').addEventListener('click', async () => {
  await api('/api/auth/logout', { method: 'POST' });
  state.user = null;
  $('#app-view').classList.add('hidden');
  $('#auth-view').classList.remove('hidden');
});

document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    setActiveNav(btn.dataset.view);
    state.view = btn.dataset.view;
    renderView();
  });
});

bootstrap();
