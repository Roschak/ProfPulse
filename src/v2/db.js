import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword, newId } from '../core/crypto.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

export const DEFAULT_VALUATION_SETTINGS = Object.freeze({
  currency: 'IDR',
  methodology_version: 'val_v2.0',
  base_cpm_idr: {
    instagram: 45000,
    tiktok: 35000,
    youtube: 60000,
  },
  niche_multipliers: {
    finance: 1.5,
    technology: 1.35,
    beauty: 1.25,
    fashion: 1.2,
    fitness: 1.15,
    food: 1.1,
    travel: 1.15,
    education: 1.2,
    lifestyle: 1.0,
    gaming: 0.95,
    entertainment: 0.9,
    other: 1.0,
  },
  format_multipliers: {
    instagram_feed_post: 0.85,
    instagram_reels: 1.2,
    tiktok_video: 1.1,
    youtube_shorts: 0.9,
    youtube_dedicated_video: 2.2,
  },
  youtube_rpm_idr_by_niche: {
    finance: 28000,
    technology: 22000,
    education: 18000,
    beauty: 15000,
    lifestyle: 12000,
    food: 11000,
    gaming: 9000,
    entertainment: 8000,
    other: 10000,
  },
  rate_band_min_factor: 0.8,
  rate_band_max_factor: 1.25,
  freshness_hours: {
    profile_metadata: 168, // 7 days
    followers_count: 48,   // 24-72h
    content_list: 36,      // 24-48h
    post_metrics: 60,      // 48-72h
  },
  budget_guard: {
    monthly_limit_units: 1000,
    enabled: true,
  },
});

export function openV2Database(dbPath = process.env.DATABASE_PATH || ':memory:') {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(path.resolve(dbPath)), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  seedV2Defaults(db);
  return db;
}

function seedV2Defaults(db) {
  const now = new Date().toISOString();

  const platforms = [
    ['plt_ig', 'instagram', 'Instagram', 1],
    ['plt_tt', 'tiktok', 'TikTok', 1],
    ['plt_yt', 'youtube', 'YouTube', 1],
  ];
  const insPlat = db.prepare('INSERT OR IGNORE INTO platforms (id, name, display_name, is_active) VALUES (?, ?, ?, ?)');
  for (const p of platforms) insPlat.run(...p);

  const providers = [
    ['prv_yt', 'youtube_api', 'YouTube Data API', 1, JSON.stringify({ mode: 'mock_fallback', note: 'Set YOUTUBE_API_KEY di env untuk data live.' }), 'env:YOUTUBE_API_KEY'],
    ['prv_ig', 'instagram_graph', 'Instagram Graph API', 1, JSON.stringify({ mode: 'mock_fallback', note: 'Memerlukan Business Discovery token di env.' }), 'env:INSTAGRAM_ACCESS_TOKEN'],
    ['prv_tt', 'tiktok_api', 'TikTok API', 1, JSON.stringify({ mode: 'mock_fallback', note: 'Bergantung pada persetujuan TikTok Developer.' }), 'env:TIKTOK_ACCESS_TOKEN'],
    ['prv_apify', 'apify', 'Apify Actors', 0, JSON.stringify({ mode: 'disabled_by_default', actor: 'apify/instagram-profile-scraper', max_posts: 12 }), 'env:APIFY_API_TOKEN'],
    ['prv_manual', 'manual_import', 'Manual / Sample Import', 1, JSON.stringify({ mode: 'active' }), null],
  ];
  const insProv = db.prepare(`
    INSERT OR IGNORE INTO provider_configurations
      (id, provider_name, display_name, is_enabled, configuration_json, credential_reference, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const pr of providers) insProv.run(...pr, now);

  db.prepare('INSERT OR IGNORE INTO app_settings (key, value_json, updated_at) VALUES (?, ?, ?)')
    .run('valuation_settings', JSON.stringify(DEFAULT_VALUATION_SETTINGS), now);

  // Default admin user for immediate first-run experience (change password in production!)
  const existingAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@profpulse.local');
  if (!existingAdmin) {
    db.prepare('INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(newId('usr'), 'Administrator', 'admin@profpulse.local', hashPassword('admin12345'), 'admin', now);
  }
}

export function getValuationSettings(db) {
  const row = db.prepare('SELECT value_json FROM app_settings WHERE key = ?').get('valuation_settings');
  if (!row) return structuredClone(DEFAULT_VALUATION_SETTINGS);
  return { ...DEFAULT_VALUATION_SETTINGS, ...JSON.parse(row.value_json) };
}

export function logSystemEvent(db, level, context, message, metadata = {}) {
  db.prepare('INSERT INTO system_logs (id, level, context, message, metadata_json, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(newId('log'), level, context, message, JSON.stringify(metadata), new Date().toISOString());
}
