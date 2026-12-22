# Laporan Audit End-to-End Implementasi ProfPulse — 001

> **Lingkup:** Seluruh 21 fitur (`F-01` s.d. `F-21`) pada implementasi Node.js (`node:sqlite` + HTTP API + Web UI).
> **Tanggal:** 2026-12-22
> **Hasil audit:** **LULUS** (setelah perbaikan 2 temuan Critical pada putaran 1).
> **Catatan independensi:** Audit dijalankan oleh agen yang sama dengan pelaksana menggunakan uji otomatis putaran terpisah (unit + E2E HTTP nyata). Belum ada auditor manusia independen.

## 1. Lingkungan & Metode

- Runtime: Node.js `v26.7.0` (`node:sqlite` bawaan, tanpa dependensi eksternal npm).
- Basis data uji: SQLite in-memory dengan skema penuh (`src/db/schema.sql`) dan seed kanonik.
- Uji unit invarian protokol: `tests/unit/protocol.test.js` (9 uji).
- Uji E2E end-to-end seluruh fitur: `tests/e2e/audit.test.js` (server HTTP nyata pada port ephemeral, cookie sesi, RBAC, isolasi workspace, jalur gagal, keamanan).
- Smoke check UI statis: `/`, `/styles.css`, `/app.js`, `/api/health`.

## 2. Daftar Temuan Audit & Penutupan

| ID | Tingkat | Dimensi | Ringkasan | Status | Verifikasi penutupan |
|---|---|---|---|---|---|
| A-101 | Critical | D4, D8 | `withTransaction` gagal saat dipanggil bersarang (`cannot start a transaction within a transaction`) pada `loadDemoDataset` dan `commitCsvImport`. | Ditutup | Diperbaiki dengan SQLite `SAVEPOINT` bertingkat berbasis `WeakMap` di `src/db/database.js`; lulus pada `npm test`. |
| A-102 | Critical | D2, D5 | `compareProfiles` di `src/analytics/compare.js` meneruskan `userId` alih-alih `workspaceId` ke `calculateProfileEr`, menyebabkan HTTP 404. | Ditutup | Parameter diperbaiki menjadi `workspaceId`; lulus pada `npm test`. |
| A-103 | Observation | D6, D11 | Integrasi platform (`F-03`, `F-21`, `F-15`) berjalan dalam mode `contract_mock` karena kredensial/app review developer platform eksternal belum tersedia. | Terbuka (batasan lingkungan) | Mode `live` diblokir oleh compliance gate sampai `compliance_verified = true`. |
| A-104 | Observation | D7 | Uji UI dilakukan via smoke check HTTP (`200 OK` + tipe MIME), belum melalui otomasi browser penuh (Playwright/DevTools). | Terbuka (batasan lingkungan) | Kode UI memakai label semantik, skip link, `aria-live`, fokus terlihat, dan status berbasis teks. |

## 3. Matriks Bukti Per Fitur (`F-01` s.d. `F-21`)

| Fitur | Bukti Utama | Data | Hasil |
|---|---|---|---|
| F-01 Workspace, Onboarding & Roles | Registrasi, login, isolasi lintas workspace (404), undangan & email mismatch (403), RBAC viewer (403), last-owner guard (409), ekspor workspace + token, hapus dengan konfirmasi nama | Fixture / DB nyata | Lulus |
| F-02 Profile Registry | CRUD profil, duplikat handle (409), filter platform/dataset | Fixture / DB nyata | Lulus |
| F-03 Platform Connections & OAuth | Start OAuth, CSRF state mismatch (403), enkripsi AES-256-GCM, token tidak bocor di respons, revoke | Mock / DB nyata | Lulus |
| F-04 Import CSV/XLSX | Preview tanpa commit, isolasi baris invalid, commit atomik, retry idempoten, escape formula injection | Fixture CSV | Lulus (catatan: CSV native; XLSX belum) |
| F-05 Demo Dataset | Seed 3 profil demo, isolasi penuh dari `dataset=real` | Demo sintetis | Lulus |
| F-06 Canonical Metric Store | Validasi nilai, penolakan negatif/NaN/Infinity, missing≠0, konflik antar-sumber terdeteksi tanpa rata-rata, idempotensi, diagnostik (Analyst+) | Fixture / DB nyata | Lulus |
| F-07 Profile Overview | Ringkasan followers, totals, ER, freshness, definisi views platform | Demo / DB nyata | Lulus |
| F-08 ER Calculator | 5 formula bernama, rasio 0–1, denominator 0/null → N/A, reach publik ditolak, partial ditandai, viewer tidak bisa menyimpan (403) | Fixture / Demo | Lulus |
| F-09 Post & Content Analyzer | Ranking, outlier flagging, perbandingan tipe konten, catatan korelasi non-kausal | Demo / DB nyata | Lulus |
| F-10 Performance Dashboard | KPI agregat, top/underperforming posts, freshness summary, penanda `is_demo` | Demo / DB nyata | Lulus |
| F-11 Historical Growth Tracker | Delta absolut/persen, previous 0/missing → N/A, `no_interpolation: true` | Fixture / Demo | Lulus |
| F-12 Comparison & Benchmarking | Compatibility engine (`compatible` / `warning` / `blocked`), demo vs real diblokir, ranking lintas platform diberi peringatan | Fixture / Demo | Lulus |
| F-13 Campaign Workspace | CRUD kampanye, pencampuran demo/real ditolak (400), total biaya per mata uang | Fixture / DB nyata | Lulus |
| F-14 Reports & Export | Snapshot laporan, CSV ter-escape (`'=SUM`), PDF teks yang dapat dicari (`%PDF-1.4`), share link read-only + revoke (404) | Fixture / DB nyata | Lulus |
| F-15 Scheduled Sync & Freshness | Simulasi `rate_limited` tidak menimpa data valid, sync sukses mode `contract_mock`, idempotensi | Mock / DB nyata | Lulus |
| F-16 Alerts | Pembuatan aturan, evaluasi, deduplikasi kejadian harian | Demo / DB nyata | Lulus |
| F-17 Audience Insights | Demografi agregat terotorisasi, sinyal kualitas indikatif tanpa klaim fake follower pasti | Demo / DB nyata | Lulus |
| F-18 ProfPulse Score | Penolakan bobot ≠ 100% (400), syarat minimum data (insufficient_data → skor NULL), label internal | Fixture / Demo | Lulus |
| F-19 AI Insights | Default nonaktif (403), opt-in owner, sitasi grounded lokal, validasi | Demo / DB nyata | Lulus |
| F-20 Creator/KOL Discovery | Pencarian profil workspace dengan filter followers/niche/platform tanpa scraping | Demo / DB nyata | Lulus |
| F-21 Platform Integration Packs | Matriks 9 platform, compliance gate memblokir mode `live` tanpa verifikasi (400) | Fixture / DB nyata | Lulus |

## 4. Hasil Akhir Pengujian

Perintah: `npm test`
- Total: `10` pengujian (`2` suite)
- Lulus: `10`
- Gagal: `0`
- Durasi: `710 ms`

Smoke check HTTP server:
- `/` → `200 text/html; charset=utf-8`
- `/styles.css` → `200 text/css; charset=utf-8`
- `/app.js` → `200 application/javascript; charset=utf-8`
- `/api/health` → `200 application/json; charset=utf-8`

## 5. Batasan yang Harus Diketahui

1. Impor saat ini mendukung CSV native (`.csv`); parser XLSX biner belum ditambahkan agar tetap tanpa dependensi eksternal.
2. Adapter platform eksternal berjalan dalam mode `contract_mock` (bukan API live Meta/YouTube/TikTok/LinkedIn).
3. Mesin AI Insights memakai generator deterministik lokal (`local_grounded_v1`), bukan LLM eksternal.
4. Uji regresi browser visual otomatis belum dijalankan; hanya smoke check HTTP dan verifikasi struktur kode.
