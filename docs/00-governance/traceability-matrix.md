# Matriks Ketertelusuran

Matriks ini menghubungkan PRD sumber ke dokumen turunan. Semua referensi bagian sumber merujuk ke [`ProfPulse_Master_Feature_PRD.md`](../../ProfPulse_Master_Feature_PRD.md).

## Bagian PRD sumber ke dokumen

| PRD sumber | Topik | Dokumen turunan utama | Fitur terkait |
|---|---|---|---|
| 1–4 | Visi, prinsip, pengguna, platform | [konteks produk](../01-prd/01-product-context.md), [pengguna & lingkup](../01-prd/02-users-jobs-and-scope.md) | Semua |
| 5.1 | Profile Registry | [F-02 spec](../03-features/F-02-profile-registry/spec.md), [F-03 spec](../03-features/F-03-platform-connections-oauth/spec.md), [F-04 spec](../03-features/F-04-csv-xlsx-import/spec.md) | F-02, F-03, F-04 |
| 5.2 | Profile Overview / Snapshot | [F-07 spec](../03-features/F-07-profile-overview-snapshot/spec.md) | F-07 |
| 5.3 | Engagement Rate Calculator | [F-08 spec](../03-features/F-08-engagement-rate-calculator/spec.md), [aturan metrik](../01-prd/04-data-and-metric-requirements.md) | F-08 |
| 5.4 | Performance Dashboard | [F-10 spec](../03-features/F-10-performance-dashboard/spec.md) | F-10 |
| 5.5 | Post / Content Analyzer | [F-09 spec](../03-features/F-09-post-content-analyzer/spec.md) | F-09 |
| 5.6 | Historical Growth Tracker | [F-11 spec](../03-features/F-11-historical-growth-tracker/spec.md) | F-11 |
| 5.7 | Comparison / Benchmarking | [F-12 spec](../03-features/F-12-comparison-benchmarking/spec.md) | F-12 |
| 5.8 | Creator / KOL Discovery | [F-20 spec](../03-features/F-20-creator-kol-discovery/spec.md) | F-20 |
| 5.9 | Audience Insights / Quality Signals | [F-17 spec](../03-features/F-17-audience-insights-quality-signals/spec.md) | F-17 |
| 5.10 | ProfPulse Score | [F-18 spec](../03-features/F-18-prof-pulse-score/spec.md) | F-18 |
| 5.11 | Campaign Workspace | [F-13 spec](../03-features/F-13-campaign-workspace/spec.md) | F-13 |
| 5.12 | AI Insights | [F-19 spec](../03-features/F-19-ai-insights/spec.md) | F-19 |
| 5.13 | Reports & Export | [F-14 spec](../03-features/F-14-reports-export/spec.md) | F-14 |
| 5.14 | Alerts | [F-16 spec](../03-features/F-16-alerts/spec.md) | F-16 |
| 5.15 | Workspace & Roles | [F-01 spec](../03-features/F-01-workspace-onboarding-roles/spec.md) | F-01 |
| 6.1 | First-Time Setup | [F-01 spec](../03-features/F-01-workspace-onboarding-roles/spec.md) | F-01, F-02 |
| 6.2 | Add / Connect Profile | [F-02](../03-features/F-02-profile-registry/spec.md), [F-03](../03-features/F-03-platform-connections-oauth/spec.md), [F-21](../03-features/F-21-platform-integration-packs/spec.md) | F-02, F-03, F-21 |
| 6.3 | Analyze Engagement | [F-07](../03-features/F-07-profile-overview-snapshot/spec.md), [F-08](../03-features/F-08-engagement-rate-calculator/spec.md), [F-09](../03-features/F-09-post-content-analyzer/spec.md), [F-10](../03-features/F-10-performance-dashboard/spec.md) | F-07–F-10 |
| 6.4 | Compare Profiles | [F-12 spec](../03-features/F-12-comparison-benchmarking/spec.md) | F-12 |
| 6.5 | Campaign Workflow | [F-13 spec](../03-features/F-13-campaign-workspace/spec.md) | F-13 |
| 6.6 | Scheduled Sync / Refresh | [F-15 spec](../03-features/F-15-scheduled-sync-freshness/spec.md) | F-15, F-21 |
| 6.7 | CSV / Excel Import | [F-04 spec](../03-features/F-04-csv-xlsx-import/spec.md) | F-04 |
| 6.8 | Report Workflow | [F-14 spec](../03-features/F-14-reports-export/spec.md) | F-14 |
| 7 | Opsi API gratis | [F-21 spec](../03-features/F-21-platform-integration-packs/spec.md), [risiko & kepatuhan](../01-prd/06-compliance-and-risks.md) | F-21 |
| 8 | Canonical Data Model | [F-06 spec](../03-features/F-06-canonical-metric-store-provenance/spec.md), [data & metrik](../01-prd/04-data-and-metric-requirements.md) | F-06 |
| 9 | MVP / Roadmap | [rencana rilis](../01-prd/07-release-plan-and-success-metrics.md) | Semua |
| 10 | Acceptance Criteria | [acceptance induk](../01-prd/08-acceptance-criteria.md), `AC-xx` per fitur | Semua |
| 11 | Risks & Verification | [risiko & kepatuhan](../01-prd/06-compliance-and-risks.md) | F-03, F-15, F-20, F-21 |
| 12 | Tautan referensi | [risiko & kepatuhan](../01-prd/06-compliance-and-risks.md) | F-21 |

## Acceptance induk ke fitur

| AC induk (PRD §10) | Deskripsi ringkas | Fitur penanggung jawab utama | Fitur pendukung |
|---|---|---|---|
| A01 | Tambah profil tanpa API | F-02 | F-01 |
| A02 | Impor metrik via template CSV/XLSX | F-04 | F-02, F-06 |
| A03 | Hitung ER dengan numerator, denominator, formula, metrik | F-08 | F-06, F-09 |
| A04 | Denominator nol/hilang tidak menghasilkan Infinity/NaN | F-08 | F-07, F-12, F-13 |
| A05 | Dashboard melabeli platform, tanggal, sumber, kesegaran | F-10 | F-07, F-09 |
| A06 | Alasan metrik tidak tersedia terlihat | F-07 | F-06, F-09, F-21 |
| A07 | Perbandingan hanya dengan peringatan bila tidak sebanding | F-12 | F-06, F-08 |
| A08 | Grafik historis memakai snapshot bertanggal, tidak mengarang masa lalu | F-11 | F-06 |
| A09 | Ranking post dapat difilter dan diekspor | F-09 | F-10, F-14 |
| A10 | Total kampanye dan biaya aman untuk nilai hilang/nol | F-13 | F-08 |
| A11 | Error API tidak menghapus metrik valid sebelumnya | F-15 | F-21, F-06 |
| A12 | Token OAuth dapat dicabut, tidak bocor di log klien | F-03 | F-01, F-21 |
| A13 | Laporan membedakan data impor, estimasi, pihak ketiga, API resmi | F-14 | F-06 |
| A14 | ProfPulse Score dapat dijelaskan dan bukan skor platform | F-18 | F-14 |
| A15 | Integrasi API mematuhi ketentuan, scope, kuota, review | F-21 | F-03, F-15 |
| A16 | AI hanya memakai data yang diberikan dan menyitir sumber | F-19 | F-14 |
| A17 | Discovery hanya memakai dataset yang sah | F-20 | F-06, F-12 |
| A18 | Data dapat diekspor dan dihapus, akses mengikuti role | F-01 | F-03, F-04, F-14 |

## Aturan pemeliharaan

- Setiap `FR-xx-nn` harus memiliki minimal satu `AC-xx-nn` di spec fitur yang sama.
- Setiap `AC-xx-nn` harus dapat ditelusuri ke minimal satu skenario `E2E-xx-nn` atau uji otomatis yang disebut di kolom bukti.
- Perubahan lingkup harus lewat [kontrol perubahan](../02-protocol/08-change-control-and-decisions.md), lalu matriks ini diperbarui.
- ID yang sudah pernah dipakai tidak digunakan ulang untuk hal yang berbeda.
