# F-08 — Engagement Rate Calculator

| Field | Nilai |
|---|---|
| ID | F-08 |
| Fase | MVP |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Sumber PRD | §5.3, §4 (Product Principles), §10 (A03, A04) |
| Dependensi | F-06 |
| Dibutuhkan oleh | F-09, F-10, F-12, F-13, F-14, F-18 |
| Urutan bangun | 7 |
| Terakhir diperbarui | 2026-12-22 |

Dokumen terkait: [katalog fitur](../README.md) · [status](../../STATUS.md) · [PRD data & metrik](../../01-prd/04-data-and-metric-requirements.md) · [protokol provenance & metrik](../../02-protocol/05-data-provenance-and-metric-protocol.md) · [glosarium](../../00-governance/glossary.md) · [decision log](../../00-governance/decision-log.md) · [PRD sumber](../../../ProfPulse_Master_Feature_PRD.md).

## 1. Tujuan dan hasil pengguna

**Tujuan.** Menyediakan mesin perhitungan dan kalkulator ER yang dapat direproduksi: pengguna memilih formula bernama, periode, post, dan snapshot followers; sistem menampilkan rumus, versi, numerator, denominator, metrik yang disertakan, post yang dihitung/dikecualikan, serta status parsial atau N/A. Kalkulator adalah satu-satunya sumber logika ER untuk fitur lain. Ia harus aman terhadap data hilang, nol, dan outlier, serta jujur tentang batas perbandingan.

**Hasil yang diharapkan:**

- Setiap angka ER dapat dijelaskan ulang dari formula, input, dan cakupannya.
- Tidak ada denominator nol/hilang yang menghasilkan Infinity/NaN; metrik hilang tidak dianggap nol.
- Perbandingan ER yang tidak setara terdeteksi sebelum disajikan sebagai ranking.

## 2. Lingkup

**Termasuk:**

- Formula bernama: `er_followers_snapshot`, `average_er_followers`, `er_reach`, `er_views`, `video_engagement` (dengan denominator eksplisit).
- Pemilihan subjek (profil/post), periode, jenis konten, snapshot followers, dan cakupan metrik.
- Rincian perhitungan per post dan agregat (rata-rata, median, jumlah dihitung/dikecualikan).
- Penyimpanan hasil perhitungan berversi dan pemeriksaan komparabilitas.
- Antarmuka kalkulator mandiri serta API internal untuk fitur lain.

**Tidak termasuk:**

- Tabel dan ranking post lengkap (F-09), dashboard (F-10), laporan (F-14).
- Ambang “ER bagus” universal dan benchmark otomatis (F-12).
- Watch time/completion sebagai bagian numerator; keduanya ditampilkan terpisah.
- Mengubah definisi formula oleh pengguna bebas; formula baru harus lewat rilis berversi.

## 3. Aktor, izin, dan matriks akses

| Aksi | Owner | Admin | Analyst | Viewer | Catatan |
|---|---|---|---|---|---|
| Menggunakan kalkulator dan melihat rincian | Ya | Ya | Ya | Ya | Sesuai data workspace/dataset. |
| Menyimpan perhitungan | Ya | Ya | Ya | Tidak | Viewer dapat menghitung sementara tanpa menyimpan. |
| Membuat/mengubah versi formula | Ya | Ya | Tidak | Tidak | Lewat rilis kode dan migrasi. |

Izin di atas adalah syarat produk; penolakan wajib terjadi di server, bukan hanya dengan menyembunyikan kontrol UI.

## 4. Kebutuhan fungsional

Semua kebutuhan di bawah ini berprioritas **Wajib** untuk fase yang dinyatakan, kecuali bila sebuah kebutuhan secara eksplisit menyebut ketergantungan pada fitur lain. ID kebutuhan tidak boleh dipakai ulang untuk hal yang berbeda.

| ID | Kebutuhan | Prioritas | Jenis | AC |
|---|---|---|---|---|
| FR-08-01 | Kalkulator menyediakan formula bernama `er_followers_snapshot`, `average_er_followers`, `er_reach`, `er_views`, dan `video_engagement`; pengguna memilih formula, subjek, periode, jenis konten, dan snapshot followers bila relevan. UI menampilkan nama formula, versi, dan rumus tekstual yang dipakai. | Wajib | Fungsional | AC-08-01 |
| FR-08-02 | Numerator adalah jumlah tipe interaksi yang tersedia dan dipilih untuk formula (likes, comments, shares, saves), bukan angka tunggal karangan. Rincian menampilkan nilai tiap komponen, daftar komponen yang disertakan, dan komponen yang tidak tersedia beserta alasannya. | Wajib | Formula | AC-08-02 |
| FR-08-03 | Bila sebagian metrik interaksi yang diharapkan tidak tersedia, hasil dihitung dari yang tersedia dan ditandai `partial` dengan daftar kekurangan. Bila tidak ada satu pun metrik interaksi yang tersedia, hasil `N/A` dengan alasan `no_available_interactions`. Nilai `0` yang terukur tetap dihitung sebagai interaksi valid. | Wajib | Formula | AC-08-03 |
| FR-08-04 | Denominator wajib angka valid > 0. Nol, negatif, `NULL`, atau bukan angka menghasilkan `N/A` dengan alasan spesifik (`zero_denominator`, `missing_denominator`, `invalid_denominator`); sistem tidak pernah mengembalikan `Infinity`, `NaN`, atau membagi dengan nilai pengganti. | Wajib | Kegagalan | AC-08-04 |
| FR-08-05 | `er_followers_snapshot` memakai satu snapshot followers yang dipilih eksplisit; default adalah snapshot terbaru pada/sebelum akhir periode. Bila tidak ada, hasil `N/A` dengan alasan `no_follower_snapshot`; snapshot setelah periode hanya dipakai bila dipilih eksplisit dan diberi peringatan. | Wajib | Formula | AC-08-05 |
| FR-08-06 | `average_er_followers` menghitung rata-rata ER per post yang valid dengan snapshot followers yang sama untuk semua post; post tanpa metrik interaksi yang memadai dikecualikan dan dilaporkan. Rata-rata, median, jumlah post dihitung, jumlah dikecualikan, dan daftar post dikecualikan ditampilkan. | Wajib | Formula | AC-08-06 |
| FR-08-07 | `er_reach` hanya menerima reach dengan `access_scope` `owner_authorized` atau `page_authorized` dari periode yang sama; reach publik atau periode berbeda ditolak sebagai `N/A` dengan alasan. `er_views` menampilkan definisi views platform yang tercatat. `video_engagement` memakai denominator yang dinyatakan dan tidak memasukkan watch time atau completion rate ke numerator. | Wajib | Kepatuhan | AC-08-07 |
| FR-08-08 | Setiap perhitungan yang ditampilkan atau disimpan membawa `formula_key`, `formula_version`, daftar input (interaksi, denominator, snapshot_id, periode, filter), `result_status` (`value`, `partial`, `not_available`), `coverage`, `excluded_posts`, dan waktu perhitungan. Input dan versi yang sama selalu menghasilkan angka yang sama. | Wajib | Data | AC-08-08 |
| FR-08-09 | Mesin komparabilitas menerima dua konteks perhitungan dan mengembalikan `compatible`, `warning`, atau `blocked` beserta alasan; ia memeriksa formula dan versi, platform, jenis konten, rentang tanggal, snapshot followers, cakupan metrik, dan dataset. UI menampilkan hasilnya sebelum ranking/perbandingan disajikan. | Wajib | Formula | AC-08-09 |
| FR-08-10 | Viewer dapat menggunakan kalkulator untuk perhitungan sementara; hanya Analyst ke atas yang dapat menyimpan/menghapus perhitungan tersimpan. Semua data yang dipakai dibatasi pada workspace dan dataset yang dipilih. | Wajib | Keamanan | AC-08-10 |
| FR-08-11 | Kalkulator menampilkan keadaan loading, tidak ada data, parsial, N/A, error, dan demo dengan jelas; angka dapat disalin sebagai teks lengkap dengan status/formula, dan seluruh kontrol dapat dioperasikan keyboard dengan label yang terbaca. | Wajib | Aksesibilitas | AC-08-11 |

## 5. Alur pengguna

### 5.1 Alur utama

1. Pengguna membuka kalkulator dari profil, post, atau menu alat.
2. Memilih formula, subjek, periode, jenis konten, dan snapshot followers → sistem memvalidasi kompatibilitas input.
3. Sistem menghitung per post lalu agregat; menampilkan hasil, status, rincian numerator/denominator, cakupan, dan daftar post dikecualikan.
4. Analyst dapat menyimpan perhitungan; pengguna dapat membuka detail perhitungan untuk audit.

### 5.2 Alur alternatif dan gagal

- Denominator nol/hilang → N/A dengan alasan, bukan error crash.
- Tidak ada post dalam filter → N/A untuk agregat dengan alasan `no_posts`, jumlah post 0 ditampilkan.
- Formula reach dipilih tanpa reach terotorisasi → N/A dengan alasan dan tautan penjelasan.
- Perbandingan tidak kompatibel → status blocked/warning dan alasan ditampilkan sebelum ranking.

## 6. Data dan kontrak

- `FormulaDefinition` berversi: `formula_key`, `formula_version`, `display_name`, `expression_text`, `expected_interaction_metrics[]`, `denominator_kind`, `denominator_scope_rule`, `snapshot_policy`, `status`.
- `Calculation` tersimpan: `id`, `workspace_id`, `subject_type` (`profile`/`post_group`), `subject_id`, `formula_key`, `formula_version`, `params_json`, `result_value` (rasio penuh), `result_status`, `coverage_json`, `excluded_posts_json`, `computed_at`, `created_by`.
- `CalculationItem` (opsional, untuk rincian per post): `calculation_id`, `post_id`, `numerator_components_json`, `interaction_sum`, `denominator_value`, `denominator_snapshot_id`, `result_value`, `result_status`, `unavailable_json`.
- Rasio disimpan 0–1 (mis. 0,05 = 5%) dan diformat ×100 saat tampil; aturan ini diuji di semua permukaan.

Kontrak data mengikuti aturan kanonik di [PRD data & metrik §4–§6](../../01-prd/04-data-and-metric-requirements.md): nilai hilang atau tidak didukung disimpan sebagai `NULL` dengan status/alasan, nol terukur disimpan sebagai `0`, setiap rekaman membawa provenance, dan data demo tidak dicampur dengan data nyata. Implementasi wajib menetapkan skema, tipe, indeks, dan constraint yang mewujudkan aturan ini sebelum endpoint atau UI dianggap selesai.

## 7. Aturan bisnis dan formula

- Himpunan interaksi yang diharapkan per formula: `{likes, comments, shares, saves}`. Platform yang tidak mendukung salah satu komponen tetap ditandai parsial untuk komponen itu, dengan alasan `unsupported`; perbandingan hanya boleh antar-cakupan setara atau dengan peringatan.
- Urutan evaluasi mengikuti protokol data §5.2: kumpulkan post → interaksi tersedia → denominator → hitung → agregasi.
- Tidak ada pembulatan antara. Tampilan persen default dua desimal; nilai penuh tersedia di rincian.
- Hanya post dalam periode berdasarkan `published_at` dan cocok filter yang dihitung; filter dan jumlahnya disimpan.
- Perhitungan tersimpan tidak diubah saat data sumber berubah; perhitungan ulang membuat rekaman baru dan menampilkan bahwa data sumber telah berubah.

Setiap formula yang menghasilkan angka wajib menyimpan `formula_key`, versi, input, cakupan metrik, dan status hasil (`value`, `partial`, `not_available`). Pembulatan hanya dilakukan pada lapisan tampilan/ekspor; perhitungan memakai nilai penuh. Tidak ada `Infinity`, `NaN`, atau nilai pengganti untuk data yang hilang.

## 8. Keadaan UI, error, dan aksesibilitas

| Keadaan / aspek | Perilaku wajib |
|---|---|
| Loading | Status menghitung dengan kontrol nonaktif; hasil lama tidak diganti angka sementara. |
| Kosong | Pesan tidak ada post dalam periode dan saran memperluas periode/filter. |
| Parsial / N/A | Badge dan teks alasan; rincian komponen yang hilang dapat dibuka. |
| Error | Pesan error yang dapat ditindaklanjuti; tidak ada hasil sebagian yang tampak final. |
| Aksesibilitas | Rumus dan rincian dibaca sebagai teks berurutan; grafik/komposisi tidak hanya warna; tombol salin mengumumkan keberhasilan. |

Keadaan tanpa izin memakai pesan penolakan yang tidak membocorkan data. Semua status penting disampaikan dengan teks atau ikon, bukan warna saja.

## 9. Keamanan, privasi, dan kepatuhan

- Endpoint kalkulasi memeriksa kepemilikan subjek dan dataset; ID post/profil workspace lain ditolak.
- Formula adalah kode/konfigurasi tepercaya; tidak ada evaluasi ekspresi bebas dari pengguna.
- Perhitungan tersimpan dibatasi workspace dan role untuk simpan/hapus.

Kontrol wajib mengikuti [protokol keamanan, privasi, dan kepatuhan](../../02-protocol/06-security-privacy-compliance-protocol.md), termasuk pemeriksaan otorisasi di server, isolasi workspace/dataset, dan larangan mencatat token atau data sensitif di log.

## 10. Observabilitas dan audit

- Log perhitungan: formula_key, versi, jumlah post, durasi, status hasil; tanpa nilai mentah sensitif.
- Audit event: `calculation.saved`, `calculation.deleted`, `calculation.comparability_blocked`.

Log dan audit event tidak boleh memuat token, payload mentah yang sensitif, atau data pribadi yang tidak diperlukan. ID korelasi (workspace, profil, pekerjaan, atau perhitungan) dipakai agar kejadian dapat ditelusuri.

## 11. Dependensi dan asumsi

- **Dependensi:** F-06.
- **Dibutuhkan oleh:** F-09, F-10, F-12, F-13, F-14, F-18.
- **Urutan bangun:** 7 dari 21. Fitur ini tidak boleh dimulai sebelum dependensi yang relevan berstatus `Selesai` dan pengguna memberi persetujuan eksplisit.
- **Asumsi dan keputusan terkait:**
  - Definisi views per platform disimpan di capability catalog F-21; sebelum F-21 ada, impor wajib menyertakan catatan definisi pada metadata atau ER by Views N/A dengan alasan `view_definition_unknown`.
  - `video_engagement` membutuhkan pilihan denominator eksplisit; tanpa denominator yang dipilih, hasil N/A.
  - Snapshot default mengikuti D-007.

## 12. Acceptance criteria

| ID | Given / When / Then | FR | Jenis | Rencana bukti |
|---|---|---|---|---|
| AC-08-01 | **Given** pengguna membuka kalkulator, **when** memilih `er_reach`, **then** UI menampilkan rumus `(jumlah interaksi tersedia / reach) × 100`, versi formula, dan persyaratan reach dari insight akun terotorisasi sebelum hasil ditampilkan. | FR-08-01 | Fungsional | E2E-08-01, AT-08-01 |
| AC-08-02 | **Given** post dengan likes 40, comments 5, shares 3, saves `unsupported`, **when** ER dihitung, **then** rincian menampilkan likes 40 + comments 5 + shares 3 = 48, saves tidak disertakan dengan alasan, dan hasil ditandai parsial. | FR-08-02 | Formula | E2E-08-01, AT-08-02 |
| AC-08-03 | **Given** post dengan likes 0 dan comments 0 terukur, **when** dihitung, **then** interaksi = 0 dan ER = 0% berstatus `value` (bukan N/A); **given** semua metrik interaksi `missing`, **then** hasil `N/A` dengan alasan `no_available_interactions`. | FR-08-03 | Formula | E2E-08-01, E2E-08-02, AT-08-03 |
| AC-08-04 | **Given** interaksi 50 dan followers 0, `NULL`, dan -10 pada tiga kasus, **when** dihitung, **then** ketiganya menghasilkan `N/A` dengan alasan masing-masing dan tidak ada `Infinity`/`NaN` di API, UI, maupun ekspor. | FR-08-04 | Kegagalan | E2E-08-02, AT-08-04 |
| AC-08-05 | **Given** akhir periode 31 Januari dan snapshot hanya tersedia 3 Februari, **when** dihitung dengan default, **then** hasil `N/A`; **when** pengguna memilih snapshot 3 Februari secara eksplisit, **then** hasil tampil dengan penanda bahwa snapshot berada setelah periode. | FR-08-05 | Formula | E2E-08-01, AT-08-05 |
| AC-08-06 | **Given** 4 post dengan interaksi [10, 20, 30, missing] dan followers 1000, **when** average ER dihitung, **then** hasil 2,00% dengan 3 post dihitung, 1 dikecualikan, median 2,00%, dan post keempat tercantum beserta alasannya. | FR-08-06 | Formula | E2E-08-03, AT-08-06 |
| AC-08-07 | **Given** reach ber-scope `public`, **when** ER by Reach dihitung, **then** hasil `N/A` dengan alasan `reach_requires_authorized_scope`; **given** reach terotorisasi 2000 dan interaksi 100, **then** ER 5,00% dengan sumber dan periode reach ditampilkan. | FR-08-07 | Kepatuhan | E2E-08-04, AT-08-07 |
| AC-08-08 | **Given** perhitungan tersimpan dengan input yang tetap, **when** dihitung ulang pada waktu berbeda atau setelah pembulatan tampilan berubah, **then** nilai penuh dan versi formula identik dan rincian input dapat dibaca kembali. | FR-08-08 | Data | E2E-08-01, E2E-08-06, AT-08-08 |
| AC-08-09 | **Given** perhitungan A memakai `er_followers_snapshot@1` dengan 4 komponen dan B memakai `er_reach@1`, **when** dibandingkan, **then** hasilnya `blocked` dengan alasan formula/denominator berbeda dan tidak ada ranking gabungan yang ditampilkan. | FR-08-09 | Formula | E2E-08-05, AT-08-09 |
| AC-08-10 | **Given** sesi Viewer, **when** ia mengklik simpan atau memanggil endpoint simpan perhitungan, **then** aksi ditolak 403; perhitungan sementara tetap dapat dilihat tanpa tersimpan. | FR-08-10 | Keamanan | E2E-08-06, AT-08-10 |
| AC-08-11 | **Given** hasil parsial, **when** pengguna menyalin ringkasan hasil dan menempelnya, **then** teks memuat angka, status parsial, formula+versi, komponen yang disertakan, dan komponen yang hilang; navigasi keyboard mencapai semua kontrol. | FR-08-11 | Aksesibilitas | E2E-08-06, AT-08-11 |

Setiap `AC-08-nn` wajib memiliki uji otomatis `AT-08-nn` yang lulus saat implementasi dan, bila dirujuk, skenario E2E terkait. Kolom “Rencana bukti” adalah rencana verifikasi, bukan bukti yang sudah dijalankan.

## 13. Rencana uji end-to-end

| ID | Skenario | Data | Langkah | Hasil yang diharapkan | AC |
|---|---|---|---|---|---|
| E2E-08-01 | ER by followers dengan komponen parsial | Post likes 40, comments 5, shares 3, saves unsupported; followers snapshot 1000 | Pilih formula, snapshot, periode → hitung → buka rincian. | ER 4,80% parsial; rincian 40+5+3=48; saves absen dengan alasan; jumlah post dihitung 1. | AC-08-01, AC-08-02, AC-08-03, AC-08-05, AC-08-08 |
| E2E-08-02 | Zeros versus missing | Post A likes=0/comments=0; Post B semua interaksi missing; followers 0 dan 100 | Hitung kedua post dengan dua denominator. | A dengan followers 100 → 0% valid; A dengan followers 0 → N/A zero_denominator; B → N/A no_available_interactions; tidak ada NaN/Infinity. | AC-08-03, AC-08-04 |
| E2E-08-03 | Average ER dan pengecualian | Interaksi [10,20,30,missing], followers 1000 | Pilih average_er_followers → hitung. | 2,00%; 3 dihitung, 1 dikecualikan; median 2,00%; daftar post dikecualikan tampil. | AC-08-06 |
| E2E-08-04 | Reach scope dan views definition | Reach public 2000; reach owner_authorized 2000; views tanpa definisi | Hitung er_reach untuk kedua reach; hitung er_views. | Reach public → N/A dengan alasan scope; reach terotorisasi → 5,00%; views tanpa definisi → N/A dengan alasan definisi tidak diketahui. | AC-08-07 |
| E2E-08-05 | Komparabilitas | Dua perhitungan dengan formula/versi/cakupan berbeda | Panggil perbandingan. | Status blocked atau warning + alasan; tidak ada ranking gabungan. | AC-08-09 |
| E2E-08-06 | Simpan, RBAC, dan reproduksi | Sesi Analyst dan Viewer | Analyst menyimpan; buka ulang; Analyst lain menghitung ulang; Viewer mencoba menyimpan. | Hasil dan versi sama; Viewer ditolak 403; nilai penuh tidak berubah karena pembulatan. | AC-08-08, AC-08-10, AC-08-11 |

Selain skenario di atas, setiap `AC-08-nn` wajib memiliki uji otomatis `AT-08-nn` yang mencakup jalur normal dan minimal satu jalur negatif yang relevan. Level uji (unit/integrasi/kontrak/E2E) ditetapkan saat implementasi dan dicatat di artefak bersama hasil eksekusinya. Skenario belum dijalankan pada baseline dokumentasi.

## 14. Kasus batas dan negatif wajib

- Interaksi total 0 valid dengan followers valid → ER 0%, status value/parsial sesuai ketersediaan komponen; bukan N/A.
- Followers sangat kecil (1) dengan interaksi besar → hasil besar valid; tidak ada pembatasan buatan, tetapi UI menandai angka ekstrem sebagai informasi, bukan error.
- Snapshot id yang tidak ada atau milik profil lain → ditolak, bukan dipakai diam-diam.
- Filter jenis konten yang tidak ada di platform → tidak ada post, N/A `no_posts`.
- Rata-rata dari nol post → N/A, bukan 0.
- Dua snapshot dengan timestamp sama tetapi sumber berbeda → pengguna harus memilih eksplisit; default tidak memilih acak.

Kasus tambahan yang wajib diuji untuk semua fitur: akses lintas workspace, peran tanpa izin, ID yang tidak ada, input kosong, payload melebihi batas, kegagalan dependensi, percobaan ulang, dan data demo yang tidak boleh bercampur dengan data nyata.

## 15. Risiko dan pertanyaan terbuka

**Risiko:**

- Penandaan parsial untuk komponen yang memang tidak didukung platform dapat membuat banyak hasil berlabel parsial; ini disengaja demi kejujuran dan harus dijelaskan di UI.
- Pengguna mungkin membandingkan ER dengan cakupan metrik berbeda; compatibility engine wajib dipakai semua fitur, bukan hanya kalkulator.
- Definisi views platform dapat berubah; capability catalog perlu versi dan tanggal verifikasi.

**Pertanyaan terbuka:**

- Definisi `video_engagement` untuk tiap platform dan aturan pembulatan tampilan final dikonfirmasi saat F-08 dimulai.

Pertanyaan terbuka yang menghambat implementasi wajib diselesaikan atau dijadikan asumsi tertulis di decision log sebelum fitur dimulai. Lihat juga [daftar pertanyaan terbuka](../../00-governance/assumptions-and-open-questions.md).

## 16. Di luar lingkup / ditunda

- Formula kustom pengguna, benchmark ER otomatis (F-12), dan ekspor rincian perhitungan (F-14.

## 17. Audit dokumen

Audit baseline ini hanya memeriksa dokumen, bukan perilaku aplikasi.

- [x] Metadata dan bagian 1–17 lengkap; tidak ada placeholder.
- [x] 11 FR, 11 AC, dan 6 E2E bernomor urut; setiap FR memiliki AC; setiap AC memiliki rencana bukti otomatis `AT-08-nn` dan/atau E2E; setiap rujukan AC pada E2E valid.
- [x] Aturan data kanonik, provenance, missing vs nol, keamanan, dan keadaan UI tercantum.
- [x] Status dokumen dan implementasi konsisten dengan [STATUS.md](../../STATUS.md); seluruh tautan relatif valid.
- [x] Tidak ada klaim bahwa fitur sudah diimplementasikan atau diuji.

**Hasil:** Lulus audit dokumen baseline — lihat [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md) dan [laporan baseline](../../reports/000-dokumentasi-baseline-report.md). Status ini tidak menyatakan fitur aplikasi lulus audit atau siap dipakai.

Kembali ke [katalog fitur](../README.md) · [artefak fitur](artifact.md) · [status](../../STATUS.md).
