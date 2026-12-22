PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

-- PRD v2.0 §11.1 Users (Admin / User — One-Time Purchase, no subscriptions)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('admin','user')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT
);

-- PRD v2.0 §11.2 Platforms
CREATE TABLE IF NOT EXISTS platforms (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1
);

-- PRD v2.0 §11.3 Creator Profiles
CREATE TABLE IF NOT EXISTS creator_profiles (
  id TEXT PRIMARY KEY,
  platform_id TEXT NOT NULL REFERENCES platforms(id),
  username TEXT NOT NULL,
  display_name TEXT NOT NULL,
  profile_image TEXT,
  biography TEXT,
  category TEXT NOT NULL DEFAULT 'other',
  followers INTEGER,
  following INTEGER,
  total_posts INTEGER,
  profile_url TEXT,
  source_name TEXT NOT NULL DEFAULT 'manual',
  data_status TEXT NOT NULL DEFAULT 'available' CHECK(data_status IN ('available','estimated','user_provided','unavailable','stale')),
  last_fetched_at TEXT,
  updated_at TEXT NOT NULL,
  UNIQUE(platform_id, username)
);

-- PRD v2.0 §11.4 Creator Contents
CREATE TABLE IF NOT EXISTS creator_contents (
  id TEXT PRIMARY KEY,
  creator_id TEXT NOT NULL REFERENCES creator_profiles(id) ON DELETE CASCADE,
  external_content_id TEXT NOT NULL,
  content_url TEXT,
  content_type TEXT NOT NULL DEFAULT 'post',
  caption TEXT,
  published_at TEXT,
  likes INTEGER,
  comments INTEGER,
  shares INTEGER,
  views INTEGER,
  source_name TEXT NOT NULL DEFAULT 'manual',
  retrieved_at TEXT NOT NULL,
  UNIQUE(creator_id, external_content_id)
);

-- PRD v2.0 §11.5 Creator Snapshots (append-only historical growth)
CREATE TABLE IF NOT EXISTS creator_snapshots (
  id TEXT PRIMARY KEY,
  creator_id TEXT NOT NULL REFERENCES creator_profiles(id) ON DELETE CASCADE,
  followers INTEGER,
  following INTEGER,
  total_posts INTEGER,
  source_name TEXT NOT NULL DEFAULT 'manual',
  recorded_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_snapshots_creator_time
  ON creator_snapshots(creator_id, recorded_at);

-- PRD v2.0 §11.6 Creator Analyses
CREATE TABLE IF NOT EXISTS creator_analyses (
  id TEXT PRIMARY KEY,
  creator_id TEXT NOT NULL REFERENCES creator_profiles(id) ON DELETE CASCADE,
  requested_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  analysis_period INTEGER NOT NULL CHECK(analysis_period IN (7, 30, 90)),
  posts_analyzed INTEGER NOT NULL DEFAULT 0,
  quality_score REAL,
  quality_interpretation TEXT,
  quality_factors_json TEXT NOT NULL DEFAULT '[]',
  confidence_level TEXT NOT NULL CHECK(confidence_level IN ('high','medium','low','insufficient_data')),
  average_likes REAL,
  average_comments REAL,
  average_shares REAL,
  average_views REAL,
  total_engagement INTEGER,
  engagement_rate_followers REAL,
  engagement_rate_views REAL,
  data_status TEXT NOT NULL,
  source_name TEXT NOT NULL,
  formula_version TEXT NOT NULL DEFAULT 'v2.0',
  limitations_json TEXT NOT NULL DEFAULT '[]',
  analyzed_at TEXT NOT NULL
);

-- PRD v2.0 §11.7 Creator Valuations
CREATE TABLE IF NOT EXISTS creator_valuations (
  id TEXT PRIMARY KEY,
  analysis_id TEXT NOT NULL REFERENCES creator_analyses(id) ON DELETE CASCADE,
  content_format TEXT NOT NULL,
  minimum_rate REAL NOT NULL,
  average_rate REAL NOT NULL,
  maximum_rate REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'IDR',
  methodology_version TEXT NOT NULL DEFAULT 'val_v2.0',
  assumptions_json TEXT NOT NULL DEFAULT '{}',
  confidence_level TEXT NOT NULL,
  financial_label TEXT NOT NULL DEFAULT 'Estimated Value'
);

-- PRD v2.0 §11.8 Audience Insights
CREATE TABLE IF NOT EXISTS audience_insights (
  id TEXT PRIMARY KEY,
  creator_id TEXT NOT NULL REFERENCES creator_profiles(id) ON DELETE CASCADE,
  source TEXT NOT NULL,
  demographic_type TEXT NOT NULL CHECK(demographic_type IN ('gender','age','country','city')),
  demographic_value TEXT NOT NULL,
  percentage REAL NOT NULL,
  retrieved_at TEXT NOT NULL
);

-- PRD v2.0 §11.9 Payout Records
CREATE TABLE IF NOT EXISTS payout_records (
  id TEXT PRIMARY KEY,
  creator_id TEXT NOT NULL REFERENCES creator_profiles(id) ON DELETE CASCADE,
  campaign_name TEXT NOT NULL,
  eligible_views INTEGER NOT NULL CHECK(eligible_views >= 0),
  rate_per_1000 REAL NOT NULL CHECK(rate_per_1000 >= 0),
  calculated_amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'IDR',
  status TEXT NOT NULL DEFAULT 'calculated' CHECK(status IN ('pending','calculated','approved','paid','rejected')),
  financial_label TEXT NOT NULL DEFAULT 'User Provided Value',
  notes TEXT,
  created_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL
);

-- PRD v2.0 §11.10 Provider Usage Logs
CREATE TABLE IF NOT EXISTS provider_usage_logs (
  id TEXT PRIMARY KEY,
  provider_name TEXT NOT NULL,
  actor_name TEXT,
  request_type TEXT NOT NULL,
  estimated_usage REAL NOT NULL DEFAULT 0,
  actual_usage REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK(status IN ('success','failed','cached','blocked_budget')),
  error_message TEXT,
  created_at TEXT NOT NULL
);

-- PRD v2.0 §11.11 Provider Configurations
CREATE TABLE IF NOT EXISTS provider_configurations (
  id TEXT PRIMARY KEY,
  provider_name TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  is_enabled INTEGER NOT NULL DEFAULT 1,
  configuration_json TEXT NOT NULL DEFAULT '{}',
  credential_reference TEXT,
  updated_at TEXT NOT NULL
);

-- Configurable Backend Valuation & Budget Guard Settings
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- System & Error Logs (FR-022)
CREATE TABLE IF NOT EXISTS system_logs (
  id TEXT PRIMARY KEY,
  level TEXT NOT NULL CHECK(level IN ('info','warn','error')),
  context TEXT NOT NULL,
  message TEXT NOT NULL,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);
