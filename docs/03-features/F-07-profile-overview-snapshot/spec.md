# F-07 — Profile Overview & Snapshot

| Field | Nilai |
|---|---|
| ID | F-07 |
| Fase | MVP |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Sumber PRD | §5.2, §6.3 langkah 1–8, §10 (A05, A06) |
| Dependensi | F-06 (dan data dari F-04/F-05; F-01/F-02) |
| Dibutuhkan oleh | F-10, F-12, F-14, F-18, F-19 |
| Urutan bangun | 6 |
| Terakhir diperbarui | 2026-12-22 |

Dokumen terkait: [katalog fitur](../README.md) · [status](../../STATUS.md) · [PRD data & metrik](../../01-prd/04-data-and-metric-requirements.md) · [protokol provenance & metrik](../../02-protocol/05-data-provenance-and-metric-protocol.md) · [glosarium](../../00-governance/glossary.md) · [decision log](../../00-governance/decision-log.md) · [PRD sumber](../../../ProfPulse_Master_Feature_PRD.md).

## 1. Tujuan dan hasil pengguna

**Tujuan.** Menjadi halaman ringkasan satu profil: followers/subscribers, jumlah post yang dianalisis, total interaksi, rata-rata dan median interaksi per post, ER, waktu data terbaru, cakupan data, serta tren bila snapshot tersedia. Setiap kartu menjelaskan definisi, sumber, dan kesegarannya. Overview adalah tempat pertama pengguna melihat kejujuran data: metrik yang tidak tersedia ditampilkan sebagai N/A dengan alasan, bukan nol; data parsial dan stale diberi label; angka dapat ditelusuri ke detail perhitungan.

**Hasil yang diharapkan:**

- Pengguna dapat memahami performa satu profil dalam satu layar tanpa salah mengira N/A sebagai nol.
- Setiap kartu memiliki jalur ke definisi, sumber, waktu, dan cakupan; pengguna dapat membuka detail perhitungan ER.
- Overview hanya memakai data yang tersedia dan tidak mengarang tren atau metrik.

## 2. Lingkup

**Termasuk:**

- Header profil: identitas, platform, status, sumber data, kesegaran, dan pemilih dataset (nyata/demo).
- KPI overview: followers, jumlah post dianalisis, total interaksi tersedia, rata-rata dan median interaksi per post, ER dengan formula terpilih, waktu data terbaru.
- Panel cakupan data: metrik tersedia/missing/unsupported dan alasan; jumlah post dihitung/dikecualikan.
- Grafik tren ringkas followers dan interaksi bila snapshot tersedia, dengan tautan ke F-11/F-10.
- Filter periode default dan pemilih formula/snapshot yang konsisten dengan F-08.

**Tidak termasuk:**

- Tabel post lengkap dan ranking (F-09).
- Dashboard multi-profil dan filter lanjutan (F-10).
- Perhitungan formula baru di luar mesin F-08; overview memanggil kalkulator kanonik.
- Skor internal (F-18) dan ringkasan AI (F-19).

## 3. Aktor, izin, dan matriks akses

| Aksi | Owner | Admin | Analyst | Viewer | Catatan |
|---|---|---|---|---|---|
| Melihat overview | Ya | Ya | Ya | Ya | Sesuai workspace & dataset. |
| Mengubah filter/formula yang tersimpan | Ya | Ya | Ya | Tidak | Viewer dapat mengganti filter sementara tanpa menyimpan preferensi. |
| Menyimpan analisis | Ya | Ya | Ya | Tidak | Menyimpan konfigurasi + hasil dengan versi formula. |

Izin di atas adalah syarat produk; penolakan wajib terjadi di server, bukan hanya dengan menyembunyikan kontrol UI.

## 4. Kebutuhan fungsional

Semua kebutuhan di bawah ini berprioritas **Wajib** untuk fase yang dinyatakan, kecuali bila sebuah kebutuhan secara eksplisit menyebut ketergantungan pada fitur lain. ID kebutuhan tidak boleh dipakai ulang untuk hal yang berbeda.

| ID | Kebutuhan | Prioritas | Jenis | AC |
|---|---|---|---|---|
| FR-07-01 | Halaman overview menampilkan header profil (nama, handle, platform, status, sumber data, dataset) dan pemilih rentang tanggal; default 30 hari terakhir yang berakhir hari ini dalam zona waktu workspace, dengan opsi 7/30/90 hari dan rentang kustom. | Wajib | Fungsional | AC-07-01 |
| FR-07-02 | Overview menampilkan KPI: followers pada snapshot terpilih, jumlah post yang dianalisis, total interaksi tersedia, rata-rata dan median interaksi per post, serta ER untuk formula yang dipilih. Setiap KPI menampilkan sumber, waktu data, dan status (lengkap/parsial/N/A). | Wajib | Fungsional | AC-07-02 |
| FR-07-03 | Bila followers atau metrik interaksi tidak tersedia, KPI terkait menampilkan `N/A` beserta alasan yang dapat dibaca (mis. `Belum ada snapshot followers`, `Platform tidak menyediakan saves`), tidak pernah `0`, `Infinity`, `NaN`, atau kosong tanpa penjelasan. | Wajib | Data | AC-07-03 |
| FR-07-04 | Total interaksi hanya menjumlahkan metrik interaksi yang tersedia untuk post dalam filter; daftar metrik yang disertakan dan yang tidak tersedia ditampilkan. Bila tidak ada post dengan metrik interaksi, total = `N/A` (bukan 0). | Wajib | Formula | AC-07-04 |
| FR-07-05 | Rata-rata dan median interaksi per post dihitung dari post yang memiliki himpunan metrik yang sama/kompatibel; jumlah post yang dihitung dan dikecualikan ditampilkan. Bila tidak ada post valid, keduanya `N/A`. | Wajib | Formula | AC-07-05 |
| FR-07-06 | Panel cakupan data menampilkan per metrik utama: tersedia berapa post/profil, missing berapa, unsupported berapa, dengan alasan utama; pengguna dapat membuka daftar post yang terpengaruh atau tautan ke F-09. | Wajib | Data | AC-07-06 |
| FR-07-07 | Overview menampilkan waktu data terbaru dan label kesegaran sesuai F-06; data stale tetap ditampilkan dengan label dan umur data, tanpa menampilkan seolah real-time. | Wajib | Data | AC-07-07 |
| FR-07-08 | Overview menampilkan tren followers dan interaksi hanya untuk titik snapshot yang benar-benar ada dalam periode; bila hanya ada satu titik, tampilkan nilai titik tanpa garis tren dan jelaskan bahwa data tren belum cukup. | Wajib | Data | AC-07-08 |
| FR-07-09 | Pengguna dapat memilih formula ER yang tersedia dan snapshot followers (bila relevan); pilihan diterapkan konsisten ke KPI, grafik, dan detail. Bila snapshot tidak ada pada/sebelum akhir periode, ER by followers N/A dengan alasan; snapshot setelah periode tidak dipakai tanpa penandaan eksplisit. | Wajib | Formula | AC-07-09 |
| FR-07-10 | Pengguna Analyst ke atas dapat menyimpan konfigurasi analisis overview (profil, periode, formula, snapshot) beserta hasil dan versi formula; Viewer hanya dapat melihat/mengganti filter sementara tanpa menyimpan. | Wajib | Keamanan | AC-07-10 |
| FR-07-11 | Overview memiliki keadaan loading, kosong (belum ada data), parsial, error, dan data demo; kegagalan memuat satu bagian tidak menampilkan angka 0 pengganti dan bagian lain tetap dapat digunakan bila aman. | Wajib | Kegagalan | AC-07-11 |

## 5. Alur pengguna

### 5.1 Alur utama

1. Pengguna membuka profil dari registry → overview memuat rentang default 30 hari.
2. Pengguna melihat KPI dan panel cakupan; mengklik KPI untuk membuka detail definisi, sumber, dan perhitungan.
3. Pengguna mengganti periode, formula, atau snapshot → semua komponen dihitung ulang dengan mesin kanonik.
4. Analyst menyimpan analisis atau beralih ke post analyzer/dashboard untuk detail lebih lanjut.

### 5.2 Alur alternatif dan gagal

- Belum ada data → overview menampilkan keadaan kosong dengan tautan impor/demo, bukan kartu nol.
- Data parsial → KPI parsial menampilkan angka + label parsial + daftar metrik hilang.
- Snapshot tidak ada → ER by followers N/A dengan alasan dan tautan untuk menambah snapshot.
- Bagian gagal dimuat → bagian itu error, bagian lain tetap tampil.

## 6. Data dan kontrak

- Membaca dari F-06: snapshot profil terbaru, metrik post dalam periode, provenance, konflik, kesegaran; membaca hasil F-08 untuk ER.
- `SavedAnalysis` (bila disimpan): `id`, `workspace_id`, `profile_id`, `period_start`, `period_end`, `formula_key`, `formula_version`, `snapshot_id`, `filters`, `result_summary`, `created_by`, `created_at`.
- Tidak ada tabel KPI terpisah yang menyimpan angka hasil tanpa input; hasil selalu dapat dihitung ulang.

Kontrak data mengikuti aturan kanonik di [PRD data & metrik §4–§6](../../01-prd/04-data-and-metric-requirements.md): nilai hilang atau tidak didukung disimpan sebagai `NULL` dengan status/alasan, nol terukur disimpan sebagai `0`, setiap rekaman membawa provenance, dan data demo tidak dicampur dengan data nyata. Implementasi wajib menetapkan skema, tipe, indeks, dan constraint yang mewujudkan aturan ini sebelum endpoint atau UI dianggap selesai.

## 7. Aturan bisnis dan formula

- Denominator/angka mengikuti aturan F-06 dan F-08; overview tidak boleh memiliki logika pembulatan atau penanganan N/A sendiri.
- Periode filter menggunakan batas waktu inklusif di awal dan eksklusif di akhir (`[start, end)` dalam UTC setelah konversi zona waktu pengguna) dan UI menjelaskan tanggal yang tercakup.
- Rata-rata interaksi ditampilkan dengan dua desimal untuk tampilan, median mengikuti presisi yang sama; nilai mentah tersedia di detail/ekspor.
- Tidak ada ambang “bagus/buruk” pada overview MVP; hanya angka, tren, dan konteks.

Setiap formula yang menghasilkan angka wajib menyimpan `formula_key`, versi, input, cakupan metrik, dan status hasil (`value`, `partial`, `not_available`). Pembulatan hanya dilakukan pada lapisan tampilan/ekspor; perhitungan memakai nilai penuh. Tidak ada `Infinity`, `NaN`, atau nilai pengganti untuk data yang hilang.

## 8. Keadaan UI, error, dan aksesibilitas

| Keadaan / aspek | Perilaku wajib |
|---|---|
| Loading | Skeleton KPI dan panel; tidak menampilkan angka sementara yang terlihat final. |
| Kosong | Belum ada data untuk periode ini: tampilkan penjelasan dan tautan impor/demo; tidak ada KPI bernilai 0. |
| Parsial | Badge `Parsial` + alasan di kartu; tooltip/panel menjelaskan metrik yang tidak tersedia. |
| Error | Kartu error per bagian dengan tombol coba lagi; data lain tetap tampil. |
| Aksesibilitas | KPI dapat difokuskan dan dibaca screen reader sebagai “nilai, label, status, sumber, waktu”; grafik memiliki tabel alternatif. |

Keadaan tanpa izin memakai pesan penolakan yang tidak membocorkan data. Semua status penting disampaikan dengan teks atau ikon, bukan warna saja.

## 9. Keamanan, privasi, dan kepatuhan

- Hanya data workspace dan dataset yang diizinkan yang dibaca; pemeriksaan akses per profil.
- Tidak ada data pribadi mentah yang ditampilkan; caption hanya melalui F-09.
- Simpan analisis memeriksa role Analyst ke atas dan workspace.

Kontrol wajib mengikuti [protokol keamanan, privasi, dan kepatuhan](../../02-protocol/06-security-privacy-compliance-protocol.md), termasuk pemeriksaan otorisasi di server, isolasi workspace/dataset, dan larangan mencatat token atau data sensitif di log.

## 10. Observabilitas dan audit

- Log waktu muat per bagian, kode error, dan versi formula yang dipakai (tanpa nilai mentah).
- Audit event: `overview.analysis_saved`, `overview.analysis_deleted`.

Log dan audit event tidak boleh memuat token, payload mentah yang sensitif, atau data pribadi yang tidak diperlukan. ID korelasi (workspace, profil, pekerjaan, atau perhitungan) dipakai agar kejadian dapat ditelusuri.

## 11. Dependensi dan asumsi

- **Dependensi:** F-06 (dan data dari F-04/F-05; F-01/F-02).
- **Dibutuhkan oleh:** F-10, F-12, F-14, F-18, F-19.
- **Urutan bangun:** 6 dari 21. Fitur ini tidak boleh dimulai sebelum dependensi yang relevan berstatus `Selesai` dan pengguna memberi persetujuan eksplisit.
- **Asumsi dan keputusan terkait:**
  - Formula default adalah `er_followers_snapshot` dengan snapshot terbaru pada/sebelum akhir periode; pengguna dapat mengganti.
  - Jumlah post yang dianalisis dihitung dari post dalam periode berdasarkan `published_at` (bukan tanggal snapshot metrik); aturan ini konsisten dipakai di F-09/F-10.
  - Tren ringkas di overview adalah ringkasan F-11; grafik lengkap ada di sana.

## 12. Acceptance criteria

| ID | Given / When / Then | FR | Jenis | Rencana bukti |
|---|---|---|---|---|
| AC-07-01 | **Given** profil dengan data 45 hari, **when** overview dibuka, **then** rentang default 30 hari tampil, dapat diganti ke 90 hari, dan angka berubah konsisten dengan rentang yang dipilih. | FR-07-01 | Fungsional | E2E-07-01, AT-07-01 |
| AC-07-02 | **Given** data lengkap dalam periode, **when** overview dimuat, **then** semua KPI tampil dengan angka yang cocok dengan mesin F-06/F-08, label sumber, waktu, dan status; mengklik KPI membuka detail definisi/perhitungan. | FR-07-02 | Fungsional | E2E-07-01, AT-07-02 |
| AC-07-03 | **Given** profil tanpa snapshot followers, **when** overview dibuka, **then** KPI followers dan ER by followers menampilkan `N/A` dengan alasan; total interaksi yang tersedia tetap dihitung dari metrik yang ada. | FR-07-03 | Data | E2E-07-02, AT-07-03 |
| AC-07-04 | **Given** 5 post dengan likes dan comments tersedia, 1 post tanpa metrik interaksi, **when** total interaksi dihitung, **then** total adalah jumlah 4 komponen dari 5 post, 1 post dikecualikan dengan alasan, dan daftar komponen tampil. | FR-07-04 | Formula | E2E-07-03, AT-07-04 |
| AC-07-05 | **Given** interaksi post `[10, 20, 1000]` dan satu post tanpa metrik, **when** overview dimuat, **then** rata-rata 343,33 dan median 20 ditampilkan dengan keterangan 3 dihitung, 1 dikecualikan, dan outlier tidak dihapus diam-diam. | FR-07-05 | Formula | E2E-07-03, AT-07-05 |
| AC-07-06 | **Given** 6 post dengan 2 post tanpa saves, **when** panel cakupan dibuka, **then** tertulis `saves: tersedia 4, unsupported 2` dengan alasan platform/izin dan tautan ke post terkait. | FR-07-06 | Data | E2E-07-04, AT-07-06 |
| AC-07-07 | **Given** snapshot terakhir 8 hari lalu, **when** overview dimuat, **then** label `Stale` dan “data terakhir 8 hari lalu” tampil di dekat KPI followers, dan nilainya tidak dihapus. | FR-07-07 | Data | E2E-07-04, AT-07-07 |
| AC-07-08 | **Given** hanya satu snapshot followers, **when** overview dimuat, **then** tidak ada garis tren yang dibuat dari satu titik; pesan “minimal dua snapshot untuk melihat tren” tampil. | FR-07-08 | Data | E2E-07-05, AT-07-08 |
| AC-07-09 | **Given** snapshot followers hanya ada 3 hari setelah akhir periode, **when** ER by followers dihitung dengan default, **then** hasilnya `N/A` dengan alasan `no_follower_snapshot`; memilih snapshot tersebut secara eksplisit menampilkan peringatan bahwa snapshot berada setelah periode. | FR-07-09 | Formula | E2E-07-06, AT-07-09 |
| AC-07-10 | **Given** Analyst menyimpan overview dengan formula ER by Reach, **when** dibuka kembali, **then** konfigurasi dan hasil tersimpan tampil konsisten; Viewer tidak melihat tombol simpan dan endpoint simpan ditolak 403. | FR-07-10 | Keamanan | E2E-07-07, AT-07-10 |
| AC-07-11 | **Given** layanan tren gagal sementara KPI berhasil dimuat, **when** halaman dimuat, **then** KPI tampil normal, panel tren menampilkan error dengan tombol coba lagi, dan tidak ada 0 palsu. | FR-07-11 | Kegagalan | AT-07-11 |

Setiap `AC-07-nn` wajib memiliki uji otomatis `AT-07-nn` yang lulus saat implementasi dan, bila dirujuk, skenario E2E terkait. Kolom “Rencana bukti” adalah rencana verifikasi, bukan bukti yang sudah dijalankan.

## 13. Rencana uji end-to-end

| ID | Skenario | Data | Langkah | Hasil yang diharapkan | AC |
|---|---|---|---|---|---|
| E2E-07-01 | Overview data lengkap | Profil demo/ impor dengan snapshot dan 6 post | Buka profil → overview default 30 hari → periksa KPI → klik KPI ER. | Semua KPI tampil dengan sumber/waktu; detail ER menampilkan formula, numerator, denominator, dan cakupan yang sama dengan angka KPI. | AC-07-01, AC-07-02 |
| E2E-07-02 | Tanpa snapshot / metrik hilang | Profil tanpa snapshot dan post tanpa interaksi | Buka overview. | Followers/ER N/A dengan alasan; tidak ada 0, NaN, atau Infinity. | AC-07-03 |
| E2E-07-03 | Total, rata-rata, median dengan pengecualian | Post interactions [10,20,1000], satu tanpa metrik | Buka overview → periksa rincian. | Total 1030, rata-rata 343,33, median 20, 3 dihitung/1 dikecualikan, daftar metrik penyusun tampil. | AC-07-04, AC-07-05 |
| E2E-07-04 | Cakupan dan kesegaran | 6 post dengan 2 tanpa saves; snapshot 8 hari | Buka panel cakupan dan periksa label kesegaran. | Cakupan saves 4 tersedia/2 unsupported; label stale dan umur data tampil. | AC-07-06, AC-07-07 |
| E2E-07-05 | Tren dengan satu snapshot | Satu snapshot | Buka overview. | Tidak ada garis tren karangan; pesan minimal dua snapshot muncul. | AC-07-08 |
| E2E-07-06 | Snapshot setelah periode | Data periode Januari, snapshot Februari | Hitung ER by followers default; pilih snapshot Februari eksplisit. | Default N/A; pilihan eksplisit memberi peringatan dan hasil dengan penanda. | AC-07-09 |
| E2E-07-07 | Simpan analisis dan RBAC | Analyst dan Viewer | Analyst menyimpan; Viewer mencoba menyimpan lewat UI/endpoint. | Analyst berhasil; Viewer ditolak 403. | AC-07-10 |

Selain skenario di atas, setiap `AC-07-nn` wajib memiliki uji otomatis `AT-07-nn` yang mencakup jalur normal dan minimal satu jalur negatif yang relevan. Level uji (unit/integrasi/kontrak/E2E) ditetapkan saat implementasi dan dicatat di artefak bersama hasil eksekusinya. Skenario belum dijalankan pada baseline dokumentasi.

## 14. Kasus batas dan negatif wajib

- Periode memiliki nol post → jumlah post 0 valid, total interaksi N/A (tidak ada post) atau 0? **Aturan:** total interaksi = N/A untuk “tidak ada post dengan metrik”, bukan 0; UI menjelaskan “tidak ada post dalam periode”.
- Post diterbitkan di batas tengah malam zona waktu pengguna harus masuk periode yang benar sesuai aturan `[start, end)`.
- Snapshot followers tepat pada akhir periode dianggap memenuhi aturan “pada/sebelum akhir periode”.
- Metrik interaksi dengan nilai 0 pada semua post menghasilkan total 0 dan ER 0% yang valid — bukan N/A.
- Profil diarsipkan tetap dapat dibuka overview-nya dengan penanda arsip.

Kasus tambahan yang wajib diuji untuk semua fitur: akses lintas workspace, peran tanpa izin, ID yang tidak ada, input kosong, payload melebihi batas, kegagalan dependensi, percobaan ulang, dan data demo yang tidak boleh bercampur dengan data nyata.

## 15. Risiko dan pertanyaan terbuka

**Risiko:**

- Definisi “jumlah post yang dianalisis” (berdasarkan tanggal publish vs tanggal snapshot) harus konsisten dengan F-09/F-10; spec menetapkan `published_at` dalam periode.
- Terlalu banyak kartu dapat membingungkan; hierarki visual harus mengutamakan KPI inti dan status data.
- Keterbatasan snapshot (D-007) mungkin mengejutkan pengguna yang hanya punya snapshot setelah periode; pesan bantuan harus jelas.

**Pertanyaan terbuka:**

- Ambang kesegaran (F-06) dan definisi zona waktu periode perlu diuji dengan pengguna saat F-01/F-06.

Pertanyaan terbuka yang menghambat implementasi wajib diselesaikan atau dijadikan asumsi tertulis di decision log sebelum fitur dimulai. Lihat juga [daftar pertanyaan terbuka](../../00-governance/assumptions-and-open-questions.md).

## 16. Di luar lingkup / ditunda

- Benchmark terhadap profil lain di overview (F-12), skor internal (F-18), ringkasan AI (F-19.

## 17. Audit dokumen

Audit baseline ini hanya memeriksa dokumen, bukan perilaku aplikasi.

- [x] Metadata dan bagian 1–17 lengkap; tidak ada placeholder.
- [x] 11 FR, 11 AC, dan 7 E2E bernomor urut; setiap FR memiliki AC; setiap AC memiliki rencana bukti otomatis `AT-07-nn` dan/atau E2E; setiap rujukan AC pada E2E valid.
- [x] Aturan data kanonik, provenance, missing vs nol, keamanan, dan keadaan UI tercantum.
- [x] Status dokumen dan implementasi konsisten dengan [STATUS.md](../../STATUS.md); seluruh tautan relatif valid.
- [x] Tidak ada klaim bahwa fitur sudah diimplementasikan atau diuji.

**Hasil:** Lulus audit dokumen baseline — lihat [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md) dan [laporan baseline](../../reports/000-dokumentasi-baseline-report.md). Status ini tidak menyatakan fitur aplikasi lulus audit atau siap dipakai.

Kembali ke [katalog fitur](../README.md) · [artefak fitur](artifact.md) · [status](../../STATUS.md).
