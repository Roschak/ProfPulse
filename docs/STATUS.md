# Status ProfPulse

> **Diperbarui:** 2026-12-22
> **Tahap aktif:** Baseline dokumentasi — selesai, menunggu review pengguna.
> **Implementasi fitur pertama:** Belum dimulai. Jangan mulai sebelum pengguna menulis persetujuan eksplisit untuk melanjutkan.

## Gate utama

| Gate | Status | Bukti / syarat keluar |
|---|---|---|
| G0 — Baseline dokumentasi | **Selesai, menunggu review** | Paket dokumen + [audit baseline](audit/000-dokumentasi-baseline-audit.md) + [laporan baseline](reports/000-dokumentasi-baseline-report.md) |
| G1 — Mulai implementasi F-01 | **Terkunci** | Pengguna membaca laporan baseline dan menyatakan “lanjut” |
| G2 — Implementasi fitur berikutnya | **Terkunci** | Fitur sebelumnya berstatus `Selesai` dan pengguna menyetujui laporan fitur berikutnya dengan kata “lanjut” |

## Ringkasan fitur

Semua fitur berada pada status dokumentasi **Lulus audit dokumen** dan implementasi **Belum dimulai**. Kolom “Gate” berarti gate untuk mulai membangun atau melanjutkan, bukan status fitur.

| Urutan bangun | ID | Fitur | Rilis | Status dokumen | Status implementasi | Audit | Gate |
|---:|---|---|---|---|---|---|---|
| 1 | [F-01](03-features/F-01-workspace-onboarding-roles/spec.md) | Workspace, Onboarding & Roles | MVP | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |
| 2 | [F-02](03-features/F-02-profile-registry/spec.md) | Profile Registry | MVP | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |
| 3 | [F-06](03-features/F-06-canonical-metric-store-provenance/spec.md) | Canonical Metric Store & Provenance | MVP | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |
| 4 | [F-04](03-features/F-04-csv-xlsx-import/spec.md) | Import CSV/XLSX | MVP | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |
| 5 | [F-05](03-features/F-05-demo-dataset/spec.md) | Demo Dataset | MVP | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |
| 6 | [F-07](03-features/F-07-profile-overview-snapshot/spec.md) | Profile Overview & Snapshot | MVP | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |
| 7 | [F-08](03-features/F-08-engagement-rate-calculator/spec.md) | Engagement Rate Calculator | MVP | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |
| 8 | [F-09](03-features/F-09-post-content-analyzer/spec.md) | Post & Content Analyzer | MVP | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |
| 9 | [F-11](03-features/F-11-historical-growth-tracker/spec.md) | Historical Growth Tracker | MVP | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |
| 10 | [F-10](03-features/F-10-performance-dashboard/spec.md) | Performance Dashboard | MVP | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |
| 11 | [F-12](03-features/F-12-comparison-benchmarking/spec.md) | Comparison & Benchmarking | MVP | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |
| 12 | [F-14](03-features/F-14-reports-export/spec.md) | Reports & Export | MVP | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |
| 13 | [F-03](03-features/F-03-platform-connections-oauth/spec.md) | Platform Connections & OAuth | V1 | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |
| 14 | [F-21](03-features/F-21-platform-integration-packs/spec.md) | Platform Integration Packs | V1 | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |
| 15 | [F-15](03-features/F-15-scheduled-sync-freshness/spec.md) | Scheduled Sync & Freshness | V1 | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |
| 16 | [F-16](03-features/F-16-alerts/spec.md) | Alerts | V1 | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |
| 17 | [F-13](03-features/F-13-campaign-workspace/spec.md) | Campaign Workspace | V1 | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |
| 18 | [F-17](03-features/F-17-audience-insights-quality-signals/spec.md) | Audience Insights & Quality Signals | V2 | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |
| 19 | [F-18](03-features/F-18-prof-pulse-score/spec.md) | ProfPulse Score | V2 | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |
| 20 | [F-19](03-features/F-19-ai-insights/spec.md) | AI Insights | V2 | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |
| 21 | [F-20](03-features/F-20-creator-kol-discovery/spec.md) | Creator/KOL Discovery | V3 | Lulus audit dokumen | Belum dimulai | Lulus (dokumen) | Terkunci |

## Yang belum ada

- Kode aplikasi, skema database, kontrak API, dan UI.
- Bukti eksekusi fitur (test run, screenshot, respons API nyata).
- Persetujuan pengguna untuk G1.
- Verifikasi ulang terhadap dokumentasi resmi platform; tautan dan ketentuan di PRD sumber belum diverifikasi ulang pada baseline ini.

## Langkah berikutnya

1. Pengguna membaca [laporan baseline](reports/000-dokumentasi-baseline-report.md).
2. Pengguna memberi keputusan: setujui, minta revisi dokumen, atau ubah lingkup.
3. Jika pengguna menulis **“lanjut”** (atau persetujuan setara), mulai F-01 sesuai [workflow fitur](02-protocol/02-feature-workflow.md): verifikasi kesiapan, pilih/konfirmasi stack bila masih terbuka, implementasi, uji, audit E2E, tulis artefak, lapor, lalu **berhenti**.
