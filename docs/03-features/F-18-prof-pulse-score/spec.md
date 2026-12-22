# F-18 — ProfPulse Score

| Field | Nilai |
|---|---|
| ID | F-18 |
| Fase | V2 |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Sumber PRD | §5.10, §10 (A14) |
| Dependensi | F-06, F-08, F-09, F-11 |
| Dibutuhkan oleh | F-20 (opsional), F-19 |
| Urutan bangun | 19 |
| Terakhir diperbarui | 2026-12-22 |

Dokumen terkait: [katalog fitur](../README.md) · [status](../../STATUS.md) · [PRD data & metrik](../../01-prd/04-data-and-metric-requirements.md) · [protokol provenance & metrik](../../02-protocol/05-data-provenance-and-metric-protocol.md) · [glosarium](../../00-governance/glossary.md) · [decision log](../../00-governance/decision-log.md) · [PRD sumber](../../../ProfPulse_Master_Feature_PRD.md).

## 1. Tujuan dan hasil pengguna

**Tujuan.** Menyediakan skor internal opsional yang membantu pengguna membandingkan profil dengan kriteria yang mereka pilih: engagement, median interaksi, tren pertumbuhan, konsistensi posting, dan cakupan data. Skor ini milik ProfPulse, bukan skor platform, dan bukan jaminan keberhasilan kampanye. Karena setiap bobot dapat diubah, skor harus sepenuhnya dapat dijelaskan: komponen, nilai mentah, normalisasi, target, bobot, versi konfigurasi, serta keyakinan/coverage yang ditampilkan terpisah dari skor.

**Hasil yang diharapkan:**

- Pengguna dapat memahami dari mana skor berasal dan mengubah bobot sesuai prioritas kampanye.
- Profil dengan data tidak cukup tidak diberi skor (atau tidak diberi skor tanpa label keyakinan rendah yang jelas).
- Skor tidak pernah disebut skor resmi platform atau dipakai sebagai satu-satunya dasar keputusan tanpa konteks.

## 2. Lingkup

**Termasuk:**

- Konfigurasi skor workspace: bobot komponen, target/benchmark internal, ambang keyakinan; versi konfigurasi.
- Perhitungan skor 0–100 untuk profil dari data kanonik: ER, median interaksi, tren pertumbuhan, konsistensi posting, cakupan data.
- Tampilan breakdown, penjelasan, confidence, dan hasil N/A untuk data tidak cukup.
- Perbandingan skor antar-profil dalam kondisi komparabel (opsional di F-12) dan ekspor penjelasan melalui F-14.

**Tidak termasuk:**

- Skor resmi platform, prediksi viralitas, atau prediksi ROI kampanye.
- Machine learning yang tidak dapat dijelaskan; baseline adalah formula linear berbobot.
- Menilai kualitas audiens/fake follower secara otomatis (F-17 flag tidak memengaruhi skor baseline).
- Skor untuk data demo yang ditampilkan seolah nyata (skor demo berlabel demo).

## 3. Aktor, izin, dan matriks akses

| Aksi | Owner | Admin | Analyst | Viewer | Catatan |
|---|---|---|---|---|---|
| Melihat skor dan penjelasannya | Ya | Ya | Ya | Ya (bila skor dihitung; tanpa data mentah sensitif) | Semua anggota workspace. |
| Mengubah bobot/target skor | Ya | Ya | Tidak | Tidak | Perubahan konfigurasi workspace; tercatat dan berversi. |
| Menghitung/menyimpan skor | Ya | Ya | Ya | Tidak | Skor dihitung saat dibaca atau disimpan oleh Analyst+. |

Izin di atas adalah syarat produk; penolakan wajib terjadi di server, bukan hanya dengan menyembunyikan kontrol UI.

## 4. Kebutuhan fungsional

Semua kebutuhan di bawah ini berprioritas **Wajib** untuk fase yang dinyatakan, kecuali bila sebuah kebutuhan secara eksplisit menyebut ketergantungan pada fitur lain. ID kebutuhan tidak boleh dipakai ulang untuk hal yang berbeda.

| ID | Kebutuhan | Prioritas | Jenis | AC |
|---|---|---|---|---|
| FR-18-01 | Skor terdiri dari lima komponen yang dapat diberi bobot: `engagement_rate`, `median_interactions`, `growth_trend`, `posting_consistency`, dan `data_coverage`. Jumlah bobot aktif harus 100%; komponen dengan bobot 0 tidak dihitung tetapi tetap ditampilkan nilai/statusnya bila tersedia. | Wajib | Fungsional | AC-18-01 |
| FR-18-02 | Setiap komponen memiliki nilai mentah dan skor komponen 0–100 yang dihitung dengan aturan yang dinyatakan terhadap target/benchmark konfigurasi workspace: rasio nilai/target dibatasi 0–100. Target tidak boleh berasal dari ambang universal tersembunyi; nilai default harus dilabeli sebagai preset internal ProfPulse yang dapat diubah. | Wajib | Formula | AC-18-02 |
| FR-18-03 | Skor total = jumlah (bobot_i × skor_komponen_i) / 100, ditampilkan dengan satu desimal dan tanpa pembulatan antara; penjelasan menampilkan semua komponen, bobot, nilai mentah, target, skor komponen, versi rumus, versi konfigurasi, dan tanggal perhitungan. | Wajib | Formula | AC-18-03 |
| FR-18-04 | Skor tidak dihitung bila data tidak memenuhi syarat minimum: minimal satu snapshot followers valid untuk ER by followers, minimal 3 post valid untuk engagement/median, dan `data_coverage` ≥ 50% dari komponen yang dibobot; bila bobot pertumbuhan > 0, minimal 3 snapshot diperlukan; bila konsistensi > 0, periode minimal 28 hari dengan data publish. Bila syarat gagal, tampilkan `N/A` dengan daftar kekurangan, bukan skor rendah. | Wajib | Aturan bisnis | AC-18-04 |
| FR-18-05 | Keyakinan (confidence) dihitung terpisah dari skor berdasarkan cakupan data, ukuran sampel, dan kesegaran; label `low`/`medium`/`high` dengan ambang yang dapat dikonfigurasi. Skor dengan keyakinan rendah tetap ditampilkan dengan label menonjol dan peringatan bahwa keterbatasan data membatasi interpretasi. | Wajib | Formula | AC-18-05 |
| FR-18-06 | Pengguna berwenang dapat mengubah bobot dan target melalui UI; setiap perubahan membuat versi konfigurasi baru dengan riwayat (siapa, kapan, nilai lama/baru). Skor yang disimpan/diekspor mencatat versi konfigurasi dan tidak berubah ketika konfigurasi diubah; perhitungan baru memakai versi terbaru. | Wajib | Data | AC-18-06 |
| FR-18-07 | Skor selalu diberi label “ProfPulse Score (skor internal)” di UI, laporan, dan ekspor; tidak boleh disebut skor resmi platform, tidak boleh digunakan untuk mengklaim jaminan keberhasilan kampanye, dan tidak boleh disamakan dengan persentase fake follower. | Wajib | Kepatuhan | AC-18-07 |
| FR-18-08 | Perbandingan skor antar-profil hanya diizinkan bila profil memakai konfigurasi skor, versi rumus, periode, formula ER, dan dataset yang sama; bila berbeda, tampilkan peringatan/blocked dan jangan ranking. Skor bukan pengganti compatibility check F-12. | Wajib | Aturan bisnis | AC-18-08 |
| FR-18-09 | Data demo dapat memiliki skor untuk mendemonstrasikan fitur, tetapi selalu berlabel demo dan konfigurasi yang dipakai; skor demo tidak dicampur dengan skor data nyata dalam perbandingan/agregat. | Wajib | Data | AC-18-09 |
| FR-18-10 | Halaman skor menampilkan keadaan belum dikonfigurasi, data tidak cukup, keyakinan rendah, error, dan skor lengkap; tabel penjelasan dapat diakses keyboard, warna tidak menjadi satu-satunya penanda keyakinan, dan pengguna dapat melihat cara perhitungan tanpa membuka dokumen eksternal. | Wajib | Aksesibilitas | AC-18-10 |

## 5. Alur pengguna

### 5.1 Alur utama

1. Owner/Admin meninjau atau mengatur konfigurasi skor (bobot, target, ambang keyakinan); sistem menyimpan versi baru.
2. Pengguna membuka skor profil → sistem memeriksa syarat data dan menghitung komponen, skor, serta keyakinan dari F-06/F-08/F-09/F-11.
3. Pengguna membuka penjelasan untuk melihat nilai mentah, target, skor komponen, bobot, versi, dan kontribusi.
4. Analyst menyimpan/mengekspor skor beserta penjelasannya melalui F-14.

### 5.2 Alur alternatif dan gagal

- Data tidak cukup → N/A dengan daftar kekurangan; tidak ada skor rendah palsu.
- Keyakinan rendah → skor tampil dengan peringatan menonjol.
- Bobot tidak berjumlah 100% → validasi menolak.
- Skor tersimpan lama → tetap memakai konfigurasi/versi saat dihitung.

## 6. Data dan kontrak

- `ScoreConfig`: `id`, `workspace_id`, `version`, `weights_json`, `targets_json`, `confidence_thresholds_json`, `formula_key` (`profpulse_score`), `formula_version`, `created_by`, `created_at`, `is_active`.
- `ScoreResult` (bila disimpan): `id`, `workspace_id`, `profile_id`, `config_id`, `config_version`, `formula_version`, `period_start`, `period_end`, `dataset`, `component_values_json`, `component_scores_json`, `total_score`, `confidence`, `eligibility_status`, `reasons_json`, `computed_at`.
- Tidak ada skor yang disimpan sebagai metrik resmi platform; selalu sebagai turunan berlabel internal.

Kontrak data mengikuti aturan kanonik di [PRD data & metrik §4–§6](../../01-prd/04-data-and-metric-requirements.md): nilai hilang atau tidak didukung disimpan sebagai `NULL` dengan status/alasan, nol terukur disimpan sebagai `0`, setiap rekaman membawa provenance, dan data demo tidak dicampur dengan data nyata. Implementasi wajib menetapkan skema, tipe, indeks, dan constraint yang mewujudkan aturan ini sebelum endpoint atau UI dianggap selesai.

## 7. Aturan bisnis dan formula

- Formula baseline `profpulse_score@1`: linear berbobot, komponen dinormalisasi `min(100, max(0, (nilai/target)×100))`; growth negatif dapat menghasilkan komponen 0; target 0 tidak valid untuk komponen yang dihitung.
- Definisi komponen: ER dari `er_followers_snapshot` (snapshot terbaru pada/sebelum akhir periode); median interaksi per post dari F-09; growth_trend dari growth persen F-11; posting_consistency dari proporsi bucket mingguan dalam periode yang memiliki minimal satu post (dengan minimal 4 minggu); data_coverage dari persentase metrik/post yang tersedia untuk periode tersebut.
- Target dan bobot default adalah konfigurasi workspace yang harus ditampilkan dan disetujui saat F-18 dimulai; tidak ada target universal tersembunyi.
- Bila salah satu komponen berbobot > 0 tidak dapat dihitung, skor total N/A; tidak ada renormalisasi bobot diam-diam.
- Keyakinan tidak boleh dikalikan ke skor; keduanya terpisah.

Setiap formula yang menghasilkan angka wajib menyimpan `formula_key`, versi, input, cakupan metrik, dan status hasil (`value`, `partial`, `not_available`). Pembulatan hanya dilakukan pada lapisan tampilan/ekspor; perhitungan memakai nilai penuh. Tidak ada `Infinity`, `NaN`, atau nilai pengganti untuk data yang hilang.

## 8. Keadaan UI, error, dan aksesibilitas

| Keadaan / aspek | Perilaku wajib |
|---|---|
| Belum dikonfigurasi | Panduan mengatur bobot/target bila workspace belum memiliki konfigurasi aktif. |
| Tidak cukup data | N/A dengan daftar syarat yang belum terpenuhi. |
| Skor + penjelasan | Kartu skor internal, label keyakinan, breakdown, versi, dan tanggal. |
| Error | Error perhitungan tidak menampilkan angka parsial sebagai skor final. |
| Aksesibilitas | Breakdown berbentuk tabel semantik; keyakinan disampaikan lewat teks; tombol ubah konfigurasi dapat diakses keyboard. |

Keadaan tanpa izin memakai pesan penolakan yang tidak membocorkan data. Semua status penting disampaikan dengan teks atau ikon, bukan warna saja.

## 9. Keamanan, privasi, dan kepatuhan

- Konfigurasi skor dibatasi workspace; hanya Owner/Admin yang dapat mengubah.
- Skor tidak mengubah izin akses data mentah; Viewer hanya melihat skor dan penjelasan, bukan data audiens sensitif.
- Tidak ada data pribadi tambahan yang diperlukan untuk skor.

Kontrol wajib mengikuti [protokol keamanan, privasi, dan kepatuhan](../../02-protocol/06-security-privacy-compliance-protocol.md), termasuk pemeriksaan otorisasi di server, isolasi workspace/dataset, dan larangan mencatat token atau data sensitif di log.

## 10. Observabilitas dan audit

- Audit event: `score_config.created`, `score_config.updated`, `score.saved`; metadata versi dan aktor.
- Log perhitungan: profile_id, eligibility, durasi; tanpa nilai mentah sensitif.

Log dan audit event tidak boleh memuat token, payload mentah yang sensitif, atau data pribadi yang tidak diperlukan. ID korelasi (workspace, profil, pekerjaan, atau perhitungan) dipakai agar kejadian dapat ditelusuri.

## 11. Dependensi dan asumsi

- **Dependensi:** F-06, F-08, F-09, F-11.
- **Dibutuhkan oleh:** F-20 (opsional), F-19.
- **Urutan bangun:** 19 dari 21. Fitur ini tidak boleh dimulai sebelum dependensi yang relevan berstatus `Selesai` dan pengguna memberi persetujuan eksplisit.
- **Asumsi dan keputusan terkait:**
  - Lima komponen PRD sudah cukup untuk V2; komponen tambahan memerlukan change request dan versi formula baru.
  - Preset default bobot/target ditetapkan dan ditinjau saat F-18 disetujui; dokumen ini tidak menetapkan angka final yang dapat disalahartikan sebagai standar industri.
  - Posting consistency memakai bucket mingguan; detail zona waktu mengikuti F-11.

## 12. Acceptance criteria

| ID | Given / When / Then | FR | Jenis | Rencana bukti |
|---|---|---|---|---|
| AC-18-01 | **Given** Owner mengatur bobot 30/20/20/15/15, **when** konfigurasi disimpan, **then** total 100% dan versi konfigurasi baru tercatat; **when** total bobot 90% atau 110%, **then** validasi menolak dengan pesan jelas. | FR-18-01 | Fungsional | E2E-18-01, E2E-18-02, AT-18-01 |
| AC-18-02 | **Given** target ER 4% dan ER aktual 2%, **when** skor dihitung, **then** komponen ER bernilai 50 dengan rumus `min(100, 2/4 × 100)`; **when** ER 6%, **then** komponen 100 (capped), dan target/preset ditampilkan di penjelasan. | FR-18-02 | Formula | E2E-18-01, AT-18-02 |
| AC-18-03 | **Given** lima komponen dengan skor 80,60,70,50,90 dan bobot 30/20/20/15/15, **when** skor dihitung, **then** hasil 69,5 dan tabel penjelasan menunjukkan setiap kontribusi yang bila dijumlahkan sama dengan total. | FR-18-03 | Formula | E2E-18-01, AT-18-03 |
| AC-18-04 | **Given** profil dengan hanya 1 post valid, **when** skor diminta, **then** tampil N/A dan alasan “minimal 3 post valid diperlukan”; **given** semua syarat terpenuhi, **then** skor dihitung. | FR-18-04 | Aturan bisnis | E2E-18-03, AT-18-04 |
| AC-18-05 | **Given** coverage 55% dan data 20 hari, **when** skor dihitung, **then** skor tampil dengan label keyakinan rendah dan peringatan; **given** coverage 95%, sampel cukup, data segar, **then** keyakinan tinggi; label tidak mengubah angka skor. | FR-18-05 | Formula | E2E-18-04, AT-18-05 |
| AC-18-06 | **Given** skor tersimpan dengan konfigurasi v1, **when** Owner mengubah bobot ke v2, **then** skor tersimpan tetap menampilkan v1 dan skor baru memakai v2; riwayat perubahan dapat dibaca. | FR-18-06 | Data | E2E-18-04, AT-18-06 |
| AC-18-07 | **Given** audit teks UI/laporan/ekspor, **when** diperiksa, **then** label “skor internal” muncul di dekat setiap angka skor dan tidak ada klaim skor resmi platform atau jaminan kampanye. | FR-18-07 | Kepatuhan | E2E-18-01, AT-18-07 |
| AC-18-08 | **Given** dua profil dihitung dengan konfigurasi skor berbeda, **when** dibandingkan, **then** sistem menandai tidak sebanding dan tidak menampilkan pemenang berdasarkan skor; **given** konfigurasi sama, **then** perbandingan dapat ditampilkan dengan label skor internal. | FR-18-08 | Aturan bisnis | E2E-18-05, AT-18-08 |
| AC-18-09 | **Given** profil demo dan profil impor, **when** pengguna mencoba membandingkan skor keduanya, **then** sistem menolak/memisahkan karena dataset berbeda. | FR-18-09 | Data | E2E-18-05, AT-18-09 |
| AC-18-10 | **Given** skor dengan keyakinan rendah, **when** halaman dibuka dengan screen reader, **then** label keyakinan dan alasannya terbaca; semua komponen/bobot dapat dijelajahi dengan keyboard. | FR-18-10 | Aksesibilitas | E2E-18-05, AT-18-10 |

Setiap `AC-18-nn` wajib memiliki uji otomatis `AT-18-nn` yang lulus saat implementasi dan, bila dirujuk, skenario E2E terkait. Kolom “Rencana bukti” adalah rencana verifikasi, bukan bukti yang sudah dijalankan.

## 13. Rencana uji end-to-end

| ID | Skenario | Data | Langkah | Hasil yang diharapkan | AC |
|---|---|---|---|---|---|
| E2E-18-01 | Hitung skor dengan konfigurasi diketahui | Fixture profil dengan komponen 80/60/70/50/90 dan bobot 30/20/20/15/15 | Atur konfigurasi → hitung skor → buka penjelasan. | Total 69,5; setiap komponen, bobot, target, kontribusi, versi, dan label internal tampil. | AC-18-01, AC-18-02, AC-18-03, AC-18-07 |
| E2E-18-02 | Bobot invalid | Total bobot 90% | Coba simpan konfigurasi. | Ditolak dengan pesan; konfigurasi lama tetap aktif. | AC-18-01 |
| E2E-18-03 | Data tidak cukup | Profil dengan 1 post valid | Minta skor. | N/A dengan alasan minimal 3 post valid; bukan skor rendah. | AC-18-04 |
| E2E-18-04 | Keyakinan rendah dan versi | Coverage 55%; ubah bobot setelah skor tersimpan | Hitung skor → ubah konfigurasi → buka skor lama dan baru. | Label keyakinan rendah dengan peringatan; skor lama tetap v1; skor baru memakai v2 dan konfigurasi tercatat. | AC-18-05, AC-18-06 |
| E2E-18-05 | Komparabilitas dan dataset | Dua konfigurasi berbeda; demo+nyata | Coba bandingkan skor; campur dataset. | Tidak sebanding/blocked; demo dan nyata dipisahkan. | AC-18-08, AC-18-09, AC-18-10 |

Selain skenario di atas, setiap `AC-18-nn` wajib memiliki uji otomatis `AT-18-nn` yang mencakup jalur normal dan minimal satu jalur negatif yang relevan. Level uji (unit/integrasi/kontrak/E2E) ditetapkan saat implementasi dan dicatat di artefak bersama hasil eksekusinya. Skenario belum dijalankan pada baseline dokumentasi.

## 14. Kasus batas dan negatif wajib

- Growth negatif → komponen growth 0 (bukan nilai negatif yang menurunkan total di bawah 0).
- Target sangat kecil atau nol → validasi menolak target 0 untuk komponen aktif; target kecil valid dan ditampilkan.
- Periode kurang dari 28 hari → komponen konsistensi N/A; bila berbobot >0, total N/A dengan alasan.
- Data stale → skor dapat dihitung tetapi confidence turun dan label stale ditampilkan; tidak dihapus.
- Perubahan data sumber setelah skor disimpan tidak mengubah skor tersimpan; perhitungan ulang membuat hasil baru.

Kasus tambahan yang wajib diuji untuk semua fitur: akses lintas workspace, peran tanpa izin, ID yang tidak ada, input kosong, payload melebihi batas, kegagalan dependensi, percobaan ulang, dan data demo yang tidak boleh bercampur dengan data nyata.

## 15. Risiko dan pertanyaan terbuka

**Risiko:**

- Skor dapat disalahartikan sebagai penilaian objektif; label internal, penjelasan, dan confidence wajib menonjol.
- Preset default dapat menjadi ambang terselubung bila tidak dapat diubah; UI harus menampilkan dan mengizinkan perubahan.
- Perbedaan konfigurasi antar-workspace membuat benchmark tidak sebanding; komparabilitas harus dicek.

**Pertanyaan terbuka:**

- Nilai preset default bobot/target/ambang keyakinan dan apakah F-17 quality flag boleh menjadi komponen opsional.

Pertanyaan terbuka yang menghambat implementasi wajib diselesaikan atau dijadikan asumsi tertulis di decision log sebelum fitur dimulai. Lihat juga [daftar pertanyaan terbuka](../../00-governance/assumptions-and-open-questions.md).

## 16. Di luar lingkup / ditunda

- Skor berbasis machine learning, prediksi performa kampanye, dan komponen audien.

## 17. Audit dokumen

Audit baseline ini hanya memeriksa dokumen, bukan perilaku aplikasi.

- [x] Metadata dan bagian 1–17 lengkap; tidak ada placeholder.
- [x] 10 FR, 10 AC, dan 5 E2E bernomor urut; setiap FR memiliki AC; setiap AC memiliki rencana bukti otomatis `AT-18-nn` dan/atau E2E; setiap rujukan AC pada E2E valid.
- [x] Aturan data kanonik, provenance, missing vs nol, keamanan, dan keadaan UI tercantum.
- [x] Status dokumen dan implementasi konsisten dengan [STATUS.md](../../STATUS.md); seluruh tautan relatif valid.
- [x] Tidak ada klaim bahwa fitur sudah diimplementasikan atau diuji.

**Hasil:** Lulus audit dokumen baseline — lihat [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md) dan [laporan baseline](../../reports/000-dokumentasi-baseline-report.md). Status ini tidak menyatakan fitur aplikasi lulus audit atau siap dipakai.

Kembali ke [katalog fitur](../README.md) · [artefak fitur](artifact.md) · [status](../../STATUS.md).
