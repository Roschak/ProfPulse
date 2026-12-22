# F-10 — Performance Dashboard

| Field | Nilai |
|---|---|
| ID | F-10 |
| Fase | MVP |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Sumber PRD | §5.4, §6.3, §10 (A05, A07) |
| Dependensi | F-07, F-08, F-09, F-11 (dan F-06) |
| Dibutuhkan oleh | F-12, F-14, F-19 |
| Urutan bangun | 10 |
| Terakhir diperbarui | 2026-12-22 |

Dokumen terkait: [katalog fitur](../README.md) · [status](../../STATUS.md) · [PRD data & metrik](../../01-prd/04-data-and-metric-requirements.md) · [protokol provenance & metrik](../../02-protocol/05-data-provenance-and-metric-protocol.md) · [glosarium](../../00-governance/glossary.md) · [decision log](../../00-governance/decision-log.md) · [PRD sumber](../../../ProfPulse_Master_Feature_PRD.md).

## 1. Tujuan dan hasil pengguna

**Tujuan.** Menyatukan KPI, tren, post terbaik/terburuk, perbandingan jenis konten, dan status kesegaran dalam satu dashboard yang dapat difilter. Dashboard adalah ringkasan kerja, bukan sumber logika baru: semua angka berasal dari F-06, F-07, F-08, F-09, dan F-11. Tujuan utamanya adalah orientasi cepat: pengguna melihat apa yang terjadi dalam periode terpilih, seberapa lengkap datanya, dan ke mana harus meninjau lebih dalam.

**Hasil yang diharapkan:**

- Pengguna dapat mengganti filter dan melihat semua widget berubah konsisten terhadap definisi yang sama.
- Setiap KPI/grafik membawa sumber, cakupan, dan kesegaran; tidak ada angka yang tampil tanpa konteks.
- Keadaan kosong, parsial, dan error tidak pernah diganti dengan nol atau tren karangan.

## 2. Lingkup

**Termasuk:**

- Filter global: rentang tanggal, platform, profil, jenis konten, kampanye/tag, sumber data, metrik; filter aktif terlihat dan dapat di-reset.
- Kartu KPI: followers, jumlah post, total/rata-rata/median interaksi, ER terpilih, kelengkapan data.
- Grafik tren: ER, followers, interaksi, views/reach bila tersedia.
- Daftar post berperforma terbaik dan terendah, perbandingan jenis konten, status kesegaran/sinkronisasi.
- Tautan ke detail, ekspor dashboard melalui F-14.

**Tidak termasuk:**

- Eksplorasi tabel post penuh (F-09).
- Perbandingan multi-profil (F-12).
- Pembuatan formula baru; dashboard hanya menampilkan formula yang tersedia di F-08.
- Konfigurasi layout drag-and-drop dan widget kustom pengguna.

## 3. Aktor, izin, dan matriks akses

| Aksi | Owner | Admin | Analyst | Viewer | Catatan |
|---|---|---|---|---|---|
| Melihat dashboard | Ya | Ya | Ya | Ya | Sesuai workspace/dataset. |
| Mengubah filter dan menyimpan tampilan dashboard | Ya | Ya | Ya | Tidak | Viewer dapat memfilter sementara lewat URL. |
| Mengekspor tampilan dashboard | Ya | Ya | Ya | Tidak | Lewat F-14. |

Izin di atas adalah syarat produk; penolakan wajib terjadi di server, bukan hanya dengan menyembunyikan kontrol UI.

## 4. Kebutuhan fungsional

Semua kebutuhan di bawah ini berprioritas **Wajib** untuk fase yang dinyatakan, kecuali bila sebuah kebutuhan secara eksplisit menyebut ketergantungan pada fitur lain. ID kebutuhan tidak boleh dipakai ulang untuk hal yang berbeda.

| ID | Kebutuhan | Prioritas | Jenis | AC |
|---|---|---|---|---|
| FR-10-01 | Dashboard menyediakan filter global: rentang tanggal (default 30 hari), platform, profil, jenis konten, kampanye/tag, sumber data, dan metrik; filter berlaku untuk semua widget dan ditampilkan sebagai chip aktif yang dapat dihapus satu per satu atau di-reset. | Wajib | Fungsional | AC-10-01 |
| FR-10-02 | Kartu KPI menampilkan followers pada snapshot terpilih, jumlah post dianalisis, total interaksi, rata-rata dan median interaksi per post, ER untuk formula terpilih, serta persentase kelengkapan data; setiap kartu menunjukkan sumber, waktu data, dan status (lengkap/parsial/N/A) dengan tautan ke definisi. | Wajib | Fungsional | AC-10-02 |
| FR-10-03 | Dashboard menampilkan grafik tren ER, followers, interaksi, dan views/reach bila metrik tersedia; grafik hanya memakai titik snapshot bertanggal yang ada, memberi label sumber/kesegaran, dan menampilkan keadaan “data belum cukup” untuk tren yang tidak dapat dibentuk (mis. < 2 titik). | Wajib | Data | AC-10-03 |
| FR-10-04 | Dashboard menampilkan daftar post berperforma terbaik dan terendah (default 5) untuk metrik ranking yang dipilih; setiap daftar menyebut metrik, formula/versi (bila ER), jumlah post yang dapat diranking, dan post yang dikecualikan. Daftar tidak boleh menyatakan sebab-akibat. | Wajib | Fungsional | AC-10-04 |
| FR-10-05 | Dashboard menampilkan perbandingan jenis konten (jumlah post, sampel valid, median dan rata-rata interaksi/ER, cakupan) dalam tabel/grafik yang menyebut jumlah sampel; jenis tanpa data valid ditampilkan sebagai N/A, bukan nol. | Wajib | Data | AC-10-05 |
| FR-10-06 | Panel status data menampilkan waktu data terbaru, label kesegaran, sumber yang dipakai, konflik yang belum ditinjau (jumlah), dan status sinkronisasi terakhir bila koneksi API ada; bila belum ada koneksi/sinkronisasi, panel menyatakan itu secara eksplisit, bukan menampilkan sukses palsu. | Wajib | Data | AC-10-06 |
| FR-10-07 | Semua filter dan konfigurasi dashboard disimpan di URL atau tampilan tersimpan (Analyst+); membuka URL yang sama menghasilkan filter, urutan, dan angka yang sama. Tampilan tersimpan mencatat versi formula dan dataset. | Wajib | Fungsional | AC-10-07 |
| FR-10-08 | Kegagalan memuat satu widget tidak menggagalkan seluruh dashboard dan tidak menampilkan angka nol pengganti; widget yang gagal menampilkan pesan error dan tombol coba lagi, widget lain tetap menampilkan data yang berhasil dimuat. | Wajib | Kegagalan | AC-10-08 |
| FR-10-09 | Analyst ke atas dapat mengekspor tampilan dashboard saat ini melalui F-14 (PDF ringkasan dan/atau data CSV/XLSX) dengan filter, periode, sumber, kesegaran, formula, dan label yang sama seperti yang terlihat. | Wajib | Fungsional | AC-10-09 |
| FR-10-10 | Konten dashboard mengikuti workspace dan dataset aktif; Viewer hanya membaca; data demo tidak dicampur dengan data nyata dalam satu widget gabungan. Semua grafik memiliki alternatif tabel/teks, status tidak hanya warna, dan widget dapat dinavigasi keyboard. | Wajib | Aksesibilitas | AC-10-10 |

## 5. Alur pengguna

### 5.1 Alur utama

1. Pengguna membuka Dashboard; filter default 30 hari untuk semua profil/data non-demo workspace.
2. Dashboard memuat KPI, tren, post terbaik/terendah, jenis konten, dan status data dari mesin kanonik.
3. Pengguna mempersempit filter; semua widget dihitung ulang dan chip filter diperbarui.
4. Pengguna membuka detail (overview, post, kalkulator, histori) atau mengekspor ringkasan melalui F-14.

### 5.2 Alur alternatif dan gagal

- Workspace belum berisi data → dashboard kosong dengan panduan menambah profil/impor/demo; tidak ada KPI nol.
- Filter terlalu sempit → widget menampilkan N/A/“tidak ada post” dengan alasan, bukan error.
- Satu layanan widget gagal → hanya widget itu yang error.
- Data demo dipilih → semua widget menampilkan banner demo.

## 6. Data dan kontrak

- Tidak ada tabel KPI terpisah yang menjadi sumber angka; dashboard adalah komposisi read model dari F-06/F-07/F-08/F-09/F-11.
- `DashboardView` (tampilan tersimpan): `id`, `workspace_id`, `name`, `filters_json`, `formula_key`, `formula_version`, `dataset`, `created_by`, `created_at`.
- Filter tanggal memakai `[start, end)` dalam UTC setelah konversi zona waktu workspace; label periode yang ditampilkan menjelaskan tanggal lokal yang tercakup.

Kontrak data mengikuti aturan kanonik di [PRD data & metrik §4–§6](../../01-prd/04-data-and-metric-requirements.md): nilai hilang atau tidak didukung disimpan sebagai `NULL` dengan status/alasan, nol terukur disimpan sebagai `0`, setiap rekaman membawa provenance, dan data demo tidak dicampur dengan data nyata. Implementasi wajib menetapkan skema, tipe, indeks, dan constraint yang mewujudkan aturan ini sebelum endpoint atau UI dianggap selesai.

## 7. Aturan bisnis dan formula

- Dashboard tidak boleh memiliki logika ER/agregasi sendiri; semua panggilan ke F-08/F-06.
- Widget tidak boleh diam-diam menghapus filter global; setiap pengecualian harus diberi label lokal (mis. widget jenis konten selalu mengabaikan filter jenis konten agar semua jenis terlihat) dan dijelaskan.
- Default pengecualian: filter `jenis konten` tidak diterapkan pada widget perbandingan jenis konten (agar semua jenis tampil), tetapi periode/profil/platform tetap diterapkan; label widget menyebutkannya.
- Angka pada dashboard dan ekspornya harus identik untuk filter dan dataset yang sama.

Setiap formula yang menghasilkan angka wajib menyimpan `formula_key`, versi, input, cakupan metrik, dan status hasil (`value`, `partial`, `not_available`). Pembulatan hanya dilakukan pada lapisan tampilan/ekspor; perhitungan memakai nilai penuh. Tidak ada `Infinity`, `NaN`, atau nilai pengganti untuk data yang hilang.

## 8. Keadaan UI, error, dan aksesibilitas

| Keadaan / aspek | Perilaku wajib |
|---|---|
| Loading | Skeleton per widget; filter tetap dapat diubah. |
| Kosong | Panduan tiga jalur data; tidak ada grafik kosong yang tampak seperti nol. |
| Parsial | KPI parsial dan widget dengan pengecualian menampilkan status/alasan. |
| Error | Error per widget dengan coba lagi; pengaturan filter tetap. |
| Aksesibilitas | Setiap grafik memiliki tab tabel/teks; filter berlabel; fokus tidak hilang setelah filter berubah. |

Keadaan tanpa izin memakai pesan penolakan yang tidak membocorkan data. Semua status penting disampaikan dengan teks atau ikon, bukan warna saja.

## 9. Keamanan, privasi, dan kepatuhan

- Semua query dashboard memakai workspace dari sesi; filter profil/platform tidak boleh memperluas akses ke workspace lain.
- Tampilan tersimpan tidak menyimpan data mentah; hanya konfigurasi.
- Ekspor melalui mesin F-14 memakai otorisasi dan tautan aman.

Kontrol wajib mengikuti [protokol keamanan, privasi, dan kepatuhan](../../02-protocol/06-security-privacy-compliance-protocol.md), termasuk pemeriksaan otorisasi di server, isolasi workspace/dataset, dan larangan mencatat token atau data sensitif di log.

## 10. Observabilitas dan audit

- Log waktu muat per widget, kode error, jumlah baris yang diproses; tanpa nilai mentah sensitif.
- Audit event: `dashboard.view_saved`, `dashboard.view_deleted`, `dashboard.export_requested`.

Log dan audit event tidak boleh memuat token, payload mentah yang sensitif, atau data pribadi yang tidak diperlukan. ID korelasi (workspace, profil, pekerjaan, atau perhitungan) dipakai agar kejadian dapat ditelusuri.

## 11. Dependensi dan asumsi

- **Dependensi:** F-07, F-08, F-09, F-11 (dan F-06).
- **Dibutuhkan oleh:** F-12, F-14, F-19.
- **Urutan bangun:** 10 dari 21. Fitur ini tidak boleh dimulai sebelum dependensi yang relevan berstatus `Selesai` dan pengguna memberi persetujuan eksplisit.
- **Asumsi dan keputusan terkait:**
  - Jumlah widget awal tetap (tanpa builder kustom) sudah memenuhi PRD 5.4.
  - Sinkronisasi API baru ada di V1; panel status pada MVP menyatakan belum ada sinkronisasi untuk workspace tanpa koneksi.
  - Tren ER di dashboard memakai ER per post yang sama dengan F-08 untuk post dalam bucket waktu.

## 12. Acceptance criteria

| ID | Given / When / Then | FR | Jenis | Rencana bukti |
|---|---|---|---|---|
| AC-10-01 | **Given** dashboard berisi data dua platform, **when** pengguna memilih platform YouTube dan 90 hari, **then** semua widget dihitung ulang hanya untuk YouTube/90 hari, chip filter tampil, dan reset mengembalikan default. | FR-10-01 | Fungsional | E2E-10-01, AT-10-01 |
| AC-10-02 | **Given** filter dengan data lengkap sebagian, **when** dashboard dimuat, **then** setiap KPI menampilkan angka atau N/A, status, sumber, waktu, dan tautan detail; angka identik dengan F-07/F-08 untuk filter yang sama. | FR-10-02 | Fungsional | E2E-10-01, AT-10-02 |
| AC-10-03 | **Given** hanya satu snapshot followers, **when** dashboard dimuat, **then** kartu tren followers menampilkan nilai dan pesan minimal dua snapshot, tanpa garis tren yang dikarang. | FR-10-03 | Data | E2E-10-02, AT-10-03 |
| AC-10-04 | **Given** 20 post dengan 3 tanpa metrik likes, **when** daftar terbaik/terendah likes ditampilkan, **then** masing-masing berisi 5 post valid, tertulis 17 dapat diranking/3 dikecualikan, dan tidak ada klaim kausal. | FR-10-04 | Fungsional | E2E-10-03, AT-10-04 |
| AC-10-05 | **Given** filter berisi video dan image, **when** widget jenis konten dibuka, **then** kedua jenis tampil dengan n sampel masing-masing; jenis tanpa metrik menampilkan N/A dan tidak masuk peringkat. | FR-10-05 | Data | E2E-10-03, AT-10-05 |
| AC-10-06 | **Given** workspace tanpa koneksi API, **when** panel status dibuka, **then** tertulis `Belum ada koneksi API` dan sumber data impor/demo yang ada; **given** koneksi dengan sync terakhir gagal, **then** kegagalan dan waktu upaya terakhir tampil tanpa menghapus data valid. | FR-10-06 | Data | E2E-10-04, AT-10-06 |
| AC-10-07 | **Given** Analyst menyimpan tampilan `Q1 YouTube`, **when** URL dibuka ulang oleh anggota workspace yang sama, **then** filter dan metrik yang sama dimuat; Viewer dapat membuka URL filter sementara tetapi tidak dapat menyimpan tampilan (403). | FR-10-07 | Fungsional | E2E-10-05, AT-10-07 |
| AC-10-08 | **Given** layanan tren gagal sementara KPI dan daftar post berhasil, **when** dashboard dimuat, **then** KPI/post tampil normal, widget tren menampilkan error yang dapat dicoba ulang, dan tidak ada 0 palsu. | FR-10-08 | Kegagalan | E2E-10-06, AT-10-08 |
| AC-10-09 | **Given** dashboard terfilter, **when** pengguna mengekspor ringkasan, **then** file memuat filter/periode yang sama, angka yang sama, dan footer provenance/kesegaran; data demo berlabel demo. | FR-10-09 | Fungsional | E2E-10-06, AT-10-09 |
| AC-10-10 | **Given** workspace berisi data demo dan impor, **when** dashboard dibuka, **then** pemilih dataset memisahkan keduanya dan tidak ada widget total gabungan; **given** mode keyboard, **then** semua filter dan tab grafik/tabel dapat diakses dan status terbaca. | FR-10-10 | Aksesibilitas | E2E-10-05, AT-10-10 |

Setiap `AC-10-nn` wajib memiliki uji otomatis `AT-10-nn` yang lulus saat implementasi dan, bila dirujuk, skenario E2E terkait. Kolom “Rencana bukti” adalah rencana verifikasi, bukan bukti yang sudah dijalankan.

## 13. Rencana uji end-to-end

| ID | Skenario | Data | Langkah | Hasil yang diharapkan | AC |
|---|---|---|---|---|---|
| E2E-10-01 | Filter global konsisten | Dua platform, 90 hari data | Buka dashboard → pilih YouTube + 90 hari → bandingkan KPI/tren dengan F-07/F-08. | Semua widget berubah sesuai filter; angka inti identik dengan fitur sumber; chip filter tampil. | AC-10-01, AC-10-02 |
| E2E-10-02 | Tren tanpa cukup titik | Satu snapshot followers | Buka dashboard. | Widget followers menampilkan nilai + pesan minimal dua snapshot; tidak ada garis karangan. | AC-10-03 |
| E2E-10-03 | Top/bottom dan pengecualian | 20 post, 3 tanpa likes | Buka daftar terbaik/terendah untuk likes. | Masing-masing 5 post valid; 17 dapat diranking/3 dikecualikan; tanpa klaim kausal. | AC-10-04, AC-10-05 |
| E2E-10-04 | Status data tanpa koneksi | Workspace impor tanpa API | Buka panel status data. | Tertulis belum ada koneksi API; sumber impor/demo dan kesegaran tampil; tidak ada status sukses palsu. | AC-10-06 |
| E2E-10-05 | Simpan/buka tampilan dan RBAC | Analyst dan Viewer | Analyst menyimpan tampilan; buka URL; Viewer mencoba menyimpan. | Filter dan angka sama saat dibuka ulang; Viewer ditolak 403. | AC-10-07, AC-10-10 |
| E2E-10-06 | Widget gagal dan ekspor | Simulasi kegagalan tren; dashboard terfilter | Muat dashboard; ekspor ringkasan. | Hanya widget tren error; tidak ada 0 palsu; file ekspor memuat filter/provenance/angka sama. | AC-10-08, AC-10-09 |

Selain skenario di atas, setiap `AC-10-nn` wajib memiliki uji otomatis `AT-10-nn` yang mencakup jalur normal dan minimal satu jalur negatif yang relevan. Level uji (unit/integrasi/kontrak/E2E) ditetapkan saat implementasi dan dicatat di artefak bersama hasil eksekusinya. Skenario belum dijalankan pada baseline dokumentasi.

## 14. Kasus batas dan negatif wajib

- Filter jenis konten + widget perbandingan jenis konten: pengecualian harus dijelaskan agar pengguna tidak mengira bug.
- Filter kampanye ketika belum ada kampanye (F-13 belum dibangun): opsi tidak tampil atau dijelaskan belum tersedia; jangan error.
- Perubahan zona waktu workspace setelah tampilan tersimpan dapat menggeser batas periode; tampilan harus menampilkan periode efektif saat dibuka.
- Dataset demo dipilih → semua tautan detail membawa konteks dataset demo.

Kasus tambahan yang wajib diuji untuk semua fitur: akses lintas workspace, peran tanpa izin, ID yang tidak ada, input kosong, payload melebihi batas, kegagalan dependensi, percobaan ulang, dan data demo yang tidak boleh bercampur dengan data nyata.

## 15. Risiko dan pertanyaan terbuka

**Risiko:**

- Dashboard dapat menjadi lambat bila setiap widget memanggil kalkulasi berat; caching dan batas volume diuji saat implementasi.
- Pengecualian filter pada widget jenis konten berpotensi membingungkan; label dan tooltip wajib.
- Angka dashboard bisa berbeda dari ekspor bila pembulatan tidak konsisten; satu formatter dipakai bersama.

**Pertanyaan terbuka:**

- Metrik default yang ditampilkan jika workspace memiliki banyak metrik; baseline: interaksi + ER by followers snapshot.

Pertanyaan terbuka yang menghambat implementasi wajib diselesaikan atau dijadikan asumsi tertulis di decision log sebelum fitur dimulai. Lihat juga [daftar pertanyaan terbuka](../../00-governance/assumptions-and-open-questions.md).

## 16. Di luar lingkup / ditunda

- Layout kustom, widget AI, alert widget, dan dashboard publi.

## 17. Audit dokumen

Audit baseline ini hanya memeriksa dokumen, bukan perilaku aplikasi.

- [x] Metadata dan bagian 1–17 lengkap; tidak ada placeholder.
- [x] 10 FR, 10 AC, dan 6 E2E bernomor urut; setiap FR memiliki AC; setiap AC memiliki rencana bukti otomatis `AT-10-nn` dan/atau E2E; setiap rujukan AC pada E2E valid.
- [x] Aturan data kanonik, provenance, missing vs nol, keamanan, dan keadaan UI tercantum.
- [x] Status dokumen dan implementasi konsisten dengan [STATUS.md](../../STATUS.md); seluruh tautan relatif valid.
- [x] Tidak ada klaim bahwa fitur sudah diimplementasikan atau diuji.

**Hasil:** Lulus audit dokumen baseline — lihat [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md) dan [laporan baseline](../../reports/000-dokumentasi-baseline-report.md). Status ini tidak menyatakan fitur aplikasi lulus audit atau siap dipakai.

Kembali ke [katalog fitur](../README.md) · [artefak fitur](artifact.md) · [status](../../STATUS.md).
