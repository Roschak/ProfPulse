# ProfPulse — Profile Intelligence & Engagement Analytics Platform
## Master Feature PRD + Workflow + Free API Research

> **Status:** Product specification draft  
> **Product name:** ProfPulse  
> **Purpose:** Analyze creator, influencer, brand, and social profile engagement using authorized platform data, user-imported data, and clearly labeled public metrics.  
> **Important:** API access, available metrics, quotas, review requirements, and platform policies can change. Verify each platform's current developer terms before implementation. “Free API” means no per-call API fee in many cases; it does **not** guarantee instant approval, unlimited usage, access to every account, or access to private analytics.

---

## 1. Product Vision

ProfPulse helps users answer:

- How strong is this profile's engagement?
- Which posts perform best, and why?
- Is engagement improving or declining over time?
- How does this profile compare with similar profiles?
- Which creators or profiles are worth further review for a campaign?
- What evidence supports each result, and how fresh is the data?

ProfPulse should provide a practical profile-analysis workspace with:
1. Profile overview and engagement snapshot
2. Engagement-rate calculator with configurable formulas
3. Historical trend charts when snapshots/data are available
4. Post-level performance table and ranking
5. Cross-profile comparison and benchmarking
6. Creator/KOL list and campaign workspace
7. Reports, export, and data provenance
8. API-connected analytics for profiles that authorize access
9. Manual/CSV/Excel import for metrics that cannot be retrieved via API
10. Clear data-quality warnings and honest limitations

## 2. Product Principles

- **No fabricated metrics:** missing data remains missing; never convert missing values into zero unless the metric is truly measured as zero.
- **Source labels:** every value records its source, collection time, and access method.
- **Permission-first:** use official APIs and authorized account connections wherever possible.
- **Public vs private analytics:** public counts are not equivalent to account-owner insights such as reach, impressions, watch time, or audience demographics.
- **No false precision:** estimated values and ProfPulse internal scores must be labeled as estimates/scores, not platform metrics.
- **Platform-specific definitions:** don't merge views, reach, impressions, and unique viewers as if identical.
- **Reproducible formulas:** each calculated rate shows its formula and denominator.
- **No guaranteed fake-follower detection:** suspicious audience signals may be flagged for review, but ProfPulse should not claim certainty without validated evidence.
- **Privacy and compliance:** collect only necessary data, respect platform terms, provide deletion/export controls, and secure OAuth tokens.

## 3. Target Users

- Influencer / creator managers
- Marketing and social media teams
- Agencies managing multiple profiles
- Brands researching potential KOLs
- Creators tracking their own performance
- Students / demo users working with sample or imported data

## 4. Supported Platforms (Initial Product Scope)

Suggested initial integrations:
- Instagram Professional accounts (Business / Creator)
- Facebook Pages
- YouTube channels
- TikTok accounts, subject to API product and approval availability
- LinkedIn Pages, subject to app/product access approval
- Optional later: Threads, Pinterest, Bluesky, X

ProfPulse must show a platform-specific availability matrix rather than promising the same analytics for every network.

---

# 5. Feature Catalog

## 5.1 Profile Registry

Users can:
- Add a profile by platform and handle/profile URL
- Connect their own profile via official OAuth where supported
- Add a profile manually for research
- Assign profile category, country/region, niche, creator tier, and campaign tags
- Add notes and data owner/source
- Mark a profile as active, archived, or under review
- Import profile records through CSV/XLSX template

Profile record fields:
- Platform
- Handle / display name
- Profile URL
- Profile type (creator, business, page, channel, other)
- Category / niche
- Followers/subscribers (with timestamp)
- Data source and access type
- Data freshness
- Notes and tags

## 5.2 Profile Overview / Engagement Snapshot

Show:
- Followers/subscribers
- Number of posts included in the analysis
- Total likes, comments, shares, saves, views, or other available interactions
- Average and median interactions per post
- Engagement rate(s)
- Latest available data timestamp
- Data coverage and missing metrics
- Profile trend if historical snapshots exist

Each card should include tooltip/help text defining the metric and its source.

## 5.3 Engagement Rate Calculator

Offer named formulas with configurable selection:

### ER by Followers (per post)
`ER by Followers (%) = (Likes + Comments + Shares + Saves) / Followers × 100`

Only include interaction types actually available. The UI must display which fields were included.

### Average ER by Followers
`Average ER (%) = Average(post interactions / follower count at selected snapshot) × 100`

### ER by Reach
`ER by Reach (%) = Interactions / Reach × 100`

Use only when reach is available from authorized account insights. Reach is not interchangeable with followers.

### ER by Views
`ER by Views (%) = Interactions / Views × 100`

Use only where the platform's view definition is known and show that definition.

### Video Engagement
May include likes, comments, shares, and saves. Watch time or completion rate should be shown separately, not added into the engagement count.

### Calculator safeguards
- Denominator zero or missing → show “N/A”, never Infinity/NaN.
- Missing interaction metric → mark formula as partial and show included metrics.
- Compare rates only when formula, platform, content type, date range, and metric coverage are compatible.
- Show exact post count and excluded posts.
- Offer average and median; median reduces distortion from viral outliers.

## 5.4 Performance Dashboard

Dashboard filters:
- Date range
- Platform
- Profile
- Content type
- Campaign/tag
- Data source
- Metric

Dashboard components:
- KPI cards
- Engagement-rate trend line
- Followers/subscribers trend
- Interactions trend
- Views/reach trend when available
- Best-performing posts
- Underperforming posts
- Content-type comparison
- Data freshness / sync status

## 5.5 Post / Content Analyzer

Post fields:
- Platform post ID / URL
- Publish date and time
- Caption/title (only if available/authorized/imported)
- Content type: image, carousel, Reel/short, video, text, live, other
- Likes, comments, shares, saves, views, reach, impressions, watch time (platform dependent)
- Engagement rate
- Data source and captured-at timestamp

Features:
- Sort and filter posts
- Rank top posts by engagement, interactions, views, or reach
- Compare post types
- Identify best posting days/time only if sufficient timestamped data exists
- Flag outliers
- Show sample size and data coverage
- Export post table

Do not claim that correlation proves a post format or publishing time caused better performance.

## 5.6 Historical Growth Tracker

- Save periodic snapshots of followers/subscribers and public/profile metrics
- Track absolute and percentage change
- Display daily/weekly/monthly trends
- Track growth acceleration/deceleration
- Compare periods
- Support manual snapshot upload

Formula:
`Growth (%) = (Current value - Previous value) / Previous value × 100`

If previous value is zero or missing, show N/A and explain why.

Historical tracking cannot reconstruct data from before ProfPulse began collecting it unless the user imports historical records.

## 5.7 Profile Comparison / Benchmarking

Compare multiple profiles:
- Followers/subscribers
- Median interactions per post
- Engagement rate using a selected consistent formula
- Post frequency
- Views/reach where comparable
- Content-type distribution
- Trend over selected time window
- Campaign suitability notes

Controls:
- Same platform filter or explicit cross-platform warning
- Normalize by follower count where appropriate
- Use median as a robust comparison
- Display differences in data coverage
- Don't present universal “good ER” thresholds as facts; allow configurable benchmarks and provide context by niche/platform/format.

## 5.8 Creator / KOL Discovery (Later Phase)

- Search/filter ProfPulse's own authorized or legally sourced dataset
- Filter by platform, niche, follower range, engagement range, country/region, content type, and tags
- Similar-profile/lookalike suggestions only when supported by transparent criteria
- Save candidates to campaign lists
- Export shortlist
- Clearly disclose data source, update date, and limitations

Do not build this by repurposing data from APIs whose terms prohibit creator ranking/discovery use.

## 5.9 Audience Insights / Quality Signals

Where official account-owner API provides audience insights, show:
- Age/gender/country/city distributions as platform permits
- Follower activity time windows
- Engaged vs reached audience differences
- Data threshold/availability notes

Optional audience-quality indicators:
- Sudden unexplained follower spikes
- Low interaction relative to profile's own historical baseline
- Repeated suspicious patterns across imported snapshots
- Inconsistent public metrics

These are **review flags**, not proof of fake followers or fraud. Avoid definitive “fake follower percentage” unless backed by a validated and transparent method.

## 5.10 ProfPulse Profile Score

A configurable internal score may combine:
- Engagement rate
- Median interactions
- Growth trend
- Posting consistency
- Data coverage / confidence

Requirements:
- Label it “ProfPulse Score” (proprietary/internal), not an official platform score
- Show component weights and calculation
- Show confidence/data coverage separately
- Allow user to change weights
- Avoid scoring profiles with insufficient data or mark the score low-confidence
- Never imply the score guarantees campaign success

## 5.11 Campaign Workspace

- Create campaign and set objectives
- Add candidate profiles
- Store outreach status and campaign notes
- Track agreed deliverables
- Record campaign post URLs and performance metrics
- Compare expected vs actual performance
- Calculate cost per engagement / cost per view if user enters spend and metrics
- Export campaign summary

Formulas:
`CPE = Campaign spend / Total measured engagements`
`CPV = Campaign spend / Total measured views`
If spend or denominator is zero/missing, show N/A.

## 5.12 AI Insights (Optional, Later)

AI can:
- Summarize observed changes
- Explain top/bottom post patterns
- Draft report narrative
- Suggest questions for further analysis
- Highlight missing data or unusual changes

AI must:
- Use only supplied ProfPulse data
- Cite the metric/date range used in each insight
- Distinguish observation from hypothesis
- Never invent audience demographics or causes
- Avoid claims like “this post went viral because…” unless evidence supports the causal claim

## 5.13 Reports & Export

- PDF report
- CSV/XLSX export
- Campaign report
- Profile comparison report
- Date-range summary
- Data-source / freshness footer
- Formula definitions
- Excluded/missing metric notes

## 5.14 Alerts

Optional:
- Engagement rate changed beyond configurable threshold
- Follower growth changed significantly
- New post has metrics available
- Data sync failed / token expired
- Data has become stale

Alerts should include the source, time window, and threshold that triggered them.

## 5.15 Workspace & Roles

Roles:
- Owner/Admin
- Analyst/Editor
- Viewer/Client

Controls:
- Workspace membership
- Profile/campaign access
- Audit log
- Token access restrictions
- Data export/delete
- Client-facing read-only report view

---

# 6. ProfPulse Workflow

## 6.1 First-Time Setup

1. User opens ProfPulse and creates a workspace.
2. User chooses the workspace purpose: personal analytics, agency, brand research, or campaign tracking.
3. User selects platforms to analyze.
4. ProfPulse explains each platform's data access options:
   - Connect account through official OAuth
   - Add profile manually and use public metrics where legally/technically available
   - Import CSV/XLSX
   - Use demo dataset
5. User confirms data-source and privacy notes.
6. ProfPulse creates a workspace dashboard with selected profiles.

## 6.2 Add / Connect a Profile

1. Click **Add Profile**.
2. Choose platform.
3. Enter profile URL/handle or connect via OAuth.
4. If OAuth is selected, redirect to platform authorization page.
5. User grants requested scopes.
6. ProfPulse stores token securely and fetches permitted account/post metrics.
7. Data normalizer maps API fields to ProfPulse's canonical metric model.
8. ProfPulse validates the response and records source, fetch time, API version, and coverage.
9. Show profile overview with unavailable metrics explicitly marked.
10. If no official analytics access exists, offer manual/CSV import or public-data mode (only from permitted sources).

## 6.3 Analyze Engagement

1. User opens a profile.
2. Selects platform, date range, post type, and desired ER formula.
3. ProfPulse fetches cached data or syncs permitted API data.
4. System validates counts and checks for missing/zero denominators.
5. Calculator computes per-post and aggregate metrics.
6. Dashboard shows average, median, trend, top posts, and coverage.
7. User can open a metric to see formula, input values, source, and timestamp.
8. User exports a report or saves the analysis to a campaign.

## 6.4 Compare Profiles

1. User selects two or more profiles.
2. ProfPulse checks whether metrics and formulas are comparable.
3. If not comparable, it displays a warning and disables misleading combined rankings.
4. User selects comparison formula and date range.
5. ProfPulse renders a table and chart with coverage labels.
6. User saves the comparison or exports it.

## 6.5 Campaign Workflow

1. Create campaign with objective, dates, budget (optional), and target audience/niche.
2. Add candidate profiles from registry or discovery.
3. Review profile metrics, source, freshness, and confidence.
4. Set candidate status: New, Shortlisted, Contacted, Negotiating, Confirmed, Published, Completed, Rejected.
5. Enter deliverables and expected metrics.
6. Add post links after publication.
7. Sync or import actual campaign metrics.
8. Calculate campaign totals and cost metrics.
9. Compare expected vs actual performance.
10. Generate campaign report.

## 6.6 Scheduled Sync / Data Refresh

1. Scheduler selects profiles with valid authorization and due refresh time.
2. Check token validity and platform rate limits.
3. Fetch only allowed metrics and necessary fields.
4. Store raw response metadata securely (avoid unnecessary personal data).
5. Normalize metrics and validate.
6. Save a dated snapshot for trend history.
7. Update freshness status and sync logs.
8. If failed, preserve last successful data and show failure; never overwrite with empty/zero.
9. Notify user when reauthorization is required.

## 6.7 CSV / Excel Import Workflow

1. User downloads ProfPulse template.
2. Fills profile/post rows and source/date fields.
3. Uploads file.
4. ProfPulse validates columns, dates, numeric fields, duplicate IDs, and platform labels.
5. Preview accepted rows and errors.
6. User confirms import.
7. System saves data with source=`user_import`.
8. Dashboard marks imported data and its timestamp.
9. User can export the normalized data later.

## 6.8 Report Workflow

1. Select profile, campaign, or comparison.
2. Choose date range and report type.
3. ProfPulse generates charts, summary metrics, formulas, source/freshness notes, and limitations.
4. User previews report.
5. Export PDF/CSV/XLSX or share a read-only link, if workspace permissions allow.

---

# 7. Free / No-Per-Call-Cost API Options

**Important distinction:** official APIs often have no per-request fee but may require developer registration, OAuth, app review, approved use cases, account ownership/management, quota limits, or restricted metric access. Free API access is not the same as unrestricted public-profile analytics.

## 7.1 Official APIs

| Platform | API | Typical useful data | Access / limitations | Official documentation |
|---|---|---|---|---|
| Instagram | Instagram Graph API / Instagram Platform Insights | Professional-account and media insights; available metrics may include views, reach, interactions, followers, and audience insights | Mainly Business/Creator accounts; owner authorization; permissions and App Review may apply; not general analytics for arbitrary personal accounts | https://developers.facebook.com/docs/instagram-platform/ |
| Facebook | Meta Graph API + Page Insights | Page and post performance, engagement and available audience trends | Pages / authorized assets; permissions and review may apply; not personal-profile analytics | https://developers.facebook.com/docs/insights/ |
| YouTube | YouTube Data API v3 | Public channel/video metadata, counts and video statistics | API key/OAuth; quota-based; owner-only analytics require YouTube Analytics API OAuth | https://developers.google.com/youtube/v3 |
| YouTube Analytics | YouTube Analytics API | Authorized channel reports such as watch time, audience and traffic metrics, subject to report availability | Channel owner authorization; quota and report-specific constraints | https://developers.google.com/youtube/analytics |
| TikTok | TikTok Display API | Authorized user's basic profile and video information, depending on approved scopes | App registration, OAuth and product/scope approval; not a general arbitrary-profile analytics API | https://developers.tiktok.com/ |
| TikTok Business | TikTok API for Business / Accounts API | Owned account reporting/insights for approved business use cases | Access application and scope approval may apply; policy restrictions especially for using account data to build third-party creator discovery/ranking products | https://business-api.tiktok.com/portal/docs/ |
| LinkedIn | LinkedIn APIs / Community Management | Page and post metrics for eligible approved applications | Access is limited; products/scopes and partner/app review may be required; personal profile analytics are restricted | https://learn.microsoft.com/en-us/linkedin/ |
| Pinterest | Pinterest API v5 | Pins, boards and business-account analytics where permitted | Developer app, OAuth, business account and approved scopes may be required | https://developers.pinterest.com/ |
| Bluesky | AT Protocol public APIs | Public profile/post data and public engagement counts | Public endpoints are more open, but rate limits, service terms and data semantics still apply; no private reach/impressions | https://docs.bsky.app/ |
| Threads | Threads API | Authorized profile, posts and supported insights | Meta developer setup, OAuth, scopes and feature availability apply | https://developers.facebook.com/docs/threads/ |
| X | X API | Post/account data depending on tier | Do not assume useful read analytics are free; pricing/access tiers can change and reads may be paid or limited | https://developer.x.com/en/docs |

## 7.2 Free-Tier Unified API Providers (Third-Party)

These can simplify multi-platform integration but are not “official platform APIs.” Their free plans, credit counts, analytics coverage, and terms can change. Verify current pricing and data rights before adopting.

| Provider | Potential benefit | Check before use |
|---|---|---|
| Upload-Post | Unified publishing and analytics APIs; advertises a free tier | Current free-plan limits, supported analytics, ownership/OAuth requirements, credits and data-retention terms |
| PostPeer | Unified social publishing/analytics API; advertises a free tier | Free credits, API access, platform coverage, analytics support and commercial-use terms |
| Rizamo | Unified social API; advertises a free option | Account limits, analytics coverage, rate limits, and data rights |
| Ayrshare | Unified social publishing/analytics API | Verify current trial/free access; may be paid for production use |
| Phyllo | Creator account data/connectivity for approved use cases | Pricing, partner requirements, platform access and exact metric coverage |

Use a provider only if its documented API returns the exact metrics ProfPulse needs and its terms allow ProfPulse's intended product, including analytics, benchmarking, and any creator discovery features.

## 7.3 Practical Free MVP Data Strategy

Recommended implementation order:
1. **YouTube Data API v3** for public channel/video metadata and counts; use YouTube Analytics OAuth for a creator's private channel analytics.
2. **Instagram Graph API** for connected Professional accounts only.
3. **Facebook Page Insights** for connected Pages.
4. **Bluesky public API** for public metrics where suitable.
5. **TikTok / LinkedIn / Pinterest / Threads** only after checking current product access and approval requirements.
6. **CSV/XLSX import** as universal fallback for any platform.
7. **Demo dataset** to test UI and formulas before API approvals.
8. **Optional unified provider** to reduce integration effort, after checking free-plan restrictions.

Do not build the core product around scraping logged-in websites, bypassing rate limits, or collecting private metrics from accounts that have not authorized access.

---

# 8. Canonical Data Model (High Level)

Entities:
- Workspace
- WorkspaceMember
- SocialProfile
- PlatformConnection
- OAuthCredential (encrypted)
- ProfileSnapshot
- Post
- PostMetricSnapshot
- MetricDefinition
- EngagementCalculation
- Campaign
- CampaignProfile
- CampaignDeliverable
- CampaignPost
- Report
- ImportJob
- SyncJob
- AuditEvent
- AlertRule
- AlertEvent

Metric record should include:
- profile_id / post_id
- platform
- metric_key
- metric_value
- metric_unit
- date_range_start / date_range_end (when applicable)
- collected_at
- source_type (official_api, third_party_api, public_data, user_import, demo)
- source_provider
- API version / schema version if known
- access_scope (owner_authorized, page_authorized, public, imported)
- quality / coverage status
- is_estimated
- notes

## Data integrity rules
- Store source and collection timestamp for every metric.
- Keep historical snapshots instead of overwriting all values.
- Distinguish zero from null/missing/unsupported.
- Store platform-native metric names and normalized aliases.
- Track formula version for calculated ER/score values.
- Do not compare incompatible metrics without a visible warning.
- Protect access tokens using encryption and least privilege.
- Provide disconnect, revoke, delete, and export flows.

---

# 9. Suggested MVP / Roadmap

## MVP
- Workspace and profile registry
- Manual profile entry
- CSV/XLSX import with template and validation
- Engagement calculator (ER by followers and ER by reach/views if provided)
- Post table and top-post ranking
- Dashboard charts
- Profile comparison with compatibility warnings
- Historical snapshots
- Report/export
- Demo data
- Data source/freshness labels
- Basic auth and roles

## V1
- YouTube Data API integration
- Instagram Professional account connection
- Facebook Page Insights connection
- Scheduled refresh
- Alerts
- Campaign workspace
- OAuth/token management
- Better platform-specific metric mappings

## V2
- Additional approved integrations
- Audience insights
- Configurable ProfPulse Score
- AI summaries with citations to in-app metrics
- Client-facing report links
- Agency workspaces and advanced permissions

## V3
- Compliant creator discovery dataset
- Lookalike suggestions
- Campaign ROI reporting
- More automation and integrations
- Benchmark sets by niche/platform/content format where sufficient data exists

---

# 10. Acceptance Criteria

- User can add a profile without connecting an API.
- User can import metrics from a documented CSV/XLSX template.
- User can calculate ER and see exact numerator, denominator, formula, and included metrics.
- Missing/zero denominator never produces Infinity or NaN.
- Dashboard clearly labels platform, date range, source, and data freshness.
- User can see why a metric is unavailable.
- User can compare profiles only with warnings when definitions/coverage differ.
- Historical chart uses dated snapshots and doesn't invent prior history.
- Post ranking can be filtered and exported.
- Campaign totals and cost metrics handle missing/zero values safely.
- API errors do not erase previously valid metrics.
- OAuth token can be revoked/disconnected and is not exposed in client-side logs.
- Reports disclose imported, estimated, third-party, and official API data distinctly.
- Internal ProfPulse Score is explainable and not represented as platform-certified.
- API integrations comply with provider terms, scopes, quota, and review requirements.

---

# 11. Risks & Verification Checklist Before Development

- Verify current API permissions, app review and account eligibility for each platform.
- Confirm whether metrics can be retrieved for the user's own profile, other public profiles, or only Pages/Professional accounts.
- Verify exact current metric names and deprecations.
- Confirm free-plan limits and commercial-use terms of third-party providers.
- Confirm data retention, storage, and deletion obligations.
- Confirm if benchmarking, creator discovery, ranking, or agency client use is allowed under each API/provider's terms.
- Keep API integrations modular so platform policy changes don't break the entire application.
- Never advertise “all social profiles can be analyzed fully for free” unless the product can actually guarantee it.

---

# 12. Official / Reference Links

- Meta Insights overview: https://developers.facebook.com/docs/insights/overview
- Meta Insights API reference: https://developers.facebook.com/docs/insights/references/
- Instagram Platform: https://developers.facebook.com/docs/instagram-platform/
- Threads API: https://developers.facebook.com/docs/threads/
- YouTube Data API: https://developers.google.com/youtube/v3
- YouTube Analytics API: https://developers.google.com/youtube/analytics
- TikTok Developers: https://developers.tiktok.com/
- TikTok Business API: https://business-api.tiktok.com/portal/docs/
- LinkedIn Developers: https://learn.microsoft.com/en-us/linkedin/
- Pinterest Developers: https://developers.pinterest.com/
- Bluesky API docs: https://docs.bsky.app/
- X Developer docs: https://developer.x.com/en/docs
- Upload-Post: https://www.upload-post.com/social-media-analytics-api/
- PostPeer: https://www.postpeer.dev/social-media-analytics-api
- Rizamo: https://rizamo.com/guides/social-media-analytics-api/

---

## Product Definition

**ProfPulse is a profile intelligence and engagement analytics platform that combines official authorized insights, available public metrics, user-imported records, and transparent calculations to help users measure profile engagement, compare performance, monitor growth, and report campaign outcomes.**

It must never promise complete free analytics for every public profile. API coverage depends on platform, account type, authorization, approval, quotas, and current terms.
