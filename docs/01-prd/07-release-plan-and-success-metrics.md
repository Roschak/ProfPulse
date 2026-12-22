# 7. Rencana Rilis dan Metrik Keberhasilan

## 7.1 Prinsip urutan

- Fitur dibangun **satu per satu** sesuai [workflow fitur](../02-protocol/02-feature-workflow.md).
- Urutan mengikuti dependensi data dan kemampuan, bukan nomor katalog.
- Setiap fitur harus lulus audit, memiliki artefak, dan mendapat acceptance pengguna sebelum fitur berikutnya dimulai.
- Rilis MVP tidak menunggu integrasi API; jalur impor, demo, dan manual harus lebih dulu dapat diuji end-to-end.

## 7.2 Urutan pembangunan

```text
F-01 Workspace, Onboarding & Roles
  └─ F-02 Profile Registry
       └─ F-06 Canonical Metric Store & Provenance
            ├─ F-04 Import CSV/XLSX
            └─ F-05 Demo Dataset
                 └─ F-07 Profile Overview & Snapshot
                      ├─ F-08 Engagement Rate Calculator
                      │    └─ F-09 Post & Content Analyzer
                      ├─ F-11 Historical Growth Tracker
                      │    └─ F-10 Performance Dashboard
                      │         └─ F-12 Comparison & Benchmarking
                      └─ F-14 Reports & Export (profile, date-range, comparison)
                           └─ MVP selesai

V1:
F-03 Platform Connections & OAuth
  └─ F-21 Platform Integration Packs (YouTube → Meta → platform lain yang disetujui)
       └─ F-15 Scheduled Sync & Freshness
            └─ F-16 Alerts
F-13 Campaign Workspace (dapat dimulai setelah F-14; memakai data kanonik)
  └─ perluasan laporan kampanye di F-14

V2:
F-17 Audience Insights & Quality Signals (setelah F-03/F-21)
F-18 ProfPulse Score (setelah F-08/F-09/F-11)
F-19 AI Insights (setelah fitur analitik yang datanya disitir)
Perluasan F-01/F-14: izin lanjutan dan tautan laporan read-only

V3:
F-20 Creator/KOL Discovery (setelah dataset berizin, F-02, F-06, F-12, F-18, F-13)
```

Catatan: F-10 bergantung pada F-11 untuk tren followers; karena itu urutan eksekusi menempatkan F-11 sebelum F-10. F-14 dikerjakan setelah F-12; jenis laporan kampanye ditambahkan saat F-13 selesai.

## 7.3 Tabel rilis dan definisi selesai

| Rilis | Fitur | Definisi selesai rilis |
|---|---|---|
| **MVP** | F-01, F-02, F-06, F-04, F-05, F-07, F-08, F-09, F-11, F-10, F-12, F-14 | Pengguna dapat membuat workspace, menambah profil, mengimpor/memakai demo, melihat overview, menghitung ER dengan aman, meranking post, melihat tren, membandingkan profil dengan peringatan, dan mengekspor laporan yang memuat provenance. Semua acceptance MVP lulus. |
| **V1** | F-03, F-21, F-15, F-16, F-13 | Koneksi resmi yang disetujui dapat diotorisasi, disinkronkan, dipantau kesegarannya, diberi alert, dan dipakai dalam kampanye. Kegagalan API tidak menghapus data valid. |
| **V2** | F-17, F-18, F-19, perluasan share/role | Insight audiens resmi, skor internal yang dapat dijelaskan, ringkasan AI bersitasi, dan akses klien read-only berjalan dengan batas privasi. |
| **V3** | F-20 dan perluasan benchmark/ROI | Discovery hanya atas dataset yang sah, lookalike transparan, shortlist dapat diekspor; tidak ada pelanggaran ketentuan API. |

## 7.4 Milestone dan gate

| Milestone | Isi | Gate keluar |
|---|---|---|
| M0 — Baseline dokumen | Paket dokumen ini | Audit dokumen lulus + pengguna setuju (“lanjut”) |
| M1 — Fondasi data | F-01, F-02, F-06, F-04, F-05 | Semua acceptance fitur lulus; impor + demo E2E terbukti |
| M2 — Analitik inti | F-07, F-08, F-09, F-11, F-10 | Angka konsisten UI/ekspor; semua kasus nol/missing/parsial lulus |
| M3 — Perbandingan & laporan | F-12, F-14 | Peringatan komparabilitas dan provenance laporan terbukti |
| M4 — MVP release | Seluruh M1–M3 | Tidak ada temuan blocker/critical/major; pengguna menyetujui rilis MVP |
| M5 — Integrasi & operasi | F-03, F-21, F-15, F-16, F-13 | Verifikasi ketentuan platform; uji live atau mock berlabel; sync aman |
| M6 — Insight lanjutan | F-17, F-18, F-19 | Label skor/estimasi/AI dan sitasi lulus audit |
| M7 — Discovery | F-20 | Dasar hak penggunaan dataset disetujui; batas kepatuhan lulus |

## 7.5 Ketergantungan dan risiko jadwal

- Ketersediaan akun uji dan persetujuan aplikasi platform (OQ-12, OQ-13) dapat menunda F-03/F-21; MVP tidak diblokir oleh ini.
- Keputusan stack (OQ-01) dan hosting (OQ-03) menghambat F-01 dan wajib dijawab sebelum implementasi.
- Perubahan kebijakan platform dapat memaksa adapter diturunkan statusnya tanpa membatalkan fitur inti.
- Fitur V2/V3 tidak boleh dikerjakan untuk “menghemat waktu” sebelum gate sebelumnya dibuka.

## 7.6 Metrik keberhasilan produk

Metrik diukur setelah fitur terkait tersedia; baseline dan target final ditetapkan bersama pengguna.

| ID | Metrik | Definisi | Target awal (untuk dikonfirmasi) |
|---|---|---|---|
| PM-01 | Time-to-first-analysis | Waktu dari workspace dibuat sampai laporan/analisis pertama disimpan, memakai impor atau demo. | ≤ 10 menit untuk pengguna baru |
| PM-02 | Kelengkapan provenance | Persentase angka yang ditampilkan di laporan yang memiliki sumber dan waktu. | 100% |
| PM-03 | Akurasi formula | Kesesuaian hasil mesin dengan kasus uji acuan (termasuk nol, missing, parsial). | 100% pada test suite |
| PM-04 | Impor berhasil | Persentase unggahan valid yang selesai tanpa intervensi manual. | ≥ 95% untuk file sesuai template |
| PM-05 | Sinkronisasi aman | Persentase kegagalan sync yang tidak mengubah data valid sebelumnya. | 100% |
| PM-06 | Adopsi perbandingan | Persentase workspace aktif yang menyimpan minimal satu perbandingan. | Ditetapkan setelah MVP |
| PM-07 | Laporan yang diekspor | Jumlah laporan yang dihasilkan per workspace aktif per bulan. | Ditetapkan setelah MVP |
| PM-08 | Waktu penyusunan laporan | Waktu dari membuka fitur laporan sampai ekspor selesai. | ≤ 5 menit untuk laporan standar |
| PM-09 | Kepuasan kejelasan data | Survei singkat: pengguna memahami mengapa metrik N/A/hilang. | ≥ 80% setuju |
| PM-10 | Insiden privasi/keamanan | Jumlah insiden yang melibatkan kebocoran token/data. | 0 |

Metrik bukan pengganti audit kualitas. Angka yang tidak diukur tidak dilaporkan seolah sudah tercapai.
