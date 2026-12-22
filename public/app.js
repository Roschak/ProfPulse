/* ProfPulse Accessible SPA Client */
const state = {
  user: null,
  workspaces: [],
  workspaceId: null,
  dataset: 'demo',
  view: 'dashboard',
  profiles: [],
};

const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtNum = (v) => (v === null || v === undefined || !Number.isFinite(Number(v)) ? 'N/A' : Number(v).toLocaleString('id-ID'));
const fmtPct = (ratio) => (ratio === null || ratio === undefined || !Number.isFinite(Number(ratio)) ? 'N/A' : `${(Number(ratio) * 100).toFixed(2)}%`);
const statusBadge = (st) => {
  if (!st || st === 'value' || st === 'fresh' || st === 'compatible' || st === 'validated' || st === 'high') {
    return `<span class="badge badge-ok">${esc(st || 'value')}</span>`;
  }
  if (st === 'partial' || st === 'needs_attention' || st === 'warning' || st === 'medium' || st === 'review_recommended') {
    return `<span class="badge badge-warn">${esc(st)}</span>`;
  }
  return `<span class="badge badge-err">${esc(st)}</span>`;
};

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
    const errBody = ct.includes('json') ? await res.json().catch(() => ({})) : {};
    throw new Error(errBody?.error?.message || `HTTP ${res.status}`);
  }
  return ct.includes('json') ? res.json() : res.text();
}

function wsPath(sub) {
  return `/api/workspaces/${encodeURIComponent(state.workspaceId)}${sub}`;
}

function renderBanner() {
  const b = $('#dataset-banner');
  if (state.dataset === 'demo') {
    b.textContent = 'DATASET DEMO AKTIF — Data sintetis ini terisolasi dan tidak pernah dicampur dengan data nyata.';
    b.classList.remove('hidden');
  } else {
    b.classList.add('hidden');
  }
}

async function bootstrap() {
  try {
    const me = await api('/api/auth/me');
    state.user = me.user;
    state.workspaces = me.workspaces || [];
    if (state.workspaces.length === 0) {
      const created = await api('/api/workspaces', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Workspace Utama',
          purpose: 'agency',
          timezone: 'Asia/Jakarta',
          currency: 'IDR',
          selected_platforms: ['instagram', 'youtube', 'tiktok'],
          consent_accepted: true,
        }),
      });
      state.workspaces = [created.workspace];
      state.workspaceId = created.workspace.id;
      await api(wsPath('/demo/load'), { method: 'POST' });
    } else if (!state.workspaceId) {
      state.workspaceId = state.workspaces[0].id;
    }
    showApp();
  } catch {
    $('#auth-view').classList.remove('hidden');
    $('#app-view').classList.add('hidden');
  }
}

function showApp() {
  $('#auth-view').classList.add('hidden');
  $('#app-view').classList.remove('hidden');
  $('#user-badge').textContent = `${state.user.display_name} (${state.user.email})`;
  const sel = $('#workspace-select');
  sel.innerHTML = state.workspaces.map((w) => `<option value="${esc(w.id)}" ${w.id === state.workspaceId ? 'selected' : ''}>${esc(w.name)} (${esc(w.role)})</option>`).join('');
  $('#dataset-select').value = state.dataset;
  renderBanner();
  renderView();
}

async function loadProfiles() {
  const data = await api(wsPath(`/profiles?dataset=${state.dataset}`));
  state.profiles = data.profiles || [];
  return state.profiles;
}

async function renderView() {
  const root = $('#view-root');
  if (!state.workspaceId) return;
  root.innerHTML = '<div class="muted">Memuat data…</div>';
  try {
    if (state.view === 'dashboard') await viewDashboard(root);
    else if (state.view === 'profiles') await viewProfiles(root);
    else if (state.view === 'er') await viewEr(root);
    else if (state.view === 'posts') await viewPosts(root);
    else if (state.view === 'compare') await viewCompare(root);
    else if (state.view === 'imports') await viewImports(root);
    else if (state.view === 'campaigns') await viewCampaigns(root);
    else if (state.view === 'reports') await viewReports(root);
    else if (state.view === 'integrations') await viewIntegrations(root);
    else if (state.view === 'alerts') await viewAlerts(root);
    else if (state.view === 'intelligence') await viewIntelligence(root);
    else if (state.view === 'discovery') await viewDiscovery(root);
    else if (state.view === 'diagnostics') await viewDiagnostics(root);
  } catch (err) {
    root.innerHTML = `<div class="alert alert-error" role="alert">${esc(err.message)}</div>`;
  }
}

async function viewDashboard(root) {
  const d = await api(wsPath(`/dashboard?dataset=${state.dataset}`));
  root.innerHTML = `
    <div class="view-header">
      <h2>Performance Dashboard</h2>
      <div>
        <button type="button" class="btn btn-sm" id="btn-load-demo">Muat Dataset Demo</button>
      </div>
    </div>
    ${d.profile_count === 0
      ? '<div class="empty-state">Belum ada profil pada dataset ini. Tambah profil, impor CSV, atau muat Dataset Demo.</div>'
      : `
      <div class="grid-kpi">
        <div class="card"><div class="kpi-label">Profil Aktif</div><div class="kpi-value">${fmtNum(d.profile_count)}</div></div>
        <div class="card"><div class="kpi-label">Total Followers</div><div class="kpi-value">${fmtNum(d.kpis.total_followers.sum)}</div><div class="small muted">${d.kpis.total_followers.available_count}/${d.kpis.total_followers.expected_count} tersedia</div></div>
        <div class="card"><div class="kpi-label">Rata-rata ER Followers</div><div class="kpi-value">${fmtPct(d.kpis.average_er_followers.average)}</div><div>${statusBadge(d.kpis.average_er_followers.status)}</div></div>
        <div class="card"><div class="kpi-label">Post Dianalisis</div><div class="kpi-value">${fmtNum(d.kpis.total_posts)}</div><div class="small muted">Views: ${fmtNum(d.kpis.total_views.sum)}</div></div>
      </div>
      <div class="card">
        <h3>Ringkasan Profil</h3>
        <div class="table-wrap"><table>
          <thead><tr><th>Platform</th><th>Handle</th><th>Followers</th><th>Avg ER</th><th>Median ER</th><th>Coverage</th><th>Status ER</th></tr></thead>
          <tbody>
            ${d.profiles.map((p) => `
              <tr>
                <td>${esc(p.platform)}</td>
                <td>@${esc(p.handle)}</td>
                <td>${fmtNum(p.followers.value)} ${statusBadge(p.followers.freshness.status)}</td>
                <td>${fmtPct(p.er_followers.value)}</td>
                <td>${fmtPct(p.er_followers.median)}</td>
                <td>${Math.round(p.data_coverage * 100)}%</td>
                <td>${statusBadge(p.er_followers.status)}</td>
              </tr>`).join('')}
          </tbody>
        </table></div>
      </div>
      <div class="card">
        <h3>Post Performa Tertinggi</h3>
        <div class="table-wrap"><table>
          <thead><tr><th>Post ID</th><th>Platform</th><th>Tipe</th><th>Interaksi</th><th>Views</th><th>ER</th><th>Outlier</th></tr></thead>
          <tbody>
            ${d.top_posts.map((p) => `
              <tr>
                <td>${esc(p.platform_post_id)}</td>
                <td>${esc(p.platform)}</td>
                <td>${esc(p.content_type)}</td>
                <td>${fmtNum(p.interactions)}</td>
                <td>${fmtNum(p.views)}</td>
                <td>${fmtPct(p.engagement_rate)}</td>
                <td>${p.is_outlier ? '<span class="badge badge-warn">Outlier</span>' : '-'}</td>
              </tr>`).join('')}
          </tbody>
        </table></div>
      </div>
    `}
  `;
  $('#btn-load-demo')?.addEventListener('click', async () => {
    const r = await api(wsPath('/demo/load'), { method: 'POST' });
    toast(r.already_loaded ? 'Dataset demo sudah dimuat.' : `Berhasil memuat ${r.profiles_count} profil demo.`);
    state.dataset = 'demo';
    $('#dataset-select').value = 'demo';
    renderBanner();
    renderView();
  });
}

async function viewProfiles(root) {
  const profiles = await loadProfiles();
  root.innerHTML = `
    <div class="view-header"><h2>Profile Registry &amp; Overview</h2></div>
    <div class="card">
      <h3>Tambah Profil Manual</h3>
      <form id="form-add-profile" class="form-row">
        <label>Platform<select name="platform"><option>instagram</option><option>youtube</option><option>tiktok</option><option>facebook</option><option>linkedin</option><option>threads</option><option>pinterest</option><option>bluesky</option><option>x</option></select></label>
        <label>Handle<input name="handle" required placeholder="nama_akun" /></label>
        <label>Nama Tampilan<input name="display_name" placeholder="Nama Profil" /></label>
        <label>Niche<input name="niche" placeholder="lifestyle" /></label>
        <label>&nbsp;<button type="submit" class="btn btn-primary">Simpan Profil</button></label>
      </form>
    </div>
    <div class="card">
      <h3>Daftar Profil (${profiles.length})</h3>
      <div class="table-wrap"><table>
        <thead><tr><th>Platform</th><th>Handle</th><th>Nama</th><th>Niche</th><th>Sumber</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>
          ${profiles.map((p) => `
            <tr>
              <td>${esc(p.platform)}</td>
              <td>@${esc(p.handle)}</td>
              <td>${esc(p.display_name)}</td>
              <td>${esc(p.niche || '-')}</td>
              <td><span class="badge ${p.dataset === 'demo' ? 'badge-demo' : 'badge-ok'}">${esc(p.source_type)}</span></td>
              <td>${esc(p.status)}</td>
              <td><button type="button" class="btn btn-sm" data-overview="${esc(p.id)}">Lihat Overview</button></td>
            </tr>`).join('') || '<tr><td colspan="7" class="muted">Belum ada profil.</td></tr>'}
        </tbody>
      </table></div>
    </div>
    <div id="overview-panel"></div>
  `;
  $('#form-add-profile').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await api(wsPath('/profiles'), {
      method: 'POST',
      body: JSON.stringify({
        platform: fd.get('platform'),
        handle: fd.get('handle'),
        display_name: fd.get('display_name'),
        niche: fd.get('niche'),
        source_type: state.dataset === 'demo' ? 'demo' : 'user_import',
        dataset: state.dataset,
      }),
    });
    toast('Profil berhasil ditambahkan.');
    renderView();
  });
  root.querySelectorAll('[data-overview]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ov = await api(wsPath(`/profiles/${btn.dataset.overview}/overview?dataset=${state.dataset}`));
      const gr = await api(wsPath(`/profiles/${btn.dataset.overview}/growth?dataset=${state.dataset}`));
      $('#overview-panel').innerHTML = `
        <div class="card">
          <h3>Overview: @${esc(ov.profile.handle)} (${esc(ov.profile.platform)})</h3>
          <p class="small muted">${esc(ov.profile.view_definition || '')}</p>
          <div class="grid-kpi">
            <div><div class="kpi-label">Followers</div><div class="kpi-value">${fmtNum(ov.followers.value)}</div><div class="small muted">${esc(ov.followers.source_type || 'missing')}</div></div>
            <div><div class="kpi-label">Avg ER Followers</div><div class="kpi-value">${fmtPct(ov.engagement_rates.average_er_followers.value)}</div><div>${statusBadge(ov.engagement_rates.average_er_followers.status)}</div></div>
            <div><div class="kpi-label">ER by Reach</div><div class="kpi-value">${fmtPct(ov.engagement_rates.er_reach.value)}</div><div class="small muted">${esc(ov.engagement_rates.er_reach.reason || 'authorized')}</div></div>
            <div><div class="kpi-label">Growth Snapshot</div><div class="kpi-value">${fmtPct(gr.overall.growth_ratio)}</div><div class="small muted">${gr.snapshot_count} snapshot aktual</div></div>
          </div>
        </div>
      `;
    });
  });
}

async function viewEr(root) {
  const profiles = await loadProfiles();
  root.innerHTML = `
    <div class="view-header"><h2>Engagement Rate Calculator</h2></div>
    <div class="card">
      <form id="form-er" class="form-row">
        <label>Profil<select name="profile_id">${profiles.map((p) => `<option value="${esc(p.id)}">@${esc(p.handle)} (${esc(p.platform)})</option>`).join('')}</select></label>
        <label>Formula<select name="formula_key">
          <option value="er_followers_snapshot">ER by Followers (snapshot)</option>
          <option value="average_er_followers">Average ER by Followers</option>
          <option value="er_reach">ER by Reach (authorized only)</option>
          <option value="er_views">ER by Views</option>
          <option value="video_engagement">Video Engagement</option>
        </select></label>
        <label>&nbsp;<button type="submit" class="btn btn-primary">Hitung ER</button></label>
      </form>
    </div>
    <div id="er-result"></div>
  `;
  $('#form-er').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const res = await api(wsPath('/er/calculate'), {
      method: 'POST',
      body: JSON.stringify({ profile_id: fd.get('profile_id'), formula_key: fd.get('formula_key'), dataset: state.dataset }),
    });
    $('#er-result').innerHTML = `
      <div class="card">
        <h3>Hasil: ${esc(res.formula_key)} (v${esc(res.formula_version)})</h3>
        <p class="small muted">${esc(res.expression_text)}</p>
        <div class="grid-kpi">
          <div><div class="kpi-label">Rata-rata ER</div><div class="kpi-value">${fmtPct(res.result_value)}</div><div>${statusBadge(res.result_status)}</div></div>
          <div><div class="kpi-label">Median ER</div><div class="kpi-value">${fmtPct(res.median_value)}</div></div>
          <div><div class="kpi-label">Post Dihitung / Dikecualikan</div><div class="kpi-value">${res.coverage.included_posts} / ${res.coverage.excluded_posts}</div></div>
        </div>
        ${res.unavailable_reason ? `<div class="alert alert-warn">Alasan N/A: ${esc(res.unavailable_reason)}</div>` : ''}
      </div>
    `;
  });
}

async function viewPosts(root) {
  const data = await api(wsPath(`/posts?dataset=${state.dataset}&sort_by=interactions`));
  root.innerHTML = `
    <div class="view-header"><h2>Post &amp; Content Analyzer</h2></div>
    <p class="small muted">${esc(data.note)}</p>
    <div class="card"><div class="table-wrap"><table>
      <thead><tr><th>Post</th><th>Platform</th><th>Tipe</th><th>Likes</th><th>Comments</th><th>Shares</th><th>Saves</th><th>Views</th><th>ER</th><th>Status</th></tr></thead>
      <tbody>
        ${data.posts.map((p) => `
          <tr>
            <td>${esc(p.platform_post_id)}<div class="small muted">${esc(p.caption || '')}</div></td>
            <td>${esc(p.platform)}</td>
            <td>${esc(p.content_type)}</td>
            <td>${fmtNum(p.likes)}</td>
            <td>${fmtNum(p.comments)}</td>
            <td>${fmtNum(p.shares)}</td>
            <td>${fmtNum(p.saves)}</td>
            <td>${fmtNum(p.views)}</td>
            <td>${fmtPct(p.engagement_rate)}</td>
            <td>${statusBadge(p.er_status)} ${p.is_outlier ? '<span class="badge badge-warn">Outlier</span>' : ''}</td>
          </tr>`).join('') || '<tr><td colspan="10" class="muted">Belum ada post.</td></tr>'}
      </tbody>
    </table></div></div>
  `;
}

async function viewCompare(root) {
  const profiles = await loadProfiles();
  root.innerHTML = `
    <div class="view-header"><h2>Perbandingan &amp; Benchmarking</h2></div>
    <div class="card">
      <form id="form-compare" class="form-stack">
        <div class="small muted">Pilih minimal 2 profil:</div>
        <div style="display:flex;flex-wrap:wrap;gap:0.75rem;">
          ${profiles.map((p) => `<label style="flex-direction:row;align-items:center;gap:0.35rem;"><input type="checkbox" name="pid" value="${esc(p.id)}" checked /> @${esc(p.handle)} (${esc(p.platform)})</label>`).join('')}
        </div>
        <button type="submit" class="btn btn-primary" style="align-self:flex-start;">Bandingkan</button>
      </form>
    </div>
    <div id="compare-result"></div>
  `;
  $('#form-compare').addEventListener('submit', async (e) => {
    e.preventDefault();
    const ids = [...e.target.querySelectorAll('input[name="pid"]:checked')].map((i) => i.value);
    const res = await api(wsPath('/compare'), {
      method: 'POST',
      body: JSON.stringify({ profile_ids: ids, dataset: state.dataset }),
    });
    $('#compare-result').innerHTML = `
      <div class="card">
        <h3>Kompatibilitas: ${statusBadge(res.compatibility_status)}</h3>
        ${res.compatibility_checks.map((c) => c.reasons.map((r) => `<div class="alert alert-warn" style="margin-bottom:0.4rem;">[${esc(r.severity)}] ${esc(r.message)}</div>`).join('')).join('')}
        <div class="table-wrap"><table>
          <thead><tr><th>Rank</th><th>Handle</th><th>Platform</th><th>Followers</th><th>Avg ER</th><th>Median ER</th><th>Coverage</th></tr></thead>
          <tbody>
            ${(res.ranking || res.profiles).map((r, i) => `
              <tr><td>${res.ranking ? i + 1 : '-'}</td><td>@${esc(r.handle)}</td><td>${esc(r.platform)}</td><td>${fmtNum(r.followers)}</td><td>${fmtPct(r.er_average)}</td><td>${fmtPct(r.er_median)}</td><td>${Math.round(r.data_coverage * 100)}%</td></tr>`).join('')}
          </tbody>
        </table></div>
      </div>
    `;
  });
}

async function viewImports(root) {
  const tpl = await api('/api/import-templates');
  root.innerHTML = `
    <div class="view-header"><h2>Impor CSV (Data Nyata)</h2></div>
    <div class="card">
      <form id="form-import" class="form-stack">
        <label>Tipe Impor<select name="import_type"><option value="posts">Posts</option><option value="profiles">Profiles</option><option value="profile_snapshots">Profile Snapshots</option></select></label>
        <label>Konten CSV<textarea name="csv_text">${esc(tpl.posts)}</textarea></label>
        <div><button type="submit" class="btn btn-primary">Preview Impor</button></div>
      </form>
    </div>
    <div id="import-preview"></div>
  `;
  $('#form-import').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const prev = await api(wsPath('/imports/preview'), {
      method: 'POST',
      body: JSON.stringify({ import_type: fd.get('import_type'), csv_text: fd.get('csv_text'), file_name: 'upload.csv' }),
    });
    $('#import-preview').innerHTML = `
      <div class="card">
        <h3>Preview Job: ${esc(prev.id)}</h3>
        <p>Total: ${prev.row_counts.total} | Valid: ${prev.row_counts.valid} | Invalid: ${prev.row_counts.invalid}</p>
        ${prev.errors.length ? `<div class="alert alert-error">${prev.errors.map((x) => `Baris ${x.row}: ${esc(x.message)}`).join('<br>')}</div>` : ''}
        <button type="button" class="btn btn-primary" id="btn-commit-import">Commit ${prev.row_counts.valid} Baris Valid</button>
      </div>
    `;
    $('#btn-commit-import').addEventListener('click', async () => {
      const done = await api(wsPath(`/imports/${prev.id}/commit`), { method: 'POST' });
      toast(`Commit selesai: ${done.rows_committed} baris disimpan.`);
    });
  });
}

async function viewCampaigns(root) {
  const data = await api(wsPath(`/campaigns?dataset=${state.dataset}`));
  root.innerHTML = `
    <div class="view-header"><h2>Campaign Workspace</h2></div>
    <div class="card">
      <form id="form-camp" class="form-row">
        <label>Nama Kampanye<input name="name" required placeholder="Kampanye Q1" /></label>
        <label>Budget<input name="budget_amount" type="number" min="0" placeholder="50000000" /></label>
        <label>Mata Uang<input name="currency" value="IDR" maxlength="3" /></label>
        <label>&nbsp;<button type="submit" class="btn btn-primary">Buat Kampanye</button></label>
      </form>
    </div>
    <div class="card"><div class="table-wrap"><table>
      <thead><tr><th>Nama</th><th>Status</th><th>Budget</th><th>Kandidat</th></tr></thead>
      <tbody>
        ${data.campaigns.map((c) => `<tr><td>${esc(c.name)}</td><td>${esc(c.status)}</td><td>${esc(c.currency)} ${fmtNum(c.budget_amount)}</td><td>${c.profile_count}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">Belum ada kampanye.</td></tr>'}
      </tbody>
    </table></div></div>
  `;
  $('#form-camp').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await api(wsPath('/campaigns'), {
      method: 'POST',
      body: JSON.stringify({ name: fd.get('name'), budget_amount: fd.get('budget_amount'), currency: fd.get('currency'), dataset: state.dataset }),
    });
    toast('Kampanye dibuat.');
    renderView();
  });
}

async function viewReports(root) {
  const data = await api(wsPath(`/reports?dataset=${state.dataset}`));
  root.innerHTML = `
    <div class="view-header"><h2>Laporan &amp; Ekspor</h2><button type="button" class="btn btn-primary" id="btn-gen-report">Buat Laporan Dashboard</button></div>
    <div class="card"><div class="table-wrap"><table>
      <thead><tr><th>Judul</th><th>Tipe</th><th>Data Cutoff</th><th>Ekspor</th></tr></thead>
      <tbody>
        ${data.reports.map((r) => `
          <tr>
            <td>${esc(r.title)}</td><td>${esc(r.type)}</td><td class="small muted">${esc(r.data_cutoff)}</td>
            <td>
              <a class="btn btn-sm" href="${wsPath(`/reports/${r.id}/csv`)}" target="_blank">CSV</a>
              <a class="btn btn-sm" href="${wsPath(`/reports/${r.id}/pdf`)}" target="_blank">PDF</a>
            </td>
          </tr>`).join('') || '<tr><td colspan="4" class="muted">Belum ada laporan.</td></tr>'}
      </tbody>
    </table></div></div>
  `;
  $('#btn-gen-report').addEventListener('click', async () => {
    await api(wsPath('/reports'), {
      method: 'POST',
      body: JSON.stringify({ type: 'dashboard', title: `Laporan Dashboard (${state.dataset})`, dataset: state.dataset }),
    });
    toast('Laporan dibuat.');
    renderView();
  });
}

async function viewIntegrations(root) {
  const packs = await api(wsPath('/packs'));
  const conns = await api(wsPath('/connections'));
  root.innerHTML = `
    <div class="view-header"><h2>Platform Integration Packs &amp; OAuth</h2></div>
    <div class="card"><h3>Matriks Ketersediaan Platform (F-21)</h3>
      <div class="table-wrap"><table>
        <thead><tr><th>Platform</th><th>Mode Adapter</th><th>Status OAuth</th><th>Catatan Kepatuhan</th></tr></thead>
        <tbody>
          ${packs.packs.map((p) => `<tr><td>${esc(p.display_name)}</td><td>${statusBadge(p.adapter_mode)}</td><td>${esc(p.oauth_status)}</td><td class="small muted">${esc(p.compliance_notes)}</td></tr>`).join('')}
        </tbody>
      </table></div>
    </div>
    <div class="card"><h3>Koneksi Aktif (${conns.connections.length})</h3>
      <p class="small muted">Token OAuth disimpan terenkripsi AES-256-GCM di server dan tidak pernah dikirim ke browser.</p>
    </div>
  `;
}

async function viewAlerts(root) {
  const rules = await api(wsPath('/alerts/rules'));
  const events = await api(wsPath('/alerts/events'));
  root.innerHTML = `
    <div class="view-header"><h2>Alerts</h2><button type="button" class="btn btn-primary" id="btn-eval-alerts">Evaluasi Aturan</button></div>
    <div class="card">
      <form id="form-alert" class="form-row">
        <label>Nama Aturan<input name="name" required placeholder="ER Tinggi > 3%" /></label>
        <label>Metrik<select name="metric_key"><option value="engagement_rate">engagement_rate (%)</option><option value="followers_total">followers_total</option></select></label>
        <label>Operator<select name="operator"><option value="gt">&gt;</option><option value="lt">&lt;</option><option value="drop_pct_gt">drop_pct_gt</option></select></label>
        <label>Ambang<input name="threshold" type="number" step="0.1" value="3" /></label>
        <label>&nbsp;<button type="submit" class="btn btn-primary">Tambah</button></label>
      </form>
    </div>
    <div class="card"><h3>Kejadian Alert (${events.events.length})</h3>
      ${events.events.map((e) => `<div class="alert alert-warn" style="margin-bottom:0.5rem;">${esc(e.message)}</div>`).join('') || '<p class="muted">Belum ada alert terpicu.</p>'}
    </div>
  `;
  $('#form-alert').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await api(wsPath('/alerts/rules'), { method: 'POST', body: JSON.stringify(Object.fromEntries(fd)) });
    toast('Aturan alert dibuat.');
    renderView();
  });
  $('#btn-eval-alerts').addEventListener('click', async () => {
    const r = await api(wsPath('/alerts/evaluate'), { method: 'POST', body: JSON.stringify({ dataset: state.dataset }) });
    toast(`Evaluasi selesai: ${r.triggered_count} alert baru.`);
    renderView();
  });
}

async function viewIntelligence(root) {
  const profiles = await loadProfiles();
  root.innerHTML = `
    <div class="view-header"><h2>ProfPulse Score, Audiens &amp; AI Insights</h2></div>
    <div class="card">
      <form id="form-intel" class="form-row">
        <label>Pilih Profil<select name="profile_id">${profiles.map((p) => `<option value="${esc(p.id)}">@${esc(p.handle)} (${esc(p.platform)})</option>`).join('')}</select></label>
        <label>&nbsp;<button type="submit" class="btn btn-primary">Analisis</button></label>
      </form>
    </div>
    <div id="intel-result"></div>
  `;
  $('#form-intel').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pid = new FormData(e.target).get('profile_id');
    const score = await api(wsPath(`/profiles/${pid}/score?dataset=${state.dataset}`));
    const aud = await api(wsPath(`/profiles/${pid}/audience?dataset=${state.dataset}`));
    $('#intel-result').innerHTML = `
      <div class="card">
        <h3>${esc(score.label)}</h3>
        <div class="grid-kpi">
          <div><div class="kpi-label">Skor Total (0–100)</div><div class="kpi-value">${score.total_score ?? 'N/A'}</div></div>
          <div><div class="kpi-label">Keyakinan</div><div class="kpi-value">${statusBadge(score.confidence)}</div></div>
          <div><div class="kpi-label">Status Kelayakan</div><div class="kpi-value">${esc(score.eligibility_status)}</div></div>
        </div>
        ${score.reasons.length ? `<div class="alert alert-warn">Kekurangan: ${esc(score.reasons.join(', '))}</div>` : ''}
      </div>
      <div class="card">
        <h3>Audience Insights &amp; Quality Signals</h3>
        <p class="small muted">${esc(aud.quality_signals.disclaimer)}</p>
        <p>Demografi tersedia: <strong>${aud.demographics_available ? 'Ya (agregat terotorisasi)' : `Tidak (${aud.demographics_unavailable_reason})`}</strong></p>
        ${aud.quality_signals.flags.map((f) => `<div class="alert alert-warn">${esc(f.message)}</div>`).join('')}
      </div>
    `;
  });
}

async function viewDiscovery(root) {
  const data = await api(wsPath(`/discovery?dataset=${state.dataset}`));
  root.innerHTML = `
    <div class="view-header"><h2>Creator / KOL Discovery</h2></div>
    <p class="small muted">${esc(data.source_policy)}</p>
    <div class="card"><div class="table-wrap"><table>
      <thead><tr><th>Handle</th><th>Platform</th><th>Niche</th><th>Tier</th><th>Followers</th><th>Avg ER</th></tr></thead>
      <tbody>
        ${data.candidates.map((c) => `<tr><td>@${esc(c.handle)}</td><td>${esc(c.platform)}</td><td>${esc(c.niche || '-')}</td><td>${esc(c.tier || '-')}</td><td>${fmtNum(c.followers)}</td><td>${fmtPct(c.average_er_followers)}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">Tidak ada kandidat.</td></tr>'}
      </tbody>
    </table></div></div>
  `;
}

async function viewDiagnostics(root) {
  const diag = await api(wsPath(`/diagnostics?dataset=${state.dataset}`));
  root.innerHTML = `
    <div class="view-header"><h2>Diagnostik Kualitas Data (F-06)</h2></div>
    <div class="card"><h3>Konflik Sumber Terbuka: ${diag.open_conflicts.length}</h3></div>
    <div class="card"><h3>Metrik Tidak Tersedia / Unsupported</h3>
      <div class="table-wrap"><table>
        <thead><tr><th>Metrik</th><th>Status</th><th>Alasan</th><th>Jumlah</th></tr></thead>
        <tbody>
          ${diag.unavailable_metrics.map((u) => `<tr><td>${esc(u.metric_key)}</td><td>${statusBadge(u.value_status)}</td><td>${esc(u.unavailable_reason)}</td><td>${u.count}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">Tidak ada metrik kosong.</td></tr>'}
        </tbody>
      </table></div>
    </div>
  `;
}

// Wire events
document.querySelectorAll('[data-auth-tab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-auth-tab]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const isLogin = btn.dataset.authTab === 'login';
    $('#login-form').classList.toggle('hidden', !isLogin);
    $('#register-form').classList.toggle('hidden', isLogin);
    $('#auth-error').classList.add('hidden');
  });
});

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const fd = new FormData(e.target);
    await api('/api/auth/login', { method: 'POST', body: JSON.stringify(Object.fromEntries(fd)) });
    await bootstrap();
  } catch (err) {
    $('#auth-error').textContent = err.message;
    $('#auth-error').classList.remove('hidden');
  }
});

$('#register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const fd = new FormData(e.target);
    await api('/api/auth/register', { method: 'POST', body: JSON.stringify(Object.fromEntries(fd)) });
    await bootstrap();
  } catch (err) {
    $('#auth-error').textContent = err.message;
    $('#auth-error').classList.remove('hidden');
  }
});

$('#btn-logout').addEventListener('click', async () => {
  await api('/api/auth/logout', { method: 'POST' });
  state.user = null;
  state.workspaceId = null;
  $('#app-view').classList.add('hidden');
  $('#auth-view').classList.remove('hidden');
});

$('#workspace-select').addEventListener('change', (e) => {
  state.workspaceId = e.target.value;
  renderView();
});

$('#dataset-select').addEventListener('change', (e) => {
  state.dataset = e.target.value;
  renderBanner();
  renderView();
});

$('#btn-new-workspace').addEventListener('click', async () => {
  const name = prompt('Nama workspace baru:');
  if (!name) return;
  const r = await api('/api/workspaces', {
    method: 'POST',
    body: JSON.stringify({ name, purpose: 'agency', timezone: 'Asia/Jakarta', currency: 'IDR', consent_accepted: true }),
  });
  state.workspaces.push(r.workspace);
  state.workspaceId = r.workspace.id;
  showApp();
});

document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.view = btn.dataset.view;
    renderView();
  });
});

bootstrap();
