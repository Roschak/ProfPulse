PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

-- Users & Sessions (F-01)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email_normalized TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  active_workspace_id TEXT,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT
);

CREATE TABLE IF NOT EXISTS workspaces (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK(purpose IN ('personal','agency','brand_research','campaign_tracking')),
  timezone TEXT NOT NULL,
  currency TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','deleted')),
  onboarding_state TEXT NOT NULL DEFAULT '{}',
  selected_platforms_json TEXT NOT NULL DEFAULT '[]',
  consent_version TEXT,
  consented_at TEXT,
  ai_enabled INTEGER NOT NULL DEFAULT 0,
  ai_consented_at TEXT,
  retention_policy_json TEXT NOT NULL DEFAULT '{"analytics":"until_deleted","audit_months":12,"import_days":30}',
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS workspace_members (
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK(role IN ('owner','admin','analyst','viewer')),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('invited','active','removed')),
  invited_by TEXT REFERENCES users(id),
  joined_at TEXT NOT NULL,
  PRIMARY KEY (workspace_id, user_id)
);

CREATE TABLE IF NOT EXISTS invitations (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  email_normalized TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin','analyst','viewer')),
  token_hash TEXT NOT NULL UNIQUE,
  invited_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  accepted_at TEXT,
  revoked_at TEXT
);

-- Append-only Audit Log (F-01)
CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY,
  workspace_id TEXT,
  actor_id TEXT,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  metadata_redacted TEXT NOT NULL DEFAULT '{}',
  occurred_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS data_export_jobs (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  requested_by TEXT NOT NULL REFERENCES users(id),
  status TEXT NOT NULL CHECK(status IN ('ready','expired','failed')),
  token_hash TEXT NOT NULL UNIQUE,
  manifest_json TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

-- Profile Registry (F-02)
CREATE TABLE IF NOT EXISTS social_profiles (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  platform_profile_id TEXT,
  handle TEXT NOT NULL,
  display_name TEXT NOT NULL,
  profile_url TEXT,
  profile_type TEXT NOT NULL DEFAULT 'creator' CHECK(profile_type IN ('creator','business','page','channel','other')),
  niche TEXT,
  country TEXT,
  tier TEXT,
  tags_json TEXT NOT NULL DEFAULT '[]',
  notes TEXT,
  data_owner TEXT,
  source_type TEXT NOT NULL DEFAULT 'user_import' CHECK(source_type IN ('official_api','third_party_api','public_data','user_import','demo')),
  dataset TEXT NOT NULL DEFAULT 'real' CHECK(dataset IN ('real','demo')),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','archived','under_review')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_unique_handle
  ON social_profiles(workspace_id, platform, handle, dataset);

-- Canonical Metric Store & Provenance (F-06)
CREATE TABLE IF NOT EXISTS metric_definitions (
  metric_key TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  unit TEXT NOT NULL CHECK(unit IN ('count','seconds','percent','currency','ratio')),
  description TEXT NOT NULL,
  aggregation TEXT NOT NULL,
  is_derived INTEGER NOT NULL DEFAULT 0,
  platform_notes TEXT,
  introduced_version TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS freshness_policies (
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  context TEXT NOT NULL DEFAULT 'default',
  fresh_hours INTEGER NOT NULL DEFAULT 24,
  stale_days INTEGER NOT NULL DEFAULT 7,
  PRIMARY KEY (workspace_id, context)
);

CREATE TABLE IF NOT EXISTS profile_metric_snapshots (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  profile_id TEXT NOT NULL REFERENCES social_profiles(id) ON DELETE CASCADE,
  metric_key TEXT NOT NULL REFERENCES metric_definitions(metric_key),
  metric_value REAL,
  value_status TEXT NOT NULL CHECK(value_status IN ('value','missing','unsupported','not_applicable')),
  unavailable_reason TEXT,
  metric_unit TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK(source_type IN ('official_api','third_party_api','public_data','user_import','demo')),
  source_provider TEXT NOT NULL,
  access_scope TEXT NOT NULL CHECK(access_scope IN ('owner_authorized','page_authorized','public','imported')),
  platform_metric_name TEXT,
  collected_at TEXT NOT NULL,
  captured_at TEXT NOT NULL,
  period_start TEXT,
  period_end TEXT,
  api_version TEXT,
  quality_status TEXT NOT NULL CHECK(quality_status IN ('verified_source','imported_unverified','estimated','partial','stale')),
  is_estimated INTEGER NOT NULL DEFAULT 0,
  import_job_id TEXT,
  supersedes_id TEXT REFERENCES profile_metric_snapshots(id),
  idempotency_key TEXT UNIQUE,
  notes TEXT,
  dataset TEXT NOT NULL DEFAULT 'real' CHECK(dataset IN ('real','demo'))
);
CREATE INDEX IF NOT EXISTS idx_prof_snap_lookup
  ON profile_metric_snapshots(workspace_id, profile_id, metric_key, dataset, collected_at);

CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  profile_id TEXT NOT NULL REFERENCES social_profiles(id) ON DELETE CASCADE,
  platform_post_id TEXT NOT NULL,
  url TEXT,
  published_at TEXT,
  content_type TEXT NOT NULL DEFAULT 'other' CHECK(content_type IN ('image','carousel','reel_short','video','text','live','other')),
  caption TEXT,
  source_type TEXT NOT NULL CHECK(source_type IN ('official_api','third_party_api','public_data','user_import','demo')),
  access_scope TEXT NOT NULL CHECK(access_scope IN ('owner_authorized','page_authorized','public','imported')),
  dataset TEXT NOT NULL DEFAULT 'real' CHECK(dataset IN ('real','demo')),
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_posts_unique_platform
  ON posts(workspace_id, profile_id, platform_post_id, dataset);

CREATE TABLE IF NOT EXISTS post_metric_snapshots (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  profile_id TEXT NOT NULL REFERENCES social_profiles(id) ON DELETE CASCADE,
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  metric_key TEXT NOT NULL REFERENCES metric_definitions(metric_key),
  metric_value REAL,
  value_status TEXT NOT NULL CHECK(value_status IN ('value','missing','unsupported','not_applicable')),
  unavailable_reason TEXT,
  metric_unit TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK(source_type IN ('official_api','third_party_api','public_data','user_import','demo')),
  source_provider TEXT NOT NULL,
  access_scope TEXT NOT NULL CHECK(access_scope IN ('owner_authorized','page_authorized','public','imported')),
  platform_metric_name TEXT,
  collected_at TEXT NOT NULL,
  captured_at TEXT NOT NULL,
  period_start TEXT,
  period_end TEXT,
  api_version TEXT,
  quality_status TEXT NOT NULL CHECK(quality_status IN ('verified_source','imported_unverified','estimated','partial','stale')),
  is_estimated INTEGER NOT NULL DEFAULT 0,
  import_job_id TEXT,
  supersedes_id TEXT REFERENCES post_metric_snapshots(id),
  idempotency_key TEXT UNIQUE,
  notes TEXT,
  dataset TEXT NOT NULL DEFAULT 'real' CHECK(dataset IN ('real','demo'))
);
CREATE INDEX IF NOT EXISTS idx_post_snap_lookup
  ON post_metric_snapshots(workspace_id, post_id, metric_key, dataset, collected_at);

CREATE TABLE IF NOT EXISTS metric_conflicts (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  subject_type TEXT NOT NULL CHECK(subject_type IN ('profile','post')),
  subject_id TEXT NOT NULL,
  metric_key TEXT NOT NULL,
  period_key TEXT NOT NULL,
  snapshot_ids_json TEXT NOT NULL,
  detected_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','reviewed','dismissed'))
);

-- Import Jobs (F-04)
CREATE TABLE IF NOT EXISTS import_jobs (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  created_by TEXT NOT NULL REFERENCES users(id),
  import_type TEXT NOT NULL CHECK(import_type IN ('profiles','profile_snapshots','posts')),
  file_name TEXT NOT NULL,
  template_version TEXT NOT NULL DEFAULT '1',
  status TEXT NOT NULL CHECK(status IN ('previewed','committed','failed')),
  row_counts_json TEXT NOT NULL,
  preview_rows_json TEXT NOT NULL DEFAULT '[]',
  error_report_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  committed_at TEXT
);

-- Calculations (F-08)
CREATE TABLE IF NOT EXISTS calculations (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  subject_type TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  formula_key TEXT NOT NULL,
  formula_version TEXT NOT NULL,
  dataset TEXT NOT NULL DEFAULT 'real' CHECK(dataset IN ('real','demo')),
  params_json TEXT NOT NULL,
  result_value REAL,
  median_value REAL,
  result_status TEXT NOT NULL CHECK(result_status IN ('value','partial','not_available')),
  unavailable_reason TEXT,
  coverage_json TEXT NOT NULL,
  excluded_posts_json TEXT NOT NULL,
  items_json TEXT NOT NULL DEFAULT '[]',
  computed_at TEXT NOT NULL,
  created_by TEXT REFERENCES users(id)
);

-- Platform Connections & OAuth (F-03) & Packs (F-21)
CREATE TABLE IF NOT EXISTS platform_connections (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  external_account_id TEXT NOT NULL,
  display_name TEXT,
  scopes_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL CHECK(status IN ('pending','active','needs_reauth','revoked','error')),
  oauth_state_hash TEXT,
  code_verifier_hash TEXT,
  connected_by TEXT NOT NULL REFERENCES users(id),
  connected_at TEXT,
  last_sync_at TEXT,
  revoked_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS oauth_credentials (
  id TEXT PRIMARY KEY,
  connection_id TEXT NOT NULL UNIQUE REFERENCES platform_connections(id) ON DELETE CASCADE,
  ciphertext TEXT NOT NULL,
  iv TEXT NOT NULL,
  auth_tag TEXT NOT NULL,
  key_version TEXT NOT NULL,
  expires_at TEXT,
  refreshed_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS integration_pack_states (
  platform TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 0,
  adapter_mode TEXT NOT NULL DEFAULT 'contract_mock' CHECK(adapter_mode IN ('disabled','contract_mock','live')),
  compliance_verified INTEGER NOT NULL DEFAULT 0,
  verified_at TEXT,
  notes TEXT
);

-- Sync Jobs (F-15)
CREATE TABLE IF NOT EXISTS sync_jobs (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  connection_id TEXT NOT NULL REFERENCES platform_connections(id) ON DELETE CASCADE,
  schedule_mode TEXT NOT NULL DEFAULT 'manual' CHECK(schedule_mode IN ('manual','scheduled')),
  status TEXT NOT NULL CHECK(status IN ('pending','running','succeeded','partial','failed','rate_limited')),
  idempotency_key TEXT UNIQUE,
  cursor TEXT,
  metrics_written INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 1,
  error_code TEXT,
  error_message TEXT,
  started_at TEXT NOT NULL,
  finished_at TEXT
);

-- Alerts (F-16)
CREATE TABLE IF NOT EXISTS alert_rules (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  profile_id TEXT REFERENCES social_profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  metric_key TEXT NOT NULL,
  operator TEXT NOT NULL CHECK(operator IN ('gt','gte','lt','lte','drop_pct_gt','rise_pct_gt')),
  threshold REAL NOT NULL,
  window_days INTEGER NOT NULL DEFAULT 7,
  channel TEXT NOT NULL DEFAULT 'in_app' CHECK(channel IN ('in_app','email','webhook')),
  enabled INTEGER NOT NULL DEFAULT 1,
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS alert_events (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  rule_id TEXT NOT NULL REFERENCES alert_rules(id) ON DELETE CASCADE,
  profile_id TEXT,
  dedup_key TEXT NOT NULL UNIQUE,
  severity TEXT NOT NULL DEFAULT 'info' CHECK(severity IN ('info','warning','critical')),
  message TEXT NOT NULL,
  evidence_json TEXT NOT NULL,
  delivery_status TEXT NOT NULL DEFAULT 'delivered' CHECK(delivery_status IN ('delivered','failed')),
  acknowledged INTEGER NOT NULL DEFAULT 0,
  triggered_at TEXT NOT NULL
);

-- Campaign Workspace (F-13)
CREATE TABLE IF NOT EXISTS campaigns (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  objective TEXT,
  start_date TEXT,
  end_date TEXT,
  budget_amount REAL,
  currency TEXT NOT NULL,
  target_niche TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','active','paused','completed','archived')),
  dataset TEXT NOT NULL DEFAULT 'real' CHECK(dataset IN ('real','demo')),
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS campaign_profiles (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  profile_id TEXT NOT NULL REFERENCES social_profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'shortlisted' CHECK(status IN ('shortlisted','contacted','negotiating','approved','active','completed','rejected')),
  fee_amount REAL,
  currency TEXT,
  expected_metrics_json TEXT NOT NULL DEFAULT '{}',
  notes TEXT,
  updated_at TEXT NOT NULL,
  UNIQUE(campaign_id, profile_id)
);

CREATE TABLE IF NOT EXISTS campaign_deliverables (
  id TEXT PRIMARY KEY,
  campaign_profile_id TEXT NOT NULL REFERENCES campaign_profiles(id) ON DELETE CASCADE,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  content_type TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK(quantity > 0),
  unit TEXT NOT NULL DEFAULT 'post',
  due_date TEXT,
  status TEXT NOT NULL DEFAULT 'planned' CHECK(status IN ('planned','submitted','approved','missed'))
);

CREATE TABLE IF NOT EXISTS campaign_posts (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  profile_id TEXT NOT NULL REFERENCES social_profiles(id) ON DELETE CASCADE,
  post_id TEXT REFERENCES posts(id) ON DELETE SET NULL,
  url TEXT,
  published_at TEXT,
  created_at TEXT NOT NULL
);

-- Reports & Share Links (F-14)
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK(type IN ('profile_overview','dashboard','comparison','campaign','posts')),
  title TEXT NOT NULL,
  dataset TEXT NOT NULL DEFAULT 'real' CHECK(dataset IN ('real','demo')),
  params_json TEXT NOT NULL,
  snapshot_json TEXT NOT NULL,
  data_cutoff TEXT NOT NULL,
  generated_by TEXT NOT NULL REFERENCES users(id),
  generated_at TEXT NOT NULL,
  share_token_hash TEXT UNIQUE,
  share_expires_at TEXT,
  share_revoked_at TEXT
);

-- Audience Insights & Quality Signals (F-17)
CREATE TABLE IF NOT EXISTS audience_snapshots (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  profile_id TEXT NOT NULL REFERENCES social_profiles(id) ON DELETE CASCADE,
  collected_at TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK(source_type IN ('official_api','third_party_api','public_data','user_import','demo')),
  access_scope TEXT NOT NULL CHECK(access_scope IN ('owner_authorized','page_authorized','public','imported')),
  dataset TEXT NOT NULL DEFAULT 'real' CHECK(dataset IN ('real','demo')),
  demographics_json TEXT NOT NULL,
  quality_signals_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

-- ProfPulse Score (F-18)
CREATE TABLE IF NOT EXISTS score_configs (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  formula_key TEXT NOT NULL DEFAULT 'profpulse_score',
  formula_version TEXT NOT NULL DEFAULT '1',
  weights_json TEXT NOT NULL,
  targets_json TEXT NOT NULL,
  confidence_thresholds_json TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  UNIQUE(workspace_id, version)
);

CREATE TABLE IF NOT EXISTS score_results (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  profile_id TEXT NOT NULL REFERENCES social_profiles(id) ON DELETE CASCADE,
  config_id TEXT NOT NULL REFERENCES score_configs(id),
  config_version INTEGER NOT NULL,
  formula_version TEXT NOT NULL,
  period_start TEXT,
  period_end TEXT,
  dataset TEXT NOT NULL DEFAULT 'real' CHECK(dataset IN ('real','demo')),
  component_values_json TEXT NOT NULL,
  component_scores_json TEXT NOT NULL,
  total_score REAL,
  confidence TEXT NOT NULL CHECK(confidence IN ('low','medium','high','not_available')),
  eligibility_status TEXT NOT NULL CHECK(eligibility_status IN ('eligible','insufficient_data')),
  reasons_json TEXT NOT NULL,
  computed_at TEXT NOT NULL
);

-- AI Insights (F-19)
CREATE TABLE IF NOT EXISTS ai_insights (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  profile_id TEXT,
  dataset TEXT NOT NULL DEFAULT 'real' CHECK(dataset IN ('real','demo')),
  provider TEXT NOT NULL,
  prompt_summary TEXT NOT NULL,
  insights_json TEXT NOT NULL,
  citations_json TEXT NOT NULL,
  validation_status TEXT NOT NULL CHECK(validation_status IN ('validated','rejected_insufficient_data','rejected_hallucination')),
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL
);
