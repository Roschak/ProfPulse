# F-14 — Reports & Export

| Field | Nilai |
|---|---|
| ID | F-14 |
| Fase | MVP (share link: V2) |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Sumber PRD | §5.13, §6.8, §10 (A05, A09, A10, A13, A14) |
| Dependensi | F-07, F-08, F-09, F-10, F-11, F-12 (laporan kampanye setelah F-13) |
| Dibutuhkan oleh | F-13 (laporan kampanye), F-18, F-19, F-20 |
| Urutan bangun | 12 |
| Terakhir diperbarui | 2026-12-22 |

Dokumen terkait: [katalog fitur](../README.md) · [status](../../STATUS.md) · [PRD data & metrik](../../01-prd/04-data-and-metric-requirements.md) · [protokol provenance & metrik](../../02-protocol/05-data-provenance-and-metric-protocol.md) · [glosarium](../../00-governance/glossary.md) · [decision log](../../00-governance/decision-log.md) · [PRD sumber](../../../ProfPulse_Master_Feature_PRD.md).

## 1. Tujuan dan hasil pengguna

**Tujuan.** Mengubah analisis menjadi laporan yang dapat dibagikan dan diaudit: PDF untuk ringkasan visual, CSV/XLSX untuk data dan perhitungan, dengan pilihan subjek, periode, formula, serta footer provenance, definisi, dan catatan data hilang. Laporan harus konsisten dengan angka di layar, membedakan sumber data, tidak mencampur demo dengan data nyata, dan tidak menghilangkan peringatan penting saat diekspor.

**Hasil yang diharapkan:**

- Pengguna dapat membuat laporan profil, ringkasan rentang tanggal, perbandingan, dan (setelah F-13) laporan kampanye dalam PDF/CSV/XLSX.
- Setiap laporan memuat data cutoff, filter, versi formula, sumber, kesegaran, dan batasan; data hilang ditampilkan sebagai N/A, bukan dihapus diam-diam.
- File dihasilkan aman, dapat diunduh berizin, dan kedaluwarsa sesuai kebijakan.

## 2. Lingkup

**Termasuk:**

- Jenis laporan: `profile_overview`, `date_range_summary`, `comparison`, `campaign_summary` (setelah F-13 selesai), dan ekspor tabel post terfilter dari F-09.
- Pratinjau laporan sebelum ekspor, pemilihan subjek/periode/formula/dataset.
- PDF dengan ringkasan, grafik, tabel pendukung, definisi formula, provenance, kesegaran, dan catatan keterbatasan.
- CSV/XLSX dengan data yang sama seperti tampilan + kolom provenance/status/alasan.
- Job ekspor asinkron, unduhan aman, retensi file.

**Tidak termasuk:**

- Tautan laporan read-only untuk klien eksternal dan kontrol berbagi lanjutan (V2); baseline hanya unduhan oleh anggota berizin.
- Editor template laporan, white-label, dan penjadwalan pengiriman laporan otomatis.
- Tanda tangan digital dan sertifikasilaporan keuangan.
- Menggabungkan data lintas workspace.

## 3. Aktor, izin, dan matriks akses

| Aksi | Owner | Admin | Analyst | Viewer | Catatan |
|---|---|---|---|---|---|
| Melihat pratinjau laporan | Ya | Ya | Ya | Ya (laporan yang tersedia untuknya) | Viewer hanya baca. |
| Membuat/menghasilkan laporan dan ekspor | Ya | Ya | Ya | Tidak | Analyst+; job mencatat pembuat. |
| Mengunduh laporan | Ya | Ya | Ya | Ya (hanya jika diizinkan workspace) | Tautan unduhan terikat sesi/izin; baseline tanpa tautan publik. |
| Menghapus laporan tersimpan | Ya | Ya | Tidak | Tidak | File dan metadata dihapus; audit event dipertahankan. |

Izin di atas adalah syarat produk; penolakan wajib terjadi di server, bukan hanya dengan menyembunyikan kontrol UI.

## 4. Kebutuhan fungsional

Semua kebutuhan di bawah ini berprioritas **Wajib** untuk fase yang dinyatakan, kecuali bila sebuah kebutuhan secara eksplisit menyebut ketergantungan pada fitur lain. ID kebutuhan tidak boleh dipakai ulang untuk hal yang berbeda.

| ID | Kebutuhan | Prioritas | Jenis | AC |
|---|---|---|---|---|
| FR-14-01 | Sistem menyediakan jenis laporan `profile_overview` (satu profil, periode, formula), `date_range_summary` (banyak profil/platform dalam rentang), `comparison` (perbandingan tersimpan dengan peringatan komparabilitas), dan `campaign_summary` setelah F-13 tersedia; jenis yang belum didukung tidak ditampilkan sebagai tersedia. | Wajib | Fungsional | AC-14-01 |
| FR-14-02 | Pengguna memilih subjek, periode, formula/versi, dataset, dan jenis laporan; sistem menampilkan pratinjau yang memuat daftar bagian, filter efektif, `data_cutoff`, dan peringatan (parsial, stale, demo, komparabilitas) sebelum laporan dibuat. Tidak ada file final yang dibuat sebelum pengguna mengonfirmasi. | Wajib | Fungsional | AC-14-02 |
| FR-14-03 | Laporan PDF memuat judul, subjek, periode, `data_cutoff`, ringkasan KPI, grafik yang relevan dengan tabel/teks pendukung, definisi formula yang dipakai, daftar metrik yang hilang/parsial, sumber dan waktu data, label demo bila ada, serta footer halaman; teks harus dapat dicari (bukan hanya gambar). | Wajib | Fungsional | AC-14-03 |
| FR-14-04 | Ekspor CSV/XLSX untuk tabel/data memuat kolom nilai, status nilai, alasan, sumber, cakupan, waktu, dan versi formula; nilai mentah tidak dibulatkan diam-diam. Sel yang diawali `=`, `+`, `-`, atau `@` di-escape agar tidak dieksekusi sebagai formula; encoding UTF-8 dengan header jelas. | Wajib | Keamanan | AC-14-04 |
| FR-14-05 | Laporan dan ekspor membedakan `official_api`, `third_party_api`, `public_data`, `user_import`, `demo`, serta nilai `estimated`/parsial; ringkasan sumber ditampilkan per bagian. Data demo tidak dicampur dengan data nyata dalam satu total laporan. | Wajib | Data | AC-14-05 |
| FR-14-06 | Setiap laporan menyimpan parameter, `data_cutoff`, versi formula, dataset, pembuat, dan waktu pembuatan; menghasilkan ulang laporan dengan data dan parameter yang sama (pada cutoff yang sama) menghasilkan angka yang sama. Bila data sumber berubah setelah cutoff, laporan lama tetap menampilkan cutoff lamanya. | Wajib | Data | AC-14-06 |
| FR-14-07 | Pembuatan laporan berjalan sebagai job asinkron dengan status (`queued`, `processing`, `completed`, `failed`, `expired`), progres yang dapat dilihat, dan retry idempoten; kegagalan tidak menghasilkan file setengah jadi dan tidak mengubah data sumber. File final disimpan di storage privat dengan nama acak dan masa berlaku. | Wajib | Kegagalan | AC-14-07 |
| FR-14-08 | Unduhan file memerlukan sesi dan izin workspace; tautan unduhan memakai token acak berumur pendek yang tidak dapat ditebak dan tidak dapat diakses setelah kedaluwarsa atau laporan dihapus. Pengguna tanpa izin menerima penolakan tanpa detail laporan. | Wajib | Keamanan | AC-14-08 |
| FR-14-09 | Pengguna berizin dapat menghapus laporan tersimpan; file dan metadata terkait dihapus atau ditandai terhapus, tautan unduhan tidak berlaku, dan audit event penghapusan dicatat. Kebijakan retensi default menghapus file otomatis setelah periode yang disetujui. | Wajib | Keamanan | AC-14-09 |
| FR-14-10 | Viewer dapat melihat dan mengunduh laporan yang tersedia untuknya di workspace (baseline: laporan yang dibuat anggota workspace dan tidak dibatasi), tetapi tidak dapat membuat, menghapus, atau mengubah parameter laporan; percobaan langsung ditolak di server. | Wajib | Keamanan | AC-14-10 |
| FR-14-11 | Halaman laporan menampilkan keadaan kosong, job berjalan, sukses, gagal, kedaluwarsa, dan demo; grafik pratinjau memiliki tabel/teks alternatif dan peringatan komparabilitas/parsial tidak hanya disampaikan lewat warna. | Wajib | Aksesibilitas | AC-14-11 |

## 5. Alur pengguna

### 5.1 Alur utama

1. Analyst memilih jenis laporan, subjek, periode, formula, dan dataset.
2. Pratinjau menampilkan bagian, filter efektif, peringatan, dan data cutoff.
3. Pengguna mengonfirmasi → job ekspor dibuat → status dipantau.
4. Setelah selesai, pengguna mengunduh PDF/CSV/XLSX; laporan tersimpan di daftar dengan cutoff dan masa berlaku.

### 5.2 Alur alternatif dan gagal

- Data tidak cukup → pratinjau menampilkan N/A dan peringatan; laporan tetap dapat dibuat dengan keterbatasan itu, atau pengguna membatalkan.
- Data demo → laporan diberi label demo di setiap bagian; tidak digabung dengan nyata.
- Job gagal → pesan dan opsi coba lagi; tidak ada file sebagian.
- Laporan kedaluwarsa → tidak dapat diunduh; pengguna dapat membuat ulang dengan cutoff baru.

## 6. Data dan kontrak

- `Report`: `id`, `workspace_id`, `type`, `params_json` (subjek, periode, formula_key/version, dataset, filters), `data_cutoff`, `status`, `generated_by`, `generated_at`, `file_refs[]` (PDF, CSV, XLSX), `expires_at`, `deleted_at`.
- `ReportJob`: `id`, `report_id`, `status`, `progress`, `error_code`, `attempt`, `started_at`, `finished_at`.
- `DownloadToken`: `id`, `report_id`, `token_hash`, `expires_at`, `used_at`, `revoked_at` (bila tautan tidak langsung memakai sesi).
- PDF/CSV/XLSX dibangun dari read model yang sama dengan UI; tidak ada query angka terpisah.

Kontrak data mengikuti aturan kanonik di [PRD data & metrik §4–§6](../../01-prd/04-data-and-metric-requirements.md): nilai hilang atau tidak didukung disimpan sebagai `NULL` dengan status/alasan, nol terukur disimpan sebagai `0`, setiap rekaman membawa provenance, dan data demo tidak dicampur dengan data nyata. Implementasi wajib menetapkan skema, tipe, indeks, dan constraint yang mewujudkan aturan ini sebelum endpoint atau UI dianggap selesai.

## 7. Aturan bisnis dan formula

- Angka laporan harus identik dengan layar untuk filter, formula, snapshot, dan dataset yang sama; perbedaan hanya boleh pada pembulatan tampilan yang mengikuti formatter yang sama.
- `data_cutoff` = waktu ketika data dibaca untuk laporan; semua angka memakai snapshot dengan `captured_at <= data_cutoff` (kecuali laporan memang memilih snapshot lebih tua yang dicatat).
- Laporan tidak boleh menghilangkan peringatan blocked/warning komparabilitas, status parsial, stale, atau label demo.
- Persentase pada laporan disertai definisi formula dan denominator; CPE/CPV kampanye disertai mata uang.
- Default retensi file laporan mengikuti OQ-04; sampai diputuskan, file disimpan sampai dihapus pengguna atau batas teknis yang diumumkan.

Setiap formula yang menghasilkan angka wajib menyimpan `formula_key`, versi, input, cakupan metrik, dan status hasil (`value`, `partial`, `not_available`). Pembulatan hanya dilakukan pada lapisan tampilan/ekspor; perhitungan memakai nilai penuh. Tidak ada `Infinity`, `NaN`, atau nilai pengganti untuk data yang hilang.

## 8. Keadaan UI, error, dan aksesibilitas

| Keadaan / aspek | Perilaku wajib |
|---|---|
| Loading | Job progress dengan tahapan; tombol unduh nonaktif sampai selesai. |
| Kosong | Belum ada laporan: tampilkan jenis yang tersedia dan tautan ke fitur analitik. |
| Pratinjau | Menampilkan bagian, filter efektif, peringatan, dan cutoff sebelum konfirmasi. |
| Error | Error job dengan alasan yang dapat dibaca; tidak ada file sebagian. |
| Aksesibilitas | Pratinjau grafik punya tabel alternatif; peringatan terbaca screen reader; kontrol keyboard penuh. |

Keadaan tanpa izin memakai pesan penolakan yang tidak membocorkan data. Semua status penting disampaikan dengan teks atau ikon, bukan warna saja.

## 9. Keamanan, privasi, dan kepatuhan

- File laporan berada di storage privat, tidak dapat diakses lewat URL publik tebakan; token unduhan di-hash.
- Konten caption/tag pengguna di-escape dalam PDF dan sel spreadsheet.
- Ekspor tidak memuat token, ID sesi, atau field internal yang tidak perlu.
- Semua operasi memeriksa workspace, role, dan masa berlaku.

Kontrol wajib mengikuti [protokol keamanan, privasi, dan kepatuhan](../../02-protocol/06-security-privacy-compliance-protocol.md), termasuk pemeriksaan otorisasi di server, isolasi workspace/dataset, dan larangan mencatat token atau data sensitif di log.

## 10. Observabilitas dan audit

- Audit event: `report.requested`, `report.generated`, `report.downloaded`, `report.deleted`, `report.failed`, `report.expired`; metadata tanpa isi laporan.
- Log job: report_id, tipe, durasi, ukuran file, kode error; tanpa nilai bisnis sensitif.

Log dan audit event tidak boleh memuat token, payload mentah yang sensitif, atau data pribadi yang tidak diperlukan. ID korelasi (workspace, profil, pekerjaan, atau perhitungan) dipakai agar kejadian dapat ditelusuri.

## 11. Dependensi dan asumsi

- **Dependensi:** F-07, F-08, F-09, F-10, F-11, F-12 (laporan kampanye setelah F-13).
- **Dibutuhkan oleh:** F-13 (laporan kampanye), F-18, F-19, F-20.
- **Urutan bangun:** 12 dari 21. Fitur ini tidak boleh dimulai sebelum dependensi yang relevan berstatus `Selesai` dan pengguna memberi persetujuan eksplisit.
- **Asumsi dan keputusan terkait:**
  - Format PDF dan pustaka pembuatnya dipilih saat implementasi (OQ-05); PDF harus berbasis teks, bukan sekadar screenshot halaman.
  - Tautan read-only untuk klien eksternal adalah V2 dan tidak diuji sebagai bagian MVP; baseline unduhan hanya untuk anggota workspace.
  - Laporan kampanye baru diaktifkan setelah F-13 selesai dan diuji; F-14 tetap dapat selesai sebelum F-13 dengan tiga jenis laporan MVP.

## 12. Acceptance criteria

| ID | Given / When / Then | FR | Jenis | Rencana bukti |
|---|---|---|---|---|
| AC-14-01 | **Given** fitur F-13 belum selesai, **when** pengguna membuka pemilih jenis laporan, **then** `campaign_summary` tidak tersedia dengan penjelasan; setelah F-13 selesai dan teruji, jenis itu muncul dan berfungsi. | FR-14-01 | Fungsional | E2E-14-01, AT-14-01 |
| AC-14-02 | **Given** pengguna memilih profil, periode, dan formula lalu membuka pratinjau, **then** pratinjau menampilkan bagian dan peringatan; **when** pengguna menutup tanpa konfirmasi, **then** tidak ada job ekspor yang dibuat. | FR-14-02 | Fungsional | E2E-14-01, AT-14-02 |
| AC-14-03 | **Given** laporan PDF profil dengan data parsial, **when** file dibuka, **then** teks dapat dicari, KPI dan grafik sesuai layar, definisi formula dan catatan parsial tercantum, dan footer memuat `data_cutoff` serta sumber. | FR-14-03 | Fungsional | E2E-14-01, AT-14-03 |
| AC-14-04 | **Given** ekspor berisi caption `=HYPERLINK("http://evil")`, **when** file XLSX/CSV dibuka, **then** sel tersimpan sebagai teks ter-escape dan tidak dieksekusi; **then** kolom status/alasan/sumber/versi formula ada di file. | FR-14-04 | Keamanan | E2E-14-02, AT-14-04 |
| AC-14-05 | **Given** laporan date-range yang memuat data impor dan API (mock) dengan satu profil demo, **when** pratinjau/PDF diperiksa, **then** sumber dibedakan per bagian dan data demo dipisahkan atau ditolak dari total gabungan; laporan tidak menjumlahkan demo+nyata. | FR-14-05 | Data | E2E-14-01, E2E-14-03, AT-14-05 |
| AC-14-06 | **Given** laporan dibuat pada cutoff T, **when** data baru masuk setelah T lalu laporan lama dibuka/diunduh ulang, **then** isi dan angkanya tetap mengacu cutoff T; membuat laporan baru menampilkan cutoff baru dan ditandai berbeda. | FR-14-06 | Data | E2E-14-01, AT-14-06 |
| AC-14-07 | **Given** job laporan gagal di tengah, **when** status dibuka, **then** status `failed` dengan alasan yang dapat dibaca, tidak ada file untuk diunduh, dan data sumber utuh; **when** job yang sama di-retry, **then** tidak ada duplikasi laporan final. | FR-14-07 | Kegagalan | E2E-14-04, AT-14-07 |
| AC-14-08 | **Given** tautan unduhan laporan, **when** diakses tanpa sesi, dari workspace lain, atau setelah kedaluwarsa, **then** akses ditolak dan tidak ada isi file yang terkirim. | FR-14-08 | Keamanan | E2E-14-05, AT-14-08 |
| AC-14-09 | **Given** laporan tersimpan, **when** Analyst/Admin menghapusnya, **then** laporan hilang dari daftar, unduhan gagal, file fisik tidak dapat diakses, dan audit event tercatat. | FR-14-09 | Keamanan | E2E-14-05, AT-14-09 |
| AC-14-10 | **Given** sesi Viewer, **when** membuka halaman laporan dan mengunduh laporan yang ada, **then** akses baca diizinkan; **when** memanggil endpoint buat/hapus, **then** ditolak 403. | FR-14-10 | Keamanan | E2E-14-05, AT-14-10 |
| AC-14-11 | **Given** laporan perbandingan berstatus blocked, **when** pratinjau/PDF ditampilkan, **then** peringatan blocked tertulis jelas dan tidak ada ranking gabungan; navigasi keyboard mencapai kontrol pilih jenis, pratinjau, dan unduh. | FR-14-11 | Aksesibilitas | AT-14-11 |

Setiap `AC-14-nn` wajib memiliki uji otomatis `AT-14-nn` yang lulus saat implementasi dan, bila dirujuk, skenario E2E terkait. Kolom “Rencana bukti” adalah rencana verifikasi, bukan bukti yang sudah dijalankan.

## 13. Rencana uji end-to-end

| ID | Skenario | Data | Langkah | Hasil yang diharapkan | AC |
|---|---|---|---|---|---|
| E2E-14-01 | Laporan profil PDF | Profil dengan data impor lengkap dan satu metrik missing | Pilih profile_overview → pratinjau → konfirmasi → tunggu job → unduh PDF. | PDF memuat KPI, definisi formula, status missing, sumber, cutoff, footer; angka sama dengan layar; teks dapat dicari. | AC-14-01, AC-14-02, AC-14-03, AC-14-05, AC-14-06 |
| E2E-14-02 | Ekspor tabel aman | Post dengan caption `=HYPERLINK(...)` | Ekspor CSV/XLSX → buka file. | Formula tidak dieksekusi; kolom status/alasan/sumber/waktu/versi formula ada; nilai mentah utuh. | AC-14-04 |
| E2E-14-03 | Data demo dan campuran | Workspace dengan data demo dan impor | Coba buat laporan gabungan; buat laporan demo. | Gabungan ditolak/dipisah; laporan demo berlabel demo di semua bagian. | AC-14-05 |
| E2E-14-04 | Job gagal dan retry | Simulasi kegagalan pembuatan PDF | Konfirmasi laporan → job gagal → coba lagi. | Job gagal tanpa file sebagian; retry tidak menggandakan laporan; data sumber utuh. | AC-14-07 |
| E2E-14-05 | Akses unduhan dan penghapusan | Laporan selesai, pengguna tanpa sesi, Viewer, Analyst | Akses tautan tanpa sesi/kedaluwarsa; Viewer mencoba membuat laporan; Analyst menghapus laporan. | Unduhan tidak sah ditolak; Viewer ditolak membuat tapi bisa membaca; setelah dihapus tautan tidak berlaku; audit event ada. | AC-14-08, AC-14-09, AC-14-10 |

Selain skenario di atas, setiap `AC-14-nn` wajib memiliki uji otomatis `AT-14-nn` yang mencakup jalur normal dan minimal satu jalur negatif yang relevan. Level uji (unit/integrasi/kontrak/E2E) ditetapkan saat implementasi dan dicatat di artefak bersama hasil eksekusinya. Skenario belum dijalankan pada baseline dokumentasi.

## 14. Kasus batas dan negatif wajib

- Laporan dibuat saat job sinkronisasi sedang berjalan; gunakan data yang terlihat pada `data_cutoff` dan catat cutoff, bukan hasil campuran setelah cutoff.
- Periode kosong → laporan tetap dapat dibuat dengan N/A dan penjelasan “tidak ada data dalam periode”, bukan halaman kosong tanpa konteks.
- Nama file berisi karakter tidak aman harus disanitasi; nama tampilan laporan aman di header Content-Disposition.
- XLSX dengan banyak baris harus menghormati batas aman dan memberi tahu bila baris terpotong—tidak boleh memotong diam-diam.
- Laporan comparison blocked tidak boleh membuat ranking gabungan di PDF.
- Jika tautan unduhan dibuka dari perangkat lain tanpa sesi, baseline menolak (unduhan butuh sesi + token).

Kasus tambahan yang wajib diuji untuk semua fitur: akses lintas workspace, peran tanpa izin, ID yang tidak ada, input kosong, payload melebihi batas, kegagalan dependensi, percobaan ulang, dan data demo yang tidak boleh bercampur dengan data nyata.

## 15. Risiko dan pertanyaan terbuka

**Risiko:**

- Perbedaan angka PDF vs layar merusak kepercayaan; wajib memakai satu mesin/formatter dan uji perbandingan.
- PDF berisi grafik dapat gagal aksesibilitas; tabel pendukung wajib.
- Laporan tersimpan dapat menumpuk dan memuat data sensitif; retensi harus diputuskan (OQ-04).
- Fitur kampanye belum ada saat F-14 dibangun; risiko regresi saat menambahkan jenis laporan kampanye nanti harus direncanakan.

**Pertanyaan terbuka:**

- OQ-04 (retensi file), OQ-05 (format PDF), OQ-09 (tautan read-only V2).

Pertanyaan terbuka yang menghambat implementasi wajib diselesaikan atau dijadikan asumsi tertulis di decision log sebelum fitur dimulai. Lihat juga [daftar pertanyaan terbuka](../../00-governance/assumptions-and-open-questions.md).

## 16. Di luar lingkup / ditunda

- Tautan share read-only eksternal, white-label, penjadwalan laporan, dan laporan A.

## 17. Audit dokumen

Audit baseline ini hanya memeriksa dokumen, bukan perilaku aplikasi.

- [x] Metadata dan bagian 1–17 lengkap; tidak ada placeholder.
- [x] 11 FR, 11 AC, dan 5 E2E bernomor urut; setiap FR memiliki AC; setiap AC memiliki rencana bukti otomatis `AT-14-nn` dan/atau E2E; setiap rujukan AC pada E2E valid.
- [x] Aturan data kanonik, provenance, missing vs nol, keamanan, dan keadaan UI tercantum.
- [x] Status dokumen dan implementasi konsisten dengan [STATUS.md](../../STATUS.md); seluruh tautan relatif valid.
- [x] Tidak ada klaim bahwa fitur sudah diimplementasikan atau diuji.

**Hasil:** Lulus audit dokumen baseline — lihat [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md) dan [laporan baseline](../../reports/000-dokumentasi-baseline-report.md). Status ini tidak menyatakan fitur aplikasi lulus audit atau siap dipakai.

Kembali ke [katalog fitur](../README.md) · [artefak fitur](artifact.md) · [status](../../STATUS.md).
