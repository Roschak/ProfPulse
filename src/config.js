// Canonical constants, enums, and platform metadata for ProfPulse.

export const APP_NAME = 'ProfPulse';
export const APP_VERSION = '1.0.0';

export const ROLES = Object.freeze(['owner', 'admin', 'analyst', 'viewer']);
export const ROLE_RANK = Object.freeze({ viewer: 1, analyst: 2, admin: 3, owner: 4 });

export const WORKSPACE_PURPOSES = Object.freeze([
  'personal',
  'agency',
  'brand_research',
  'campaign_tracking',
]);

export const PLATFORMS = Object.freeze([
  'instagram',
  'facebook',
  'youtube',
  'tiktok',
  'linkedin',
  'threads',
  'pinterest',
  'bluesky',
  'x',
]);

export const PROFILE_TYPES = Object.freeze(['creator', 'business', 'page', 'channel', 'other']);
export const PROFILE_STATUSES = Object.freeze(['active', 'archived', 'under_review']);
export const CONTENT_TYPES = Object.freeze(['image', 'carousel', 'reel_short', 'video', 'text', 'live', 'other']);

export const VALUE_STATUSES = Object.freeze(['value', 'missing', 'unsupported', 'not_applicable']);
export const SOURCE_TYPES = Object.freeze(['official_api', 'third_party_api', 'public_data', 'user_import', 'demo']);
export const ACCESS_SCOPES = Object.freeze(['owner_authorized', 'page_authorized', 'public', 'imported']);
export const QUALITY_STATUSES = Object.freeze(['verified_source', 'imported_unverified', 'estimated', 'partial', 'stale']);
export const DATASETS = Object.freeze(['real', 'demo']);

export const CAMPAIGN_PROFILE_STATUSES = Object.freeze([
  'shortlisted',
  'contacted',
  'negotiating',
  'approved',
  'active',
  'completed',
  'rejected',
]);

export const METRIC_DEFINITIONS = Object.freeze([
  { metric_key: 'followers_total', display_name: 'Followers / Subscribers', unit: 'count', aggregation: 'latest', is_derived: 0, description: 'Jumlah pengikut/subscriber pada saat snapshot.', platform_notes: 'Tersedia pada sebagian besar platform.', introduced_version: '1' },
  { metric_key: 'following_total', display_name: 'Following', unit: 'count', aggregation: 'latest', is_derived: 0, description: 'Jumlah akun yang diikuti pada saat snapshot.', platform_notes: 'Opsional; tidak tersedia di semua platform.', introduced_version: '1' },
  { metric_key: 'posts_total', display_name: 'Jumlah Post', unit: 'count', aggregation: 'latest', is_derived: 0, description: 'Jumlah post yang dilaporkan platform atau dihitung dari data tersedia.', platform_notes: 'Sumber wajib dicatat.', introduced_version: '1' },
  { metric_key: 'likes', display_name: 'Likes', unit: 'count', aggregation: 'sum', is_derived: 0, description: 'Jumlah suka pada post.', platform_notes: 'Sebagian besar platform.', introduced_version: '1' },
  { metric_key: 'comments', display_name: 'Comments', unit: 'count', aggregation: 'sum', is_derived: 0, description: 'Jumlah komentar pada post.', platform_notes: 'Sebagian besar platform.', introduced_version: '1' },
  { metric_key: 'shares', display_name: 'Shares', unit: 'count', aggregation: 'sum', is_derived: 0, description: 'Jumlah bagikan/repost yang dilaporkan platform.', platform_notes: 'Tidak universal; bila tidak didukung status=unsupported.', introduced_version: '1' },
  { metric_key: 'saves', display_name: 'Saves', unit: 'count', aggregation: 'sum', is_derived: 0, description: 'Jumlah simpan/bookmark yang dilaporkan platform.', platform_notes: 'Tidak universal; bila tidak didukung status=unsupported.', introduced_version: '1' },
  { metric_key: 'views', display_name: 'Views', unit: 'count', aggregation: 'sum', is_derived: 0, description: 'Jumlah tampilan menurut definisi platform.', platform_notes: 'Definisi wajib ditampilkan di dekat hasil.', introduced_version: '1' },
  { metric_key: 'reach', display_name: 'Reach', unit: 'count', aggregation: 'sum', is_derived: 0, description: 'Jumlah akun unik yang melihat konten.', platform_notes: 'Hanya insight akun terotorisasi.', introduced_version: '1' },
  { metric_key: 'impressions', display_name: 'Impressions', unit: 'count', aggregation: 'sum', is_derived: 0, description: 'Jumlah penayangan menurut definisi platform.', platform_notes: 'Hanya insight akun terotorisasi.', introduced_version: '1' },
  { metric_key: 'watch_time_seconds', display_name: 'Watch Time', unit: 'seconds', aggregation: 'sum', is_derived: 0, description: 'Total waktu tonton video.', platform_notes: 'Hanya insight video terotorisasi.', introduced_version: '1' },
  { metric_key: 'avg_watch_time_seconds', display_name: 'Rata-rata Watch Time', unit: 'seconds', aggregation: 'avg', is_derived: 0, description: 'Rata-rata waktu tonton per view.', platform_notes: 'Hanya insight video terotorisasi.', introduced_version: '1' },
  { metric_key: 'completion_rate', display_name: 'Completion Rate', unit: 'percent', aggregation: 'avg', is_derived: 0, description: 'Rasio penyelesaian video sesuai definisi platform.', platform_notes: 'Tidak dijumlahkan dengan interaksi.', introduced_version: '1' },
  { metric_key: 'engagements', display_name: 'Engagements (turunan)', unit: 'count', aggregation: 'sum', is_derived: 1, description: 'Jumlah tipe interaksi yang tersedia dan dipilih.', platform_notes: 'Turunan, bukan metrik resmi platform.', introduced_version: '1' },
  { metric_key: 'engagement_rate', display_name: 'Engagement Rate (turunan)', unit: 'percent', aggregation: 'avg', is_derived: 1, description: 'Hasil formula ER bernama.', platform_notes: 'Membawa formula_key, versi, dan cakupan.', introduced_version: '1' },
  { metric_key: 'weekly_post_frequency', display_name: 'Frekuensi Post Mingguan', unit: 'count', aggregation: 'avg', is_derived: 1, description: 'Jumlah post dalam jendela dibagi jumlah minggu.', platform_notes: 'Hanya bila tanggal publish tersedia.', introduced_version: '1' },
]);

export const METRIC_MAP = new Map(METRIC_DEFINITIONS.map((m) => [m.metric_key, m]));
export const COUNT_METRICS = new Set(METRIC_DEFINITIONS.filter((m) => m.unit === 'count').map((m) => m.metric_key));

export const INTERACTION_METRICS = Object.freeze(['likes', 'comments', 'shares', 'saves']);

export const FORMULA_DEFINITIONS = Object.freeze([
  {
    formula_key: 'er_followers_snapshot',
    formula_version: '1',
    display_name: 'ER by Followers (snapshot)',
    expression_text: '(likes + comments + shares + saves tersedia) / followers_snapshot_terpilih × 100',
    expected_interaction_metrics: ['likes', 'comments', 'shares', 'saves'],
    denominator_kind: 'followers_total',
    denominator_scope_rule: 'any_valid_snapshot',
    snapshot_policy: 'latest_on_or_before_period_end',
  },
  {
    formula_key: 'average_er_followers',
    formula_version: '1',
    display_name: 'Average ER by Followers',
    expression_text: 'mean(interaksi_post_i / followers_snapshot_terpilih) × 100',
    expected_interaction_metrics: ['likes', 'comments', 'shares', 'saves'],
    denominator_kind: 'followers_total',
    denominator_scope_rule: 'any_valid_snapshot',
    snapshot_policy: 'single_explicit_snapshot',
  },
  {
    formula_key: 'er_reach',
    formula_version: '1',
    display_name: 'ER by Reach',
    expression_text: '(interaksi tersedia / reach terotorisasi) × 100',
    expected_interaction_metrics: ['likes', 'comments', 'shares', 'saves'],
    denominator_kind: 'reach',
    denominator_scope_rule: 'authorized_only',
    snapshot_policy: 'same_period_post',
  },
  {
    formula_key: 'er_views',
    formula_version: '1',
    display_name: 'ER by Views',
    expression_text: '(interaksi tersedia / views) × 100',
    expected_interaction_metrics: ['likes', 'comments', 'shares', 'saves'],
    denominator_kind: 'views',
    denominator_scope_rule: 'known_view_definition',
    snapshot_policy: 'same_period_post',
  },
  {
    formula_key: 'video_engagement',
    formula_version: '1',
    display_name: 'Video Engagement',
    expression_text: '(interaksi video tersedia / denominator terpilih) × 100',
    expected_interaction_metrics: ['likes', 'comments', 'shares', 'saves'],
    denominator_kind: 'selectable',
    denominator_scope_rule: 'explicit_denominator',
    snapshot_policy: 'same_period_post',
  },
]);

export const FORMULA_MAP = new Map(FORMULA_DEFINITIONS.map((f) => [f.formula_key, f]));

export const DEFAULT_FRESHNESS_POLICY = Object.freeze({
  fresh_hours: 24,
  stale_days: 7,
});

export const DEFAULT_SCORE_CONFIG = Object.freeze({
  formula_key: 'profpulse_score',
  formula_version: '1',
  weights: {
    engagement_rate: 30,
    median_interactions: 20,
    growth_trend: 20,
    posting_consistency: 15,
    data_coverage: 15,
  },
  targets: {
    engagement_rate: 0.05, // 5% internal preset (stored as ratio 0-1)
    median_interactions: 500,
    growth_trend: 0.10, // 10% internal preset
    posting_consistency: 1.0, // 100% of weeks have >= 1 post
    data_coverage: 1.0, // 100% metric coverage
  },
  confidence_thresholds: {
    high_min_coverage: 0.85,
    medium_min_coverage: 0.60,
    high_min_posts: 10,
    medium_min_posts: 5,
  },
});

export const PLATFORM_CAPABILITIES = Object.freeze({
  instagram: {
    platform: 'instagram',
    display_name: 'Instagram (Business/Creator)',
    oauth_status: 'planned_requires_review',
    view_definition: 'Plays/Views video sesuai definisi Meta Graph API; berbeda dari Reach (akun unik).',
    supported_metrics: ['followers_total', 'posts_total', 'likes', 'comments', 'shares', 'saves', 'views', 'reach', 'impressions'],
    unsupported_public_metrics: ['reach', 'impressions', 'saves', 'watch_time_seconds', 'completion_rate'],
    compliance_notes: 'Wajib akun Business/Creator terhubung ke Page dan lolos App Review Meta.',
  },
  facebook: {
    platform: 'facebook',
    display_name: 'Facebook Pages',
    oauth_status: 'planned_requires_review',
    view_definition: 'Penayangan video Page menurut Meta Graph API.',
    supported_metrics: ['followers_total', 'likes', 'comments', 'shares', 'views', 'reach', 'impressions'],
    unsupported_public_metrics: ['reach', 'impressions', 'watch_time_seconds'],
    compliance_notes: 'Wajib Page Access Token dan lolos izin pages_read_engagement.',
  },
  youtube: {
    platform: 'youtube',
    display_name: 'YouTube Channels',
    oauth_status: 'planned_requires_review',
    view_definition: 'Video views resmi YouTube Data API / Analytics API.',
    supported_metrics: ['followers_total', 'posts_total', 'likes', 'comments', 'views', 'watch_time_seconds', 'avg_watch_time_seconds'],
    unsupported_public_metrics: ['saves', 'shares', 'reach', 'impressions'],
    compliance_notes: 'Public stats via YouTube Data API v3; watch time hanya via YouTube Analytics API terotorisasi.',
  },
  tiktok: {
    platform: 'tiktok',
    display_name: 'TikTok Accounts',
    oauth_status: 'planned_requires_review',
    view_definition: 'Video view count menurut TikTok Display/Research API.',
    supported_metrics: ['followers_total', 'likes', 'comments', 'shares', 'views'],
    unsupported_public_metrics: ['reach', 'impressions', 'saves', 'watch_time_seconds'],
    compliance_notes: 'Bergantung pada persetujuan produk TikTok for Developers.',
  },
  linkedin: {
    platform: 'linkedin',
    display_name: 'LinkedIn Pages',
    oauth_status: 'planned_requires_review',
    view_definition: 'Impressions & clicks organisasi sesuai LinkedIn Marketing API.',
    supported_metrics: ['followers_total', 'likes', 'comments', 'shares', 'impressions'],
    unsupported_public_metrics: ['saves', 'views', 'watch_time_seconds', 'reach'],
    compliance_notes: 'Wajib akses produk Community Management / Marketing Developer Platform.',
  },
  threads: {
    platform: 'threads',
    display_name: 'Threads',
    oauth_status: 'import_only',
    view_definition: 'Views sesuai Threads API saat tersedia.',
    supported_metrics: ['followers_total', 'likes', 'comments', 'shares', 'views'],
    unsupported_public_metrics: ['saves', 'reach', 'watch_time_seconds'],
    compliance_notes: 'Jalur impor CSV/XLSX direkomendasikan hingga integrasi API disetujui.',
  },
  pinterest: {
    platform: 'pinterest',
    display_name: 'Pinterest',
    oauth_status: 'import_only',
    view_definition: 'Pin impressions dan saves menurut Pinterest API.',
    supported_metrics: ['followers_total', 'saves', 'impressions'],
    unsupported_public_metrics: ['likes', 'comments', 'watch_time_seconds'],
    compliance_notes: 'Jalur impor CSV/XLSX direkomendasikan hingga integrasi API disetujui.',
  },
  bluesky: {
    platform: 'bluesky',
    display_name: 'Bluesky',
    oauth_status: 'import_only',
    view_definition: 'Tidak ada metrik views publik bawaan.',
    supported_metrics: ['followers_total', 'posts_total', 'likes', 'comments', 'shares'],
    unsupported_public_metrics: ['saves', 'views', 'reach', 'impressions', 'watch_time_seconds'],
    compliance_notes: 'AT Protocol publik tersedia; adapter belum diaktifkan.',
  },
  x: {
    platform: 'x',
    display_name: 'X (Twitter)',
    oauth_status: 'import_only',
    view_definition: 'Post impressions menurut definisi X.',
    supported_metrics: ['followers_total', 'posts_total', 'likes', 'comments', 'shares', 'saves', 'impressions'],
    unsupported_public_metrics: ['reach', 'watch_time_seconds'],
    compliance_notes: 'Akses API berbayar; gunakan impor CSV/XLSX sebagai jalur awal.',
  },
});

export function isValidTimezone(tz) {
  if (typeof tz !== 'string' || !tz.trim()) return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function isValidCurrency(code) {
  return typeof code === 'string' && /^[A-Z]{3}$/.test(code);
}
