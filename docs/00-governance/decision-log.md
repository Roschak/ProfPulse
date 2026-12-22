# Decision Log

Keputusan di sini berlaku untuk paket dokumentasi dan akan diwariskan ke implementasi. Keputusan teknis baru wajib ditambahkan saat fitur terkait dimulai.

| ID | Tanggal | Keputusan | Alasan | Konsekuensi | Status |
|---|---|---|---|---|---|
| D-001 | 2026-12-22 | PRD sumber tidak diubah; dokumen turunan merujuk dan menerjemahkannya. | Menjaga jejak persetujuan awal dan mencegah perubahan sumber tanpa kontrol. | Perubahan lingkup harus lewat change request. | Diterima |
| D-002 | 2026-12-22 | Baseline dokumentasi memakai 21 fitur, masing-masing `spec.md` dan `artifact.md`. | Memisahkan kebutuhan yang relatif stabil dari catatan aktual pekerjaan. | Katalog, status, dan tautan harus konsisten di 21 folder. | Diterima |
| D-003 | 2026-12-22 | Urutan pembangunan mengikuti dependensi fungsional, bukan nomor fitur. | Nomor fitur mengikuti katalog PRD agar mudah dilacak. | F-06, F-04, dan F-11 dikerjakan lebih awal dari nomornya. | Diterima |
| D-004 | 2026-12-22 | Tidak ada implementasi fitur sebelum pengguna menyetujui laporan baseline. | Pengguna meminta membaca laporan lebih dulu dan memberi kata lanjut. | Gate G1 terkunci; pekerjaan baseline hanya dokumentasi. | Diterima |
| D-005 | 2026-12-22 | Satu fitur harus lulus audit dan acceptance pengguna sebelum fitur berikutnya dibangun. | Mencegah cacat menumpuk dan menjaga ruang review. | Status `Selesai` tidak otomatis diberikan setelah audit teknis lulus. | Diterima |
| D-006 | 2026-12-22 | Nilai hilang dan tidak didukung disimpan sebagai `NULL` beserta status/alasan; nol terukur disimpan sebagai `0`. | Prinsip “no fabricated metrics”. | Semua lapisan data, formula, UI, dan ekspor harus membedakan ketiganya. | Diterima |
| D-007 | 2026-12-22 | Analisis ER memakai snapshot followers yang dipilih secara eksplisit; default adalah snapshot terbaru pada/sebelum akhir periode. | Menghindari pencampuran denominator berbeda dalam satu rata-rata dan membuat hasil dapat direproduksi. | Bila snapshot tidak ada pada/sebelum akhir periode, ER by followers = N/A sampai snapshot dipilih/diimpor. | Diterima |
| D-008 | 2026-12-22 | Setiap perhitungan ER menyimpan versi formula dan cakupan metrik; perubahan definisi membuat versi baru. | Reproduksibilitas dan perbandingan yang jujur. | Laporan lama tetap memakai versi saat dihitung. | Diterima |
| D-009 | 2026-12-22 | Persentase ER/formula disimpan sebagai nilai rasio penuh untuk perhitungan dan diformat saat tampil; tidak pernah `Infinity`/`NaN`. | Konsistensi dan keamanan tampilan. | Pembulatan hanya di lapisan presentasi/ekspor. | Diterima |
| D-010 | 2026-12-22 | Audit baseline bersifat audit dokumen, bukan bukti aplikasi berjalan. | Belum ada kode. | Laporan harus menyebut batas ini secara eksplisit. | Diterima |
| D-011 | 2026-12-22 | Sumber data publik yang dipakai hanya yang diizinkan; tidak ada scraping area terautentikasi atau bypass rate limit. | Kepatuhan platform dan hukum. | Integrasi yang tidak tersedia resmi mengandalkan impor/manual/demo. | Diterima |
| D-012 | 2026-12-22 | Setiap fitur wajib memiliki minimal satu skenario E2E, kasus batas data, dan bukti yang dapat diperiksa. | Mencegah definisi selesai yang hanya berdasarkan “kode sudah ditulis”. | Fitur tanpa bukti tetap berstatus `Siap diaudit` atau `Audit gagal`. | Diterima |

## Format keputusan baru

```text
ID: D-xxx
Tanggal: YYYY-MM-DD
Keputusan: ...
Alasan: ...
Alternatif yang ditolak: ...
Konsekuensi: ...
Dokumen yang diperbarui: ...
```
