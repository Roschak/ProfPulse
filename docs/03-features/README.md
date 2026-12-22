# Katalog Fitur ProfPulse

> **Status:** 21 spesifikasi fitur telah lulus **audit dokumen** baseline. **Implementasi aplikasi belum dimulai.**
> **Tanggal:** 2026-12-22 · **Gate G1:** terkunci sampai pengguna membaca laporan baseline dan menulis “lanjut”.

Setiap fitur memiliki folder sendiri berisi `spec.md` (kebutuhan yang mengikat saat implementasi) dan `artifact.md` (catatan aktual: apa yang sudah dan belum dikerjakan). Status tidak berubah menjadi `Selesai` sebelum implementasi lulus audit dan diterima pengguna.

## Ringkasan

| Jumlah fitur | Total FR | Total AC | Total E2E | Tahap |
|---|---|---|---|---|
| 21 | 222 | 222 | 120 | Baseline dokumentasi — implementasi belum dimulai |

## Cara membaca

1. Mulai dari [laporan baseline](../reports/000-dokumentasi-baseline-report.md) dan [status](../STATUS.md).
2. Untuk memahami aturan bersama, baca [PRD rinci](../01-prd/README.md) dan [protokol kerja](../02-protocol/README.md).
3. Buka fitur sesuai urutan bangun di bawah; baca `spec.md` sebelum `artifact.md`.

## Daftar fitur menurut urutan bangun

| Urutan | ID | Fitur | Rilis | Dokumen | Dependensi | Cakupan uji |
|---|---|---|---|---|---|---|
| 1 | [F-01](F-01-workspace-onboarding-roles/spec.md) | Workspace, Onboarding & Roles | MVP | [spec](F-01-workspace-onboarding-roles/spec.md) · [artefak](F-01-workspace-onboarding-roles/artifact.md) | Tidak ada (fitur pertama) | 11 FR / 6 E2E |
| 2 | [F-02](F-02-profile-registry/spec.md) | Profile Registry | MVP | [spec](F-02-profile-registry/spec.md) · [artefak](F-02-profile-registry/artifact.md) | F-01 | 10 FR / 5 E2E |
| 3 | [F-06](F-06-canonical-metric-store-provenance/spec.md) | Canonical Metric Store & Provenance | MVP | [spec](F-06-canonical-metric-store-provenance/spec.md) · [artefak](F-06-canonical-metric-store-provenance/artifact.md) | F-01, F-02 | 12 FR / 7 E2E |
| 4 | [F-04](F-04-csv-xlsx-import/spec.md) | Import CSV/XLSX | MVP | [spec](F-04-csv-xlsx-import/spec.md) · [artefak](F-04-csv-xlsx-import/artifact.md) | F-02, F-06 | 12 FR / 6 E2E |
| 5 | [F-05](F-05-demo-dataset/spec.md) | Demo Dataset | MVP | [spec](F-05-demo-dataset/spec.md) · [artefak](F-05-demo-dataset/artifact.md) | F-02, F-06 | 10 FR / 6 E2E |
| 6 | [F-07](F-07-profile-overview-snapshot/spec.md) | Profile Overview & Snapshot | MVP | [spec](F-07-profile-overview-snapshot/spec.md) · [artefak](F-07-profile-overview-snapshot/artifact.md) | F-06 (dan data dari F-04/F-05; F-01/F-02) | 11 FR / 7 E2E |
| 7 | [F-08](F-08-engagement-rate-calculator/spec.md) | Engagement Rate Calculator | MVP | [spec](F-08-engagement-rate-calculator/spec.md) · [artefak](F-08-engagement-rate-calculator/artifact.md) | F-06 | 11 FR / 6 E2E |
| 8 | [F-09](F-09-post-content-analyzer/spec.md) | Post & Content Analyzer | MVP | [spec](F-09-post-content-analyzer/spec.md) · [artefak](F-09-post-content-analyzer/artifact.md) | F-06, F-08 | 11 FR / 5 E2E |
| 9 | [F-11](F-11-historical-growth-tracker/spec.md) | Historical Growth Tracker | MVP | [spec](F-11-historical-growth-tracker/spec.md) · [artefak](F-11-historical-growth-tracker/artifact.md) | F-06 (dan F-02) | 9 FR / 5 E2E |
| 10 | [F-10](F-10-performance-dashboard/spec.md) | Performance Dashboard | MVP | [spec](F-10-performance-dashboard/spec.md) · [artefak](F-10-performance-dashboard/artifact.md) | F-07, F-08, F-09, F-11 (dan F-06) | 10 FR / 6 E2E |
| 11 | [F-12](F-12-comparison-benchmarking/spec.md) | Comparison & Benchmarking | MVP | [spec](F-12-comparison-benchmarking/spec.md) · [artefak](F-12-comparison-benchmarking/artifact.md) | F-06, F-08, F-11 (dan F-02) | 10 FR / 6 E2E |
| 12 | [F-14](F-14-reports-export/spec.md) | Reports & Export | MVP (share link: V2) | [spec](F-14-reports-export/spec.md) · [artefak](F-14-reports-export/artifact.md) | F-07, F-08, F-09, F-10, F-11, F-12 (laporan kampanye setelah F-13) | 11 FR / 5 E2E |
| 13 | [F-03](F-03-platform-connections-oauth/spec.md) | Platform Connections & OAuth | V1 | [spec](F-03-platform-connections-oauth/spec.md) · [artefak](F-03-platform-connections-oauth/artifact.md) | F-01, F-02, F-06 (dan capability catalog dari F-21 untuk daftar provider aktif) | 10 FR / 6 E2E |
| 14 | [F-21](F-21-platform-integration-packs/spec.md) | Platform Integration Packs | V1 (bertahap sesuai persetujuan) | [spec](F-21-platform-integration-packs/spec.md) · [artefak](F-21-platform-integration-packs/artifact.md) | F-03, F-06, F-02 | 11 FR / 5 E2E |
| 15 | [F-15](F-15-scheduled-sync-freshness/spec.md) | Scheduled Sync & Freshness | V1 | [spec](F-15-scheduled-sync-freshness/spec.md) · [artefak](F-15-scheduled-sync-freshness/artifact.md) | F-03, F-21, F-06 | 11 FR / 6 E2E |
| 16 | [F-16](F-16-alerts/spec.md) | Alerts | V1 | [spec](F-16-alerts/spec.md) · [artefak](F-16-alerts/artifact.md) | F-08, F-11, F-15, F-06 | 10 FR / 6 E2E |
| 17 | [F-13](F-13-campaign-workspace/spec.md) | Campaign Workspace | V1 | [spec](F-13-campaign-workspace/spec.md) · [artefak](F-13-campaign-workspace/artifact.md) | F-02, F-06, F-07, F-08, F-09, F-14 (untuk laporan kampanye) | 11 FR / 6 E2E |
| 18 | [F-17](F-17-audience-insights-quality-signals/spec.md) | Audience Insights & Quality Signals | V2 | [spec](F-17-audience-insights-quality-signals/spec.md) · [artefak](F-17-audience-insights-quality-signals/artifact.md) | F-03, F-21, F-06, F-07 (dan F-11 untuk baseline) | 10 FR / 5 E2E |
| 19 | [F-18](F-18-prof-pulse-score/spec.md) | ProfPulse Score | V2 | [spec](F-18-prof-pulse-score/spec.md) · [artefak](F-18-prof-pulse-score/artifact.md) | F-06, F-08, F-09, F-11 | 10 FR / 5 E2E |
| 20 | [F-19](F-19-ai-insights/spec.md) | AI Insights | V2 | [spec](F-19-ai-insights/spec.md) · [artefak](F-19-ai-insights/artifact.md) | F-07, F-08, F-09, F-10, F-11, F-12, F-13, F-14, F-17 (opsional) | 11 FR / 6 E2E |
| 21 | [F-20](F-20-creator-kol-discovery/spec.md) | Creator/KOL Discovery | V3 | [spec](F-20-creator-kol-discovery/spec.md) · [artefak](F-20-creator-kol-discovery/artifact.md) | F-02, F-06, F-08, F-12, F-18 (opsional), F-13, F-14 | 10 FR / 5 E2E |

## Ringkasan artefak

| ID | Status dokumen | Status implementasi | Yang sudah | Yang belum |
|---|---|---|---|---|
| [F-01](F-01-workspace-onboarding-roles/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |
| [F-02](F-02-profile-registry/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |
| [F-06](F-06-canonical-metric-store-provenance/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |
| [F-04](F-04-csv-xlsx-import/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |
| [F-05](F-05-demo-dataset/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |
| [F-07](F-07-profile-overview-snapshot/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |
| [F-08](F-08-engagement-rate-calculator/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |
| [F-09](F-09-post-content-analyzer/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |
| [F-11](F-11-historical-growth-tracker/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |
| [F-10](F-10-performance-dashboard/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |
| [F-12](F-12-comparison-benchmarking/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |
| [F-14](F-14-reports-export/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |
| [F-03](F-03-platform-connections-oauth/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |
| [F-21](F-21-platform-integration-packs/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |
| [F-15](F-15-scheduled-sync-freshness/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |
| [F-16](F-16-alerts/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |
| [F-13](F-13-campaign-workspace/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |
| [F-17](F-17-audience-insights-quality-signals/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |
| [F-18](F-18-prof-pulse-score/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |
| [F-19](F-19-ai-insights/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |
| [F-20](F-20-creator-kol-discovery/artifact.md) | Lulus audit dokumen | Belum dimulai | Spec dan artefak | Implementasi, uji, audit fitur, acceptance |

## Aturan yang berlaku untuk semua fitur

- Urutan bangun mengikuti dependensi, bukan nomor fitur: F-01 → F-02 → F-06 → F-04 → F-05 → F-07 → F-08 → F-09 → F-11 → F-10 → F-12 → F-14 → F-03 → F-21 → F-15 → F-16 → F-13 → F-17 → F-18 → F-19 → F-20.
- Satu fitur harus lulus audit end-to-end dan acceptance pengguna sebelum fitur berikutnya dimulai; pekerjaan berhenti setelah laporan fitur dikirim.
- Missing/unsupported = `NULL` + status/alasan; nol terukur = `0`; tidak ada `Infinity`/`NaN`.
- Data demo wajib terisolasi dan berlabel `demo`; tidak boleh dicampur dengan data nyata.
- Audit baseline hanya audit dokumen. Tidak ada fitur aplikasi yang diklaim berjalan.

Kembali ke [dokumentasi utama](../README.md) · [status](../STATUS.md) · [laporan baseline](../reports/000-dokumentasi-baseline-report.md).
