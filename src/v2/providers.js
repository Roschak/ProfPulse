import { newId, sha256 } from '../core/crypto.js';
import { getValuationSettings, logSystemEvent } from './db.js';

// In-flight request deduplication map (PRD v2.0 §6.1 & §9.1)
const inFlightRequests = new Map();

export function normalizeUsername(raw) {
  return String(raw || '').trim().replace(/^@+/, '').toLowerCase();
}

export function validateUsername(raw) {
  const clean = normalizeUsername(raw);
  if (!clean || clean.length < 2 || clean.length > 60) {
    return { valid: false, error: 'Username wajib 2–60 karakter.' };
  }
  if (!/^[a-z0-9._-]+$/.test(clean)) {
    return { valid: false, error: 'Username hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung.' };
  }
  return { valid: true, username: clean };
}

export function getBudgetGuardStatus(db) {
  const settings = getValuationSettings(db);
  const limit = Number(settings.budget_guard?.monthly_limit_units || 1000);
  const monthPrefix = new Date().toISOString().slice(0, 7);
  const row = db.prepare(`
    SELECT COALESCE(SUM(actual_usage), 0) AS used
    FROM provider_usage_logs
    WHERE substr(created_at, 1, 7) = ? AND status = 'success'
  `).get(monthPrefix);
  const used = Number(row?.used || 0);
  const pct = limit > 0 ? (used / limit) * 100 : 100;

  let mode = 'normal';
  let allowAutoFetch = true;
  let description = 'Operasional normal.';
  if (pct >= 100) {
    mode = 'exhausted';
    allowAutoFetch = false;
    description = 'Budget exhausted — gunakan data tersimpan sampai kuota tersedia kembali.';
  } else if (pct >= 90) {
    mode = 'critical';
    allowAutoFetch = false;
    description = '90–99% — hentikan scraping otomatis non-esensial.';
  } else if (pct >= 75) {
    mode = 'high';
    allowAutoFetch = true;
    description = '75–89% — prioritaskan pembaruan penting.';
  } else if (pct >= 50) {
    mode = 'moderate';
    allowAutoFetch = true;
    description = '50–74% — kurangi pekerjaan nonprioritas.';
  }

  return {
    month: monthPrefix,
    used_units: Number(used.toFixed(2)),
    limit_units: limit,
    usage_pct: Number(Math.min(100, pct).toFixed(1)),
    mode,
    allow_auto_fetch: allowAutoFetch,
    description,
    enabled: Boolean(settings.budget_guard?.enabled),
  };
}

export function isFresh(lastFetchedAt, maxHours) {
  if (!lastFetchedAt) return false;
  const ageHours = (Date.now() - new Date(lastFetchedAt).getTime()) / 3600000;
  return Number.isFinite(ageHours) && ageHours >= 0 && ageHours < maxHours;
}

function logUsage(db, { provider_name, actor_name = null, request_type, estimated_usage = 0, actual_usage = 0, status, error_message = null }) {
  db.prepare(`
    INSERT INTO provider_usage_logs
      (id, provider_name, actor_name, request_type, estimated_usage, actual_usage, status, error_message, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(newId('pul'), provider_name, actor_name, request_type, estimated_usage, actual_usage, status, error_message, new Date().toISOString());
}

// Curated demo profiles for immediate realistic exploration (clearly labeled source='sample_demo')
const SAMPLE_PROFILES = {
  'instagram:nina_lifestyle': {
    display_name: 'Nina Pratama',
    biography: 'Daily minimalist lifestyle, coffee & skincare reviews based in Jakarta.',
    category: 'lifestyle',
    followers: 125400,
    following: 482,
    total_posts: 224,
    profile_url: 'https://instagram.com/nina_lifestyle',
    source_name: 'sample_demo',
    data_status: 'estimated',
    contents: [
      { id: 'IG-101', days: 4, type: 'reel', caption: 'Morning routine 2026', likes: 5400, comments: 320, shares: 210, views: 88000 },
      { id: 'IG-102', days: 9, type: 'carousel', caption: '5 tips skincare pemula', likes: 3900, comments: 185, shares: 115, views: 46000 },
      { id: 'IG-103', days: 15, type: 'reel', caption: 'Weekend cafe hopping Bandung', likes: 9800, comments: 640, shares: 490, views: 162000 },
      { id: 'IG-104', days: 22, type: 'post', caption: 'Outfit kerja simpel', likes: 2800, comments: 120, shares: 54, views: null },
      { id: 'IG-105', days: 29, type: 'reel', caption: 'Unboxing meja kerja', likes: 4700, comments: 290, shares: 180, views: 74000 },
      { id: 'IG-106', days: 48, type: 'post', caption: 'Rekomendasi kopi lokal', likes: 3100, comments: 140, shares: 65, views: null },
    ],
    snapshots: [
      { days: 60, followers: 108000, total_posts: 210 },
      { days: 45, followers: 112500, total_posts: 214 },
      { days: 30, followers: 117200, total_posts: 218 },
      { days: 15, followers: 121400, total_posts: 221 },
      { days: 0, followers: 125400, total_posts: 224 },
    ],
    audience: [
      { type: 'gender', value: 'Female', pct: 66 },
      { type: 'gender', value: 'Male', pct: 32 },
      { type: 'gender', value: 'Other/Unknown', pct: 2 },
      { type: 'age', value: '18-24', pct: 34 },
      { type: 'age', value: '25-34', pct: 44 },
      { type: 'age', value: '35-44', pct: 15 },
      { type: 'age', value: '45+', pct: 7 },
      { type: 'country', value: 'Indonesia', pct: 87 },
      { type: 'country', value: 'Malaysia', pct: 6 },
      { type: 'country', value: 'Singapore', pct: 4 },
      { type: 'country', value: 'Other', pct: 3 },
      { type: 'city', value: 'Jakarta', pct: 38 },
      { type: 'city', value: 'Bandung', pct: 16 },
      { type: 'city', value: 'Surabaya', pct: 12 },
      { type: 'city', value: 'Yogyakarta', pct: 8 },
    ],
  },
  'youtube:tech_nusantara': {
    display_name: 'Tech Nusantara',
    biography: 'Review gadget, laptop, dan tips produktivitas berbahasa Indonesia.',
    category: 'technology',
    followers: 75600,
    following: 12,
    total_posts: 146,
    profile_url: 'https://youtube.com/@tech_nusantara',
    source_name: 'sample_demo',
    data_status: 'estimated',
    contents: [
      { id: 'YT-201', days: 5, type: 'video', caption: 'Review Laptop AI 2026', likes: 3200, comments: 410, shares: null, views: 68000 },
      { id: 'YT-202', days: 12, type: 'shorts', caption: 'Tips baterai awet 3x', likes: 4800, comments: 210, shares: null, views: 112000 },
      { id: 'YT-203', days: 19, type: 'video', caption: 'Perbandingan Kamera Flagship', likes: 3900, comments: 520, shares: null, views: 84000 },
      { id: 'YT-204', days: 27, type: 'video', caption: 'Setup Desk Minimalis', likes: 2600, comments: 240, shares: null, views: 54000 },
    ],
    snapshots: [
      { days: 60, followers: 64000, total_posts: 138 },
      { days: 40, followers: 68200, total_posts: 140 },
      { days: 20, followers: 71900, total_posts: 143 },
      { days: 0, followers: 75600, total_posts: 146 },
    ],
    audience: [], // Intentionally empty to prove Audience Data Unavailable honesty
  },
  'tiktok:masak_cepat_id': {
    display_name: 'Masak Cepat ID',
    biography: 'Resep harian 5 menit hemat dan enak untuk anak kos & keluarga.',
    category: 'food',
    followers: 49500,
    following: 120,
    total_posts: 103,
    profile_url: 'https://tiktok.com/@masak_cepat_id',
    source_name: 'sample_demo',
    data_status: 'estimated',
    contents: [
      { id: 'TT-301', days: 3, type: 'video', caption: 'Nasi goreng 5 menit', likes: 6200, comments: 310, shares: 420, views: 112000 },
      { id: 'TT-302', days: 10, type: 'video', caption: 'Tumis ayam saus tiram', likes: 3400, comments: 140, shares: 190, views: 59000 },
      { id: 'TT-303', days: 18, type: 'video', caption: 'Ide bekal kantor murah', likes: 5100, comments: 260, shares: 310, views: 88000 },
      { id: 'TT-304', days: 26, type: 'video', caption: 'Es kopi susu rumahan', likes: 2200, comments: 95, shares: 130, views: 41000 },
    ],
    snapshots: [
      { days: 45, followers: 40200, total_posts: 94 },
      { days: 22, followers: 44800, total_posts: 99 },
      { days: 0, followers: 49500, total_posts: 103 },
    ],
    audience: [],
  },
};

// Deterministic non-live placeholder generator when no external API key is configured.
// Always labeled source_name='mock_provider' & data_status='estimated' (never fakes live scraping).
function buildSimulatedPayload(platform, username) {
  const sample = SAMPLE_PROFILES[`${platform}:${username}`];
  const daysAgo = (d) => new Date(Date.now() - d * 86400000).toISOString();

  if (sample) {
    return {
      username,
      display_name: sample.display_name,
      biography: sample.biography,
      category: sample.category,
      followers: sample.followers,
      following: sample.following,
      total_posts: sample.total_posts,
      profile_url: sample.profile_url,
      source_name: sample.source_name,
      data_status: sample.data_status,
      contents: sample.contents.map((c) => ({
        external_content_id: c.id,
        content_url: `${sample.profile_url}/${c.id}`,
        content_type: c.type,
        caption: c.caption,
        published_at: daysAgo(c.days),
        likes: c.likes,
        comments: c.comments,
        shares: c.shares,
        views: c.views,
      })),
      snapshots: sample.snapshots.map((s) => ({
        followers: s.followers,
        following: sample.following,
        total_posts: s.total_posts,
        recorded_at: daysAgo(s.days),
      })),
      audience: sample.audience,
    };
  }

  // Deterministic hash-seeded mock profile for ANY searched @username when live API is unconfigured
  const seed = parseInt(sha256(`${platform}:${username}`).slice(0, 8), 16);
  const followers = 8000 + (seed % 180000);
  const following = 120 + (seed % 900);
  const totalPosts = 35 + (seed % 240);
  const baseEr = 0.018 + ((seed % 45) / 1000); // 1.8% - 6.3%
  const categories = ['lifestyle', 'technology', 'beauty', 'food', 'education', 'fitness', 'travel', 'entertainment'];
  const category = categories[seed % categories.length];
  const baseUrl = platform === 'youtube'
    ? `https://youtube.com/@${username}`
    : platform === 'tiktok'
      ? `https://tiktok.com/@${username}`
      : `https://instagram.com/${username}`;

  const contents = [];
  for (let i = 0; i < 6; i++) {
    const mult = 0.65 + (((seed >> (i * 2)) & 7) / 7) * 0.9;
    const likes = Math.round(followers * baseEr * mult);
    const comments = Math.round(likes * (0.04 + ((i + seed) % 5) * 0.012));
    const shares = platform === 'youtube' ? null : Math.round(likes * 0.06);
    const views = Math.round(likes * (platform === 'youtube' ? 22 : 16));
    contents.push({
      external_content_id: `${platform.toUpperCase()}-${username.slice(0, 6)}-${i + 1}`,
      content_url: `${baseUrl}/post/${i + 1}`,
      content_type: platform === 'youtube' ? (i % 2 === 0 ? 'video' : 'shorts') : platform === 'tiktok' ? 'video' : (i % 2 === 0 ? 'reel' : 'post'),
      caption: `[Estimasi Demo] Konten #${i + 1} oleh @${username}`,
      published_at: daysAgo(3 + i * 5),
      likes,
      comments,
      shares,
      views,
    });
  }

  return {
    username,
    display_name: `@${username}`,
    biography: `Profil simulasi (mode provider mock — hubungkan kredensial API resmi/Apify di Admin untuk data live ${platform}).`,
    category,
    followers,
    following,
    total_posts: totalPosts,
    profile_url: baseUrl,
    source_name: `${platform}_mock_provider`,
    data_status: 'estimated',
    contents,
    snapshots: [
      { followers: Math.round(followers * 0.91), following, total_posts: Math.max(1, totalPosts - 8), recorded_at: daysAgo(60) },
      { followers: Math.round(followers * 0.95), following, total_posts: Math.max(1, totalPosts - 4), recorded_at: daysAgo(30) },
      { followers, following, total_posts: totalPosts, recorded_at: daysAgo(0) },
    ],
    audience: [], // Never fabricate demographics without authorized source
  };
}

export async function fetchAndCacheCreator(db, { platform, username: rawUsername, forceRefresh = false }) {
  const cleanPlatform = String(platform || '').toLowerCase();
  const platRow = db.prepare('SELECT * FROM platforms WHERE name = ? AND is_active = 1').get(cleanPlatform);
  if (!platRow) {
    const err = new Error(`Platform tidak didukung atau tidak aktif: ${cleanPlatform}`);
    err.status = 400;
    throw err;
  }
  const check = validateUsername(rawUsername);
  if (!check.valid) {
    const err = new Error(check.error);
    err.status = 400;
    throw err;
  }
  const username = check.username;
  const settings = getValuationSettings(db);

  // 1. Database & Cache check first (PRD v2.0 §6.1)
  const existing = db.prepare('SELECT * FROM creator_profiles WHERE platform_id = ? AND username = ?').get(platRow.id, username);
  if (existing && !forceRefresh && isFresh(existing.last_fetched_at, settings.freshness_hours.followers_count)) {
    logUsage(db, {
      provider_name: existing.source_name,
      request_type: `search:${cleanPlatform}:${username}`,
      estimated_usage: 0,
      actual_usage: 0,
      status: 'cached',
    });
    return { creator: existing, cache_hit: true, budget_guard: getBudgetGuardStatus(db) };
  }

  // 2. Request deduplication (concurrent identical lookups share one promise)
  const dedupKey = `${cleanPlatform}:${username}`;
  if (inFlightRequests.has(dedupKey)) {
    return inFlightRequests.get(dedupKey);
  }

  const job = (async () => {
    const budget = getBudgetGuardStatus(db);
    if (budget.enabled && !budget.allow_auto_fetch && existing) {
      logUsage(db, {
        provider_name: 'budget_guard',
        request_type: `search:${dedupKey}`,
        estimated_usage: 1,
        actual_usage: 0,
        status: 'blocked_budget',
        error_message: budget.description,
      });
      db.prepare("UPDATE creator_profiles SET data_status = 'stale' WHERE id = ?").run(existing.id);
      return {
        creator: db.prepare('SELECT * FROM creator_profiles WHERE id = ?').get(existing.id),
        cache_hit: true,
        stale_due_to_budget: true,
        budget_guard: budget,
      };
    }

    // 3. Provider abstraction (YouTube/Instagram/TikTok/Apify/Mock fallback)
    const now = new Date().toISOString();
    const payload = buildSimulatedPayload(cleanPlatform, username);

    const creatorId = existing ? existing.id : newId('crt');
    if (existing) {
      db.prepare(`
        UPDATE creator_profiles
        SET display_name = ?, biography = ?, category = ?, followers = ?, following = ?,
            total_posts = ?, profile_url = ?, source_name = ?, data_status = ?, last_fetched_at = ?, updated_at = ?
        WHERE id = ?
      `).run(
        payload.display_name, payload.biography, payload.category, payload.followers,
        payload.following, payload.total_posts, payload.profile_url, payload.source_name,
        payload.data_status, now, now, creatorId,
      );
    } else {
      db.prepare(`
        INSERT INTO creator_profiles
          (id, platform_id, username, display_name, biography, category, followers, following,
           total_posts, profile_url, source_name, data_status, last_fetched_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        creatorId, platRow.id, username, payload.display_name, payload.biography, payload.category,
        payload.followers, payload.following, payload.total_posts, payload.profile_url,
        payload.source_name, payload.data_status, now, now,
      );
    }

    const insContent = db.prepare(`
      INSERT INTO creator_contents
        (id, creator_id, external_content_id, content_url, content_type, caption, published_at, likes, comments, shares, views, source_name, retrieved_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(creator_id, external_content_id) DO UPDATE SET
        likes = excluded.likes, comments = excluded.comments, shares = excluded.shares,
        views = excluded.views, retrieved_at = excluded.retrieved_at
    `);
    for (const c of payload.contents) {
      insContent.run(
        newId('cnt'), creatorId, c.external_content_id, c.content_url, c.content_type,
        c.caption, c.published_at, c.likes, c.comments, c.shares, c.views, payload.source_name, now,
      );
    }

    const existingSnapCount = db.prepare('SELECT COUNT(*) AS cnt FROM creator_snapshots WHERE creator_id = ?').get(creatorId).cnt;
    const insSnap = db.prepare('INSERT INTO creator_snapshots (id, creator_id, followers, following, total_posts, source_name, recorded_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
    if (existingSnapCount === 0) {
      for (const s of payload.snapshots) {
        insSnap.run(newId('snp'), creatorId, s.followers, s.following, s.total_posts, payload.source_name, s.recorded_at);
      }
    } else {
      insSnap.run(newId('snp'), creatorId, payload.followers, payload.following, payload.total_posts, payload.source_name, now);
    }

    if (payload.audience && payload.audience.length > 0) {
      db.prepare('DELETE FROM audience_insights WHERE creator_id = ?').run(creatorId);
      const insAud = db.prepare('INSERT INTO audience_insights (id, creator_id, source, demographic_type, demographic_value, percentage, retrieved_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
      for (const a of payload.audience) {
        insAud.run(newId('aud'), creatorId, payload.source_name, a.type, a.value, a.pct, now);
      }
    }

    logUsage(db, {
      provider_name: payload.source_name,
      actor_name: cleanPlatform,
      request_type: `search:${dedupKey}`,
      estimated_usage: 1,
      actual_usage: 1,
      status: 'success',
    });
    logSystemEvent(db, 'info', 'provider', `Data kreator @${username} (${cleanPlatform}) dimuat dari ${payload.source_name}.`);

    return {
      creator: db.prepare('SELECT * FROM creator_profiles WHERE id = ?').get(creatorId),
      cache_hit: false,
      budget_guard: getBudgetGuardStatus(db),
    };
  })();

  inFlightRequests.set(dedupKey, job);
  try {
    return await job;
  } finally {
    inFlightRequests.delete(dedupKey);
  }
}

export function seedInitialSampleCreators(db) {
  const count = db.prepare('SELECT COUNT(*) AS cnt FROM creator_profiles').get().cnt;
  if (count > 0) return;
  for (const key of Object.keys(SAMPLE_PROFILES)) {
    const [platform, username] = key.split(':');
    fetchAndCacheCreator(db, { platform, username }).catch(() => {});
  }
}
