# F-12 — Comparison & Benchmarking

| Field | Nilai |
|---|---|
| ID | F-12 |
| Fase | MVP |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Sumber PRD | §5.7, §6.4, §10 (A07) |
| Dependensi | F-06, F-08, F-11 (dan F-02) |
| Dibutuhkan oleh | F-14, F-18, F-19, F-20 |
| Urutan bangun | 11 |
| Terakhir diperbarui | 2026-12-22 |

Dokumen terkait: [katalog fitur](../README.md) · [status](../../STATUS.md) · [PRD data & metrik](../../01-prd/04-data-and-metric-requirements.md) · [protokol provenance & metrik](../../02-protocol/05-data-provenance-and-metric-protocol.md) · [glosarium](../../00-governance/glossary.md) · [decision log](../../00-governance/decision-log.md) · [PRD sumber](../../../ProfPulse_Master_Feature_PRD.md).

## 1. Tujuan dan hasil pengguna

**Tujuan.** Memungkinkan pengguna membandingkan dua profil atau lebih secara adil: memeriksa apakah data mereka sebanding, menampilkan perbedaan cakupan, memakai median sebagai ukuran utama, dan mencegah ranking gabungan yang menyesatkan ketika definisi berbeda. Benchmark bukan vonis. ProfPulse tidak menetapkan ambang “ER bagus” universal; konteks benchmark harus dinyatakan sumbernya, sampelnya, dan tanggalnya.

**Hasil yang diharapkan:**

- Pengguna dapat melihat tabel perbandingan dengan peringatan komparabilitas yang jelas dan tidak dapat diabaikan.
- Bila data tidak sebanding, sistem memblokir ranking gabungan dan tetap menampilkan perbandingan berdampingan berlabel.
- Perbandingan dapat disimpan dan diekspor dengan semua peringatan dan definisi ikut terbawa.

## 2. Lingkup

**Termasuk:**

- Pemilihan 2–10 profil dalam satu workspace/dataset, periode, formula ER, dan jenis konten.
- Pemeriksaan komparabilitas otomatis dan tampilan status `compatible`/`warning`/`blocked`.
- Tabel metrik: followers, median interaksi per post, ER formula terpilih, frekuensi post, views/reach bila sebanding, distribusi jenis konten, tren, catatan kelayakan kampanye.
- Benchmark yang dapat dikonfigurasi (target pengguna/median grup) tanpa ambang universal.
- Simpan perbandingan dan ekspor melalui F-14.

**Tidak termasuk:**

- Rekomendasi otomatis “profil terbaik untuk kampanye” tanpa kriteria pengguna.
- Benchmark bawaan lintas niche yang belum memiliki dataset berizin dan ukuran sampel memadai.
- Skor internal gabungan (F-18) dan prediksi performa kampanye.
- Perbandingan lintas workspace.

## 3. Aktor, izin, dan matriks akses

| Aksi | Owner | Admin | Analyst | Viewer | Catatan |
|---|---|---|---|---|---|
| Melihat dan membuat perbandingan | Ya | Ya | Ya | Ya | Dataset dan workspace dibatasi. |
| Menyimpan perbandingan/benchmark | Ya | Ya | Ya | Tidak | Viewer hanya melihat. |
| Mengekspor laporan | Ya | Ya | Ya | Tidak | Lewat F-14. |

Izin di atas adalah syarat produk; penolakan wajib terjadi di server, bukan hanya dengan menyembunyikan kontrol UI.

## 4. Kebutuhan fungsional

Semua kebutuhan di bawah ini berprioritas **Wajib** untuk fase yang dinyatakan, kecuali bila sebuah kebutuhan secara eksplisit menyebut ketergantungan pada fitur lain. ID kebutuhan tidak boleh dipakai ulang untuk hal yang berbeda.

| ID | Kebutuhan | Prioritas | Jenis | AC |
|---|---|---|---|---|
| FR-12-01 | Analyst ke atas (Viewer dapat melihat perbandingan yang sudah ada) dapat memilih 2–10 profil dari workspace dan dataset yang sama, satu rentang tanggal, satu formula ER, serta filter jenis konten opsional; semua profil dalam satu perbandingan memakai periode, formula, dan filter yang sama. | Wajib | Fungsional | AC-12-01 |
| FR-12-02 | Sistem memeriksa komparabilitas sebelum menampilkan ranking: platform sama (atau peringatan lintas platform), formula dan versi sama, rentang tanggal sama, snapshot followers tersedia untuk formula followers, filter jenis konten sama, cakupan metrik setara, dan dataset sama. Hasilnya `compatible`, `warning`, atau `blocked` beserta alasan per pasangan/metrik. | Wajib | Formula | AC-12-02 |
| FR-12-03 | Bila status `blocked`, ranking gabungan, pemenang, dan urutan berbasis metrik yang tidak sebanding dinonaktifkan; tabel tetap menampilkan nilai berdampingan dengan label “tidak dapat diranking”. Bila `warning`, ranking hanya boleh tampil dengan peringatan persisten yang juga tercetak di ekspor. | Wajib | Aturan bisnis | AC-12-03 |
| FR-12-04 | Tabel perbandingan menampilkan untuk setiap profil: followers (snapshot yang sama bila relevan), jumlah post, median interaksi per post, ER formula terpilih (status/cakupan), frekuensi post per minggu, views/reach hanya jika sebanding, distribusi jenis konten, dan tren growth untuk jendela terpilih; setiap sel membawa status N/A/parsial dan sumber. | Wajib | Fungsional | AC-12-04 |
| FR-12-05 | Median interaksi per post menjadi ukuran utama perbandingan; rata-rata boleh ditampilkan sebagai pelengkap dengan penanda rentan outlier. Jumlah post yang dihitung dan dikecualikan ditampilkan per profil; bila sampel terlalu kecil (default < 5 post valid), nilainya ditandai “sampel kecil” dan tidak dipakai untuk ranking otomatis. | Wajib | Aturan bisnis | AC-12-05 |
| FR-12-06 | Normalisasi hanya dilakukan dengan menyatakan pembaginya (mis. interaksi per 1.000 followers) dan hanya untuk metrik yang sesuai; views/reach tidak dinormalisasi dengan followers. Setiap nilai ternormalisasi diberi label rumusnya. | Wajib | Aturan bisnis | AC-12-06 |
| FR-12-07 | Benchmark yang ditampilkan hanya berasal dari kriteria yang dapat dijelaskan: target yang diisi pengguna, median kelompok profil terpilih, atau dataset benchmark berizin yang mencantumkan sumber, ukuran sampel, dan tanggal. Tidak ada ambang “rendah/sedang/tinggi” universal; bila tidak ada benchmark, kolom benchmark tidak ditampilkan. | Wajib | Aturan bisnis | AC-12-07 |
| FR-12-08 | Setiap profil dalam perbandingan memiliki catatan kelayakan kampanye manual (teks, penulis, waktu) yang tidak dicampur dengan metrik; catatan ditampilkan di bagian terpisah dan tidak mengubah ranking. | Wajib | Fungsional | AC-12-08 |
| FR-12-09 | Analyst ke atas dapat menyimpan perbandingan (profil, filter, formula/versi, snapshot, dataset, status komparabilitas, hasil ringkas) dan mengekspornya melalui F-14; Viewer dapat melihat perbandingan tersimpan tetapi tidak dapat membuat/menyimpan/menghapus. | Wajib | Keamanan | AC-12-09 |
| FR-12-10 | Perbandingan hanya memuat profil dari workspace dan dataset yang sama; data demo tidak dicampur dengan data nyata. Halaman menampilkan keadaan kosong, kurang dari dua profil valid, error, dan aksesibilitas tabel/peringatan (teks, bukan warna saja). | Wajib | Data | AC-12-10 |

## 5. Alur pengguna

### 5.1 Alur utama

1. Pengguna membuka Perbandingan → memilih 2–10 profil, dataset, periode, formula, dan filter jenis konten.
2. Sistem menjalankan compatibility check dan menampilkan status beserta alasan.
3. Jika compatible/warning, tabel perbandingan dan grafik ringkas ditampilkan dengan median, n, cakupan, dan catatan; jika blocked, ranking dinonaktifkan.
4. Analyst menambahkan catatan kelayakan, menyimpan perbandingan, atau mengekspor laporan melalui F-14.

### 5.2 Alur alternatif dan gagal

- Kurang dari dua profil valid → keadaan kosong dengan panduan memilih profil lain.
- Formula/versi berbeda antar-profil → blocked; pengguna harus menyeragamkan formula.
- Platform berbeda → warning/blocked sesuai aturan; tidak ada pemenang lintas definisi.
- Snapshot followers tidak tersedia untuk salah satu profil → ER by followers N/A untuk profil itu; perbandingan tetap berdampingan tanpa ranking ER.

## 6. Data dan kontrak

- `Comparison` tersimpan: `id`, `workspace_id`, `name`, `profile_ids[]`, `dataset`, `period_start`, `period_end`, `formula_key`, `formula_version`, `content_type_filter`, `comparability_status`, `reasons_json`, `benchmark_json`, `created_by`, `created_at`.
- `ComparisonNote`: `comparison_id` atau `workspace_id+profile_id`, `note`, `author`, `updated_at`.
- Hasil per profil dibentuk dari F-06/F-08/F-11; tidak ada tabel metrik duplikat.

Kontrak data mengikuti aturan kanonik di [PRD data & metrik §4–§6](../../01-prd/04-data-and-metric-requirements.md): nilai hilang atau tidak didukung disimpan sebagai `NULL` dengan status/alasan, nol terukur disimpan sebagai `0`, setiap rekaman membawa provenance, dan data demo tidak dicampur dengan data nyata. Implementasi wajib menetapkan skema, tipe, indeks, dan constraint yang mewujudkan aturan ini sebelum endpoint atau UI dianggap selesai.

## 7. Aturan bisnis dan formula

- Aturan baseline komparabilitas: platform sama = compatible untuk platform; platform berbeda = warning dengan alasan definisi metrik dapat berbeda; formula/versi berbeda = blocked; cakupan interaksi berbeda = warning atau blocked bila ranking ER (baseline: blocked untuk ranking ER, warning untuk tabel berdampingan); snapshot followers tidak sama/tersedia = blocked untuk ER by followers; dataset berbeda = blocked.
- Ranking hanya ditampilkan untuk metrik yang cakupannya setara di semua profil yang diranking; profil dengan N/A ditempatkan di daftar tidak dapat diranking, bukan dianggap nol.
- Median adalah ukuran utama; rata-rata hanya pelengkap dan tidak dipakai sebagai satu-satunya dasar pemenang.
- Tidak ada ambang universal; benchmark pengguna selalu dilabeli sebagai input pengguna.

Setiap formula yang menghasilkan angka wajib menyimpan `formula_key`, versi, input, cakupan metrik, dan status hasil (`value`, `partial`, `not_available`). Pembulatan hanya dilakukan pada lapisan tampilan/ekspor; perhitungan memakai nilai penuh. Tidak ada `Infinity`, `NaN`, atau nilai pengganti untuk data yang hilang.

## 8. Keadaan UI, error, dan aksesibilitas

| Keadaan / aspek | Perilaku wajib |
|---|---|
| Loading | Skeleton tabel; status komparabilitas dimuat sebelum ranking. |
| Kosong | Belum ada perbandingan tersimpan / profil kurang dari dua. |
| Blocked / warning | Banner alasan yang persisten, teks lengkap, dan daftar metrik yang tidak boleh diranking. |
| Error | Error per profil tidak menghentikan profil lain; sel error tidak menjadi 0. |
| Aksesibilitas | Tabel memiliki header kolom/baris yang jelas; status warning/blocked disampaikan lewat teks/ikon; grafik punya tabel alternatif. |

Keadaan tanpa izin memakai pesan penolakan yang tidak membocorkan data. Semua status penting disampaikan dengan teks atau ikon, bukan warna saja.

## 9. Keamanan, privasi, dan kepatuhan

- Semua profil harus berada di workspace yang sama dan dapat diakses pengguna; ID workspace lain ditolak.
- Perbandingan tersimpan hanya menyimpan ID dan konfigurasi, bukan salinan data mentah.
- Ekspor melalui F-14 membawa aturan otorisasi yang sama.

Kontrol wajib mengikuti [protokol keamanan, privasi, dan kepatuhan](../../02-protocol/06-security-privacy-compliance-protocol.md), termasuk pemeriksaan otorisasi di server, isolasi workspace/dataset, dan larangan mencatat token atau data sensitif di log.

## 10. Observabilitas dan audit

- Audit event: `comparison.saved`, `comparison.deleted`, `comparison.blocked_viewed` (tanpa data pribadi).
- Log durasi compatibility check dan jumlah profil; tanpa nilai metrik mentah.

Log dan audit event tidak boleh memuat token, payload mentah yang sensitif, atau data pribadi yang tidak diperlukan. ID korelasi (workspace, profil, pekerjaan, atau perhitungan) dipakai agar kejadian dapat ditelusuri.

## 11. Dependensi dan asumsi

- **Dependensi:** F-06, F-08, F-11 (dan F-02).
- **Dibutuhkan oleh:** F-14, F-18, F-19, F-20.
- **Urutan bangun:** 11 dari 21. Fitur ini tidak boleh dimulai sebelum dependensi yang relevan berstatus `Selesai` dan pengguna memberi persetujuan eksplisit.
- **Asumsi dan keputusan terkait:**
  - Batas 2–10 profil adalah baseline UX; dapat dinaikkan lewat change request setelah uji performa.
  - Perbandingan lintas platform tidak dilarang total, tetapi statusnya minimal warning dan ranking ER lintas platform tidak diaktifkan pada MVP.
  - Catatan kelayakan kampanye adalah catatan pengguna, bukan rekomendasi sistem.

## 12. Acceptance criteria

| ID | Given / When / Then | FR | Jenis | Rencana bukti |
|---|---|---|---|---|
| AC-12-01 | **Given** pengguna memilih 3 profil dan periode 1–31 Januari dengan `er_followers_snapshot`, **when** perbandingan dijalankan, **then** tabel perbandingan hanya memuat ketiga profil itu dengan periode/formula yang sama, dan jumlah profil di luar 2–10 ditolak dengan pesan jelas. | FR-12-01 | Fungsional | E2E-12-01, AT-12-01 |
| AC-12-02 | **Given** profil YouTube dan Instagram dengan formula `er_followers_snapshot`, **when** dibandingkan, **then** status `warning`/`blocked` sesuai aturan platform dan cakupan ditampilkan beserta alasannya sebelum tabel/peringkat. | FR-12-02 | Formula | E2E-12-01, E2E-12-03, AT-12-02 |
| AC-12-03 | **Given** dua profil dengan formula ER berbeda (satu by followers, satu by reach), **when** perbandingan dibuka, **then** status blocked, tidak ada pemenang/ranking, dan setiap nilai tetap tampil dengan formula masing-masing; mencoba mengekspor tidak menghilangkan peringatan. | FR-12-03 | Aturan bisnis | E2E-12-02, AT-12-03 |
| AC-12-04 | **Given** dua profil dengan data lengkap dan satu metrik reach hanya tersedia untuk satu profil, **when** tabel ditampilkan, **then** sel reach profil tanpa data menampilkan N/A dengan alasan, bukan 0, dan metrik itu tidak dipakai untuk ranking. | FR-12-04 | Fungsional | E2E-12-01, AT-12-04 |
| AC-12-05 | **Given** profil A dengan 20 post valid dan profil B dengan 3 post valid, **when** tabel ditampilkan, **then** median keduanya tampil dengan n masing-masing, profil B ditandai sampel kecil, dan peringkat otomatis tidak menempatkan B sebagai pemenang. | FR-12-05 | Aturan bisnis | E2E-12-01, E2E-12-04, AT-12-05 |
| AC-12-06 | **Given** pengguna memilih tampilan interaksi per 1.000 followers, **when** tabel ditampilkan, **then** header menyebut “per 1.000 followers” dan rumusnya; tidak ada kolom “reach per follower” atau normalisasi serupa. | FR-12-06 | Aturan bisnis | E2E-12-05, AT-12-06 |
| AC-12-07 | **Given** pengguna mengisi target ER 3%, **when** perbandingan ditampilkan, **then** selisih terhadap target tampil dengan label “target pengguna 3%”; **given** tidak ada target/dataset benchmark, **then** tidak ada label “ER bagus” atau ambang universal yang muncul. | FR-12-07 | Aturan bisnis | E2E-12-05, AT-12-07 |
| AC-12-08 | **Given** Analyst menulis catatan “cocok untuk kampanye skincare Q2”, **when** perbandingan dibuka/diekspor, **then** catatan tampil terpisah dengan penulis dan waktu, dan tidak memengaruhi peringkat. | FR-12-08 | Fungsional | E2E-12-06, AT-12-08 |
| AC-12-09 | **Given** Analyst menyimpan perbandingan lalu membukanya kembali, **then** filter dan angka identik; **given** sesi Viewer, **when** memanggil endpoint simpan/hapus, **then** ditolak 403. | FR-12-09 | Keamanan | E2E-12-06, AT-12-09 |
| AC-12-10 | **Given** satu profil demo dan satu profil impor dipilih, **when** pengguna mencoba membandingkan, **then** sistem menolak mencampur dataset atau memisahkannya dengan peringatan; **given** hanya satu profil valid, **then** pesan “pilih minimal dua profil” tampil. | FR-12-10 | Data | E2E-12-06, AT-12-10 |

Setiap `AC-12-nn` wajib memiliki uji otomatis `AT-12-nn` yang lulus saat implementasi dan, bila dirujuk, skenario E2E terkait. Kolom “Rencana bukti” adalah rencana verifikasi, bukan bukti yang sudah dijalankan.

## 13. Rencana uji end-to-end

| ID | Skenario | Data | Langkah | Hasil yang diharapkan | AC |
|---|---|---|---|---|---|
| E2E-12-01 | Perbandingan sebanding | 3 profil YouTube, 20+ post, formula sama, snapshot tersedia | Pilih 3 profil → periode & formula sama → buka tabel → periksa median, n, ER. | Status compatible; tabel menampilkan median, n dihitung/dikecualikan, ER dengan cakupan; ranking tampil hanya untuk metrik setara. | AC-12-01, AC-12-02, AC-12-04, AC-12-05 |
| E2E-12-02 | Formula berbeda diblokir | Dua profil, satu by followers satu by reach | Buat perbandingan. | Status blocked dengan alasan; tidak ada ranking/pemenang; ekspor tetap memuat peringatan. | AC-12-03 |
| E2E-12-03 | Lintas platform | Profil YouTube dan Instagram dengan cakupan setara | Bandingkan. | Minimal warning; alasan definisi platform tampil; tidak ada klaim setara tanpa peringatan. | AC-12-02 |
| E2E-12-04 | Sampel kecil | Profil A 20 post, B 3 post | Bandingkan median interaksi. | Median keduanya tampil dengan n; B ditandai sampel kecil; B tidak dipilih sebagai pemenang otomatis. | AC-12-05 |
| E2E-12-05 | Normalisasi dan benchmark | Target pengguna 3% | Aktifkan normalisasi per 1.000 followers; isi target. | Label rumus normalisasi dan target pengguna tampil; tidak ada ambang universal. | AC-12-06, AC-12-07 |
| E2E-12-06 | Catatan, simpan, dataset, RBAC | Catatan kampanye; demo+impor; Viewer | Tambah catatan → simpan → coba campur dataset → Viewer memanggil endpoint simpan. | Catatan tersimpan terpisah dan tidak mengubah ranking; campuran dataset ditolak; Viewer 403. | AC-12-08, AC-12-09, AC-12-10 |

Selain skenario di atas, setiap `AC-12-nn` wajib memiliki uji otomatis `AT-12-nn` yang mencakup jalur normal dan minimal satu jalur negatif yang relevan. Level uji (unit/integrasi/kontrak/E2E) ditetapkan saat implementasi dan dicatat di artefak bersama hasil eksekusinya. Skenario belum dijalankan pada baseline dokumentasi.

## 14. Kasus batas dan negatif wajib

- Follow/share/views yang didefinisikan berbeda antar-platform tidak boleh dijumlahkan atau diranking tanpa blocked/warning.
- Profil tanpa post valid tetap tampil di tabel dengan N/A, bukan 0, dan tidak masuk ranking.
- Perbandingan dengan satu profil diarsipkan tetap dapat dibuka dengan penanda arsip.
- Perubahan data sumber setelah perbandingan disimpan tidak mengubah hasil tersimpan secara diam-diam; membuka ulang menampilkan data terbaru dan menandai jika berbeda dari snapshot tersimpan.
- Dua profil dengan handle sama di platform berbeda adalah dua entitas berbeda.

Kasus tambahan yang wajib diuji untuk semua fitur: akses lintas workspace, peran tanpa izin, ID yang tidak ada, input kosong, payload melebihi batas, kegagalan dependensi, percobaan ulang, dan data demo yang tidak boleh bercampur dengan data nyata.

## 15. Risiko dan pertanyaan terbuka

**Risiko:**

- Aturan komparabilitas dapat terlalu ketat dan menghasilkan banyak blocked; aturan harus dijelaskan di UI dan diuji dengan kasus nyata.
- Pengguna dapat mengabaikan banner warning; peringatan harus menonjol dan tercetak di ekspor.
- Benchmark buatan pengguna dapat disalahartikan sebagai standar industri; label “target pengguna” wajib.

**Pertanyaan terbuka:**

- Apakah ranking ER lintas platform dengan cakupan setara boleh berstatus warning atau tetap blocked; baseline: blocked untuk MVP.

Pertanyaan terbuka yang menghambat implementasi wajib diselesaikan atau dijadikan asumsi tertulis di decision log sebelum fitur dimulai. Lihat juga [daftar pertanyaan terbuka](../../00-governance/assumptions-and-open-questions.md).

## 16. Di luar lingkup / ditunda

- Benchmark set bawaan per niche, lookalike, dan rekomendasi kandidat otomatis (F-20.

## 17. Audit dokumen

Audit baseline ini hanya memeriksa dokumen, bukan perilaku aplikasi.

- [x] Metadata dan bagian 1–17 lengkap; tidak ada placeholder.
- [x] 10 FR, 10 AC, dan 6 E2E bernomor urut; setiap FR memiliki AC; setiap AC memiliki rencana bukti otomatis `AT-12-nn` dan/atau E2E; setiap rujukan AC pada E2E valid.
- [x] Aturan data kanonik, provenance, missing vs nol, keamanan, dan keadaan UI tercantum.
- [x] Status dokumen dan implementasi konsisten dengan [STATUS.md](../../STATUS.md); seluruh tautan relatif valid.
- [x] Tidak ada klaim bahwa fitur sudah diimplementasikan atau diuji.

**Hasil:** Lulus audit dokumen baseline — lihat [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md) dan [laporan baseline](../../reports/000-dokumentasi-baseline-report.md). Status ini tidak menyatakan fitur aplikasi lulus audit atau siap dipakai.

Kembali ke [katalog fitur](../README.md) · [artefak fitur](artifact.md) · [status](../../STATUS.md).
