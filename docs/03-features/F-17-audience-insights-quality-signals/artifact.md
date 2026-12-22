# Artefak F-17 — Audience Insights & Quality Signals

| Field | Nilai |
|---|---|
| ID | F-17 |
| Fase | V2 |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Auditor | Audit dokumen baseline (putaran 1) |
| Terakhir diperbarui | 2026-12-22 |
| Spec | [spec.md](spec.md) |
| Laporan audit | [audit baseline 000](../../audit/000-dokumentasi-baseline-audit.md) (audit dokumen; audit fitur belum ada) |
| Laporan fitur | [laporan baseline 000](../../reports/000-dokumentasi-baseline-report.md) (laporan fitur belum ada) |
| Status gate | Terkunci — menunggu review pengguna dan persetujuan G1 |

## Ringkasan keadaan

**Fitur ini belum diimplementasikan.** Yang ada hanya dokumentasi: `spec.md` berisi 10 kebutuhan fungsional, 10 acceptance criteria, dan 5 skenario E2E yang telah diperiksa pada audit dokumen baseline. Tidak ada kode aplikasi, skema database, endpoint, UI, atau bukti eksekusi fitur yang dibuat.

## Yang sudah dikerjakan

| Tanggal | Pekerjaan | Bukti |
|---|---|---|
| 2026-12-22 | Menulis spesifikasi fitur F-17: tujuan, lingkup, matriks peran, 10 FR/AC, alur, data, aturan, keadaan UI, keamanan, observabilitas, rencana uji E2E, kasus batas, risiko, dan pertanyaan terbuka. | [spec.md](spec.md) |
| 2026-12-22 | Membuat artefak fitur yang mencatat status nyata: dokumen selesai, implementasi belum dimulai, bukti eksekusi belum ada. | [artifact.md](artifact.md) |
| 2026-12-22 | Memeriksa dokumen pada audit baseline: kelengkapan bagian, ID FR/AC/E2E, rencana bukti AC, tautan, status, placeholder, dan tidak adanya klaim implementasi. | [audit baseline 000](../../audit/000-dokumentasi-baseline-audit.md) |

## Yang belum dikerjakan

- Implementasi kode untuk seluruh 10 FR (FR-17-01 s.d. FR-17-10): domain/logika bisnis, skema database/migrasi, kontrak API, dan antarmuka pengguna.
- Seluruh uji otomatis `AT-17-01` s.d. `AT-17-10` dan eksekusi skenario E2E yang direncanakan; belum ada hasil uji yang dapat dilampirkan.
- Bukti nonfungsional: otorisasi server, isolasi workspace, penanganan error, aksesibilitas, performa, dan observabilitas sesuai spec.
- Audit end-to-end implementasi, laporan audit fitur, laporan fitur, dan acceptance pengguna. Ketiganya baru dibuat setelah implementasi tersedia.
- Penyelesaian pertanyaan terbuka: Konfirmasi ambang default flag, izin Viewer terhadap ringkasan audiens, dan apakah data impor audiens diterima pada V2.
- Prasyarat fase V2: dependensi (F-03, F-21, F-06, F-07 (dan F-11 untuk baseline)) harus selesai dan teruji lebih dahulu.

## Bukti verifikasi

| ID | Skenario | Data (live/mock/fixture/demo) | Lingkungan | Hasil | Bukti |
|---|---|---|---|---|---|
| VER-DOC | Audit dokumen baseline fitur | Dokumen (bukan data aplikasi) | Lokal, Node.js; tanpa aplikasi berjalan | Diperiksa pada audit baseline; lihat laporan audit | `node docs/tools/verify-docs.mjs`; [laporan audit 000](../../audit/000-dokumentasi-baseline-audit.md) |
| E2E-17-01 s.d. E2E-17-05 | Seluruh skenario E2E pada spec | Belum ada — hanya rencana | Belum tersedia | Belum dijalankan | [spec.md §13](spec.md) |
| AT-17-01 s.d. AT-17-10 | Seluruh uji otomatis per AC | Belum ada — hanya rencana | Belum tersedia | Belum dijalankan | [spec.md §12](spec.md) |

## Temuan audit

Tidak ada temuan spesifik fitur ini. Temuan audit baseline yang bersifat lintas dokumen tercatat di [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md).

## Keputusan dan penyimpangan

Belum ada keputusan implementasi baru atau penyimpangan dari spec. Keputusan tingkat paket tercatat di [decision log](../../00-governance/decision-log.md) (D-001 s.d. D-012).

## Risiko dan batasan

- Sinyal kualitas dapat disalahartikan sebagai tuduhan; bahasa dan pelatihan pengguna wajib.
- Data demografi sensitif; akses dan retensi harus ketat dan tidak masuk ekspor tak berizin.
- Ambang tetap dapat menghasilkan false positive; label keyakinan dan bukti harus jelas.
- Seluruh isi fitur masih berupa rencana; risiko implementasi belum dapat divalidasi tanpa kode dan bukti eksekusi.
- Status “Lulus audit dokumen” hanya berlaku untuk kualitas dokumen, bukan kesiapan atau kelulusan aplikasi.

## Gate berikutnya

- **Gate saat ini:** G1 (memulai implementasi F-01) dan G2 (fitur berikutnya) **terkunci**.
- **Syarat membuka:** pengguna membaca [laporan baseline](../../reports/000-dokumentasi-baseline-report.md), menyetujui paket dokumen, lalu menulis “lanjut”; setiap fitur berikutnya baru dimulai setelah fitur sebelumnya berstatus `Selesai` dan pengguna menyetujui laporan fitur sebelumnya.
- **Pemutus:** pengguna (pemilik produk).

Kembali ke [katalog fitur](../README.md) · [spec.md](spec.md) · [status](../../STATUS.md).
