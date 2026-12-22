# F-17 — Audience Insights & Quality Signals

| Field | Nilai |
|---|---|
| ID | F-17 |
| Fase | V2 |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Sumber PRD | §5.9 |
| Dependensi | F-03, F-21, F-06, F-07 (dan F-11 untuk baseline) |
| Dibutuhkan oleh | F-18 (coverage), F-19 |
| Urutan bangun | 18 |
| Terakhir diperbarui | 2026-12-22 |

Dokumen terkait: [katalog fitur](../README.md) · [status](../../STATUS.md) · [PRD data & metrik](../../01-prd/04-data-and-metric-requirements.md) · [protokol provenance & metrik](../../02-protocol/05-data-provenance-and-metric-protocol.md) · [glosarium](../../00-governance/glossary.md) · [decision log](../../00-governance/decision-log.md) · [PRD sumber](../../../ProfPulse_Master_Feature_PRD.md).

## 1. Tujuan dan hasil pengguna

**Tujuan.** Menampilkan insight audiens yang disediakan platform resmi untuk akun terotorisasi (distribusi usia, gender, negara/kota, waktu aktif, engaged vs reached) dan memberi sinyal kualitas yang dapat ditinjau manusia, seperti lonjakan follower tak wajar atau interaksi rendah terhadap baseline profil itu sendiri. Fitur ini paling rawan disalahartikan. Insight audiens adalah agregat platform, bukan data pribadi individu; sinyal kualitas adalah review flag dengan bukti, bukan tuduhan fake follower atau fraud.

**Hasil yang diharapkan:**

- Pengguna dapat melihat insight audiens resmi dengan periode, sumber, ambang platform, dan batasan yang jelas.
- Sinyal kualitas ditampilkan dengan metode, bukti, dan tingkat keyakinan; tidak ada persentase “fake follower” tanpa metode tervalidasi.
- Ketika data tidak tersedia atau di bawah ambang platform, UI menjelaskan alasannya alih-alih menampilkan angka kosong yang tampak nol.

## 2. Lingkup

**Termasuk:**

- Insight audiens resmi: usia, gender, negara/kota, waktu aktif follower, engaged vs reached audience, sesuai ketersediaan platform.
- Sinyal kualitas: lonjakan follower tak terduga, interaksi rendah relatif baseline sendiri, pola mencurigakan berulang lintas snapshot, inkonsistensi metrik publik.
- Tampilan bukti, tingkat keyakinan, acknowledge/dismiss dengan alasan; penjelasan keterbatasan data.
- Sumber data hanya insight resmi akun terotorisasi atau dataset impor yang ditandai untuk tujuan ini.

**Tidak termasuk:**

- Mengidentifikasi individu, membuat segmen personal, atau menggabungkan sel kecil untuk membuka anonimitas.
- Persentase fake follower, fraud score, atau tuduhan otomatis.
- Membeli/menjual data audiens atau scraping komentar/profil.
- Insight audiens untuk profil yang tidak diotorisasi; tidak ada estimasi demografi dari tebakan.

## 3. Aktor, izin, dan matriks akses

| Aksi | Owner | Admin | Analyst | Viewer | Catatan |
|---|---|---|---|---|---|
| Melihat insight audiens dan sinyal kualitas | Ya | Ya | Ya | Tidak | Baseline: Viewer tidak diberi akses ke data demografi mentah; lihat laporan bila diizinkan eksplisit. |
| Mengakui/meninjau sinyal kualitas | Ya | Ya | Ya | Tidak | Dengan catatan alasan. |
| Mengatur ambang sinyal | Ya | Ya | Tidak | Tidak | Perubahan tercatat. |

Izin di atas adalah syarat produk; penolakan wajib terjadi di server, bukan hanya dengan menyembunyikan kontrol UI.

## 4. Kebutuhan fungsional

Semua kebutuhan di bawah ini berprioritas **Wajib** untuk fase yang dinyatakan, kecuali bila sebuah kebutuhan secara eksplisit menyebut ketergantungan pada fitur lain. ID kebutuhan tidak boleh dipakai ulang untuk hal yang berbeda.

| ID | Kebutuhan | Prioritas | Jenis | AC |
|---|---|---|---|---|
| FR-17-01 | Sistem hanya menampilkan insight audiens yang berasal dari API resmi dengan `access_scope` `owner_authorized`/`page_authorized` untuk profil yang terhubung, atau dataset impor yang secara eksplisit ditandai `audience_insight` oleh pengguna; tidak ada insight yang diestimasi atau diisi dari asumsi. | Wajib | Kepatuhan | AC-17-01 |
| FR-17-02 | Setiap tampilan insight menyertakan periode, sumber/penyedia, waktu pengambilan, cakupan audiens, dan catatan ambang minimum/penyamaran yang diterapkan platform. Bila platform tidak memberikan data karena ambang minimum atau batasan lain, UI menampilkan alasannya. | Wajib | Data | AC-17-02 |
| FR-17-03 | Sistem tidak menggabungkan sel-sel kecil atau lintas dimensi untuk mengidentifikasi individu; data ditampilkan hanya pada tingkat agregasi yang diberikan platform. Filter dimensi tidak boleh menghasilkan kelompok yang lebih kecil dari batas minimum platform. | Wajib | Kepatuhan | AC-17-03 |
| FR-17-04 | Sinyal `follower_spike` ditandai bila perubahan follower antar-snapshot melewati ambang yang dapat dikonfigurasi (default: kenaikan > 3× median kenaikan historis atau > 10% dalam ≤ 7 hari, dengan minimal 5 perubahan historis) dan tidak dijelaskan oleh data yang ada; flag menyimpan bukti nilai, periode, dan metode. Bila data historis kurang, tidak ada flag. | Wajib | Formula | AC-17-04 |
| FR-17-05 | Sinyal `low_engagement_vs_baseline` membandingkan ER/interaksi profil terhadap baseline historisnya sendiri (bukan ambang universal), dengan minimal 8 post valid dan periode yang dinyatakan; flag muncul bila nilai di bawah ambang relatif yang dikonfigurasi dan tetap menyebut keterbatasan sampel. | Wajib | Formula | AC-17-05 |
| FR-17-06 | Sistem dapat menandai `suspicious_pattern` (mis. pola kenaikan follower berulang yang tidak wajar dalam beberapa snapshot) dan `inconsistent_public_metrics` (perbedaan besar antara nilai yang dilaporkan sumber berbeda untuk metrik/periode sama) sebagai review flag; keduanya hanya berbasis bukti yang tersimpan dan tidak pernah menyimpulkan penyebab atau tuduhan. | Wajib | Aturan bisnis | AC-17-06 |
| FR-17-07 | Setiap flag menampilkan tingkat keyakinan (`low`, `medium`, `high`) yang diturunkan dari jumlah bukti/kualitas data, metode, periode, dan tautan bukti; flag dapat diakui atau ditolak pengguna dengan catatan alasan, dan status itu tercatat. Tidak ada flag yang ditampilkan sebagai fakta pasti. | Wajib | Fungsional | AC-17-07 |
| FR-17-08 | Tidak ada istilah “fake follower percentage”, “fraud probability”, atau skor tuduhan di UI, API, atau ekspor; fitur ini hanya memakai istilah `sinyal untuk ditinjau`, `flag`, dan `keyakinan` dengan penjelasan batas. | Wajib | Kepatuhan | AC-17-08 |
| FR-17-09 | Insight audiens dan flag hanya dapat diakses Analyst ke atas untuk data mentah; Viewer tidak dapat membuka halaman ini. Data audiens tidak dimasukkan ke dalam total interaksi, laporan publik, atau ekspor yang tidak diizinkan. | Wajib | Keamanan | AC-17-09 |
| FR-17-10 | Halaman menampilkan keadaan tidak didukung (platform tanpa insight), belum terhubung, data di bawah ambang, flag tidak ada, dan error; grafik/diagram memiliki tabel alternatif dan tidak hanya mengandalkan warna. | Wajib | Aksesibilitas | AC-17-10 |

## 5. Alur pengguna

### 5.1 Alur utama

1. Analyst membuka tab Audiens pada profil yang terhubung dengan scope insight.
2. Sistem menampilkan distribusi audiens resmi dengan periode, sumber, dan catatan ambang; bagian yang tidak tersedia berstatus N/A beralasan.
3. Sistem mengevaluasi sinyal kualitas dari snapshot/metrik kanonik dan menampilkan flag yang memenuhi syarat bukti.
4. Analyst membuka bukti flag, mengakui atau menolaknya dengan catatan.

### 5.2 Alur alternatif dan gagal

- Profil belum terhubung / scope kurang → penjelasan dan tautan ke koneksi; tidak ada data audiens.
- Data di bawah ambang → dijelaskan; tidak ada flag/angka.
- Tidak ada flag → keadaan “tidak ada sinyal yang memenuhi kriteria” faktual, bukan klaim audiens bersih 100%.
- Sumber tidak mendukung sinyal → tidak ditampilkan.

## 6. Data dan kontrak

- `AudienceInsightSnapshot`: `id`, `workspace_id`, `profile_id`, `dimension` (`age`, `gender`, `country`, `city`, `activity_time`, `engaged_vs_reached`), `buckets_json` (agregat dari platform), `period_start`, `period_end`, `source_type`, `source_provider`, `access_scope`, `collected_at`, `captured_at`, `platform_min_threshold_note`, `dataset`.
- `QualityFlag`: `id`, `workspace_id`, `profile_id`, `type`, `method_version`, `confidence`, `evidence_json`, `period_start`, `period_end`, `status` (`open`, `acknowledged`, `dismissed`), `reviewed_by`, `review_note`, `reviewed_at`, `dataset`.
- Tidak ada tabel individu audiens; hanya agregat yang disediakan platform.

Kontrak data mengikuti aturan kanonik di [PRD data & metrik §4–§6](../../01-prd/04-data-and-metric-requirements.md): nilai hilang atau tidak didukung disimpan sebagai `NULL` dengan status/alasan, nol terukur disimpan sebagai `0`, setiap rekaman membawa provenance, dan data demo tidak dicampur dengan data nyata. Implementasi wajib menetapkan skema, tipe, indeks, dan constraint yang mewujudkan aturan ini sebelum endpoint atau UI dianggap selesai.

## 7. Aturan bisnis dan formula

- Access scope untuk insight audiens wajib owner/page authorized; data publik tidak boleh diberi label audiens.
- Ambang default flag adalah titik awal yang dapat dikonfigurasi dan wajib ditampilkan di detail; perubahan ambang dicatat dan berlaku untuk evaluasi berikutnya, bukan mengubah flag lama.
- Flag tidak memengaruhi ProfPulse Score secara otomatis kecuali dikonfigurasi eksplisit di F-18; baseline: tidak memengaruhi.
- Data demografi tidak pernah dipakai untuk menyimpulkan individu atau membuat targeting iklan.
- `dismissed` adalah penilaian pengguna, bukan penghapusan bukti; bukti flag tetap tersimpan untuk audit.

Setiap formula yang menghasilkan angka wajib menyimpan `formula_key`, versi, input, cakupan metrik, dan status hasil (`value`, `partial`, `not_available`). Pembulatan hanya dilakukan pada lapisan tampilan/ekspor; perhitungan memakai nilai penuh. Tidak ada `Infinity`, `NaN`, atau nilai pengganti untuk data yang hilang.

## 8. Keadaan UI, error, dan aksesibilitas

| Keadaan / aspek | Perilaku wajib |
|---|---|
| Loading | Skeleton tab audiens dan daftar flag. |
| Tidak didukung | Penjelasan platform/scope/ambang dengan tautan matriks ketersediaan. |
| Flag | Kartu flag dengan tipe, keyakinan, bukti, periode, dan aksi tinjau. |
| Tanpa flag | Pesan faktual bahwa tidak ada sinyal memenuhi kriteria; tidak mengklaim audiens asli. |
| Aksesibilitas | Grafik distribusi memiliki tabel alternatif; flag dan keyakinan disampaikan dengan teks/ikon. |

Keadaan tanpa izin memakai pesan penolakan yang tidak membocorkan data. Semua status penting disampaikan dengan teks atau ikon, bukan warna saja.

## 9. Keamanan, privasi, dan kepatuhan

- Akses dibatasi Analyst+ dan workspace; Viewer ditolak di server.
- Payload API audiens tidak disimpan mentah melebihi agregat yang diperlukan; tidak ada data pribadi individu.
- Ekspor data audiens hanya melalui F-14 dengan izin dan label yang sesuai.

Kontrol wajib mengikuti [protokol keamanan, privasi, dan kepatuhan](../../02-protocol/06-security-privacy-compliance-protocol.md), termasuk pemeriksaan otorisasi di server, isolasi workspace/dataset, dan larangan mencatat token atau data sensitif di log.

## 10. Observabilitas dan audit

- Audit event: `audience.viewed`, `quality_flag.reviewed`, `quality_threshold.updated`.
- Log evaluasi flag: jumlah profil dievaluasi, flag baru, alasan insufficient_data; tanpa data demografi mentah.

Log dan audit event tidak boleh memuat token, payload mentah yang sensitif, atau data pribadi yang tidak diperlukan. ID korelasi (workspace, profil, pekerjaan, atau perhitungan) dipakai agar kejadian dapat ditelusuri.

## 11. Dependensi dan asumsi

- **Dependensi:** F-03, F-21, F-06, F-07 (dan F-11 untuk baseline).
- **Dibutuhkan oleh:** F-18 (coverage), F-19.
- **Urutan bangun:** 18 dari 21. Fitur ini tidak boleh dimulai sebelum dependensi yang relevan berstatus `Selesai` dan pengguna memberi persetujuan eksplisit.
- **Asumsi dan keputusan terkait:**
  - Ambang default flag (3× median/10% dalam 7 hari; minimal 8 post untuk baseline ER) adalah usulan produk yang harus dikonfirmasi saat F-17 dimulai.
  - Platform yang tidak menyediakan audiens (mis. Bluesky publik) akan menampilkan tidak didukung; tidak ada estimasi.
  - Meta dan YouTube menyediakan sebagian insight ini untuk akun terotorisasi; detail final mengikuti F-21 dan verifikasi ulang.

## 12. Acceptance criteria

| ID | Given / When / Then | FR | Jenis | Rencana bukti |
|---|---|---|---|---|
| AC-17-01 | **Given** profil Instagram terhubung dengan scope insight audiens, **when** halaman audiens dibuka, **then** data usia/gender/negara yang disediakan platform tampil dengan sumber dan periode; **given** metrik tidak dikembalikan platform, **then** tampil N/A dengan alasan, bukan 0 atau tebakan. | FR-17-01 | Kepatuhan | E2E-17-01, AT-17-01 |
| AC-17-02 | **Given** platform menyembunyikan distribusi usia karena audiens terlalu kecil, **when** halaman dimuat, **then** tertulis “platform tidak menyediakan data karena ambang minimum/privasi” dengan tanggal verifikasi, bukan grafik kosong tanpa penjelasan. | FR-17-02 | Data | E2E-17-01, E2E-17-02, AT-17-02 |
| AC-17-03 | **Given** distribusi kota per platform diberikan pada tingkat negara, **when** pengguna mencoba memfilter kota, **then** tidak ada data kota yang ditampilkan/dibuat; UI menjelaskan tingkat agregasi yang tersedia. | FR-17-03 | Kepatuhan | E2E-17-02, AT-17-03 |
| AC-17-04 | **Given** 6 snapshot dengan kenaikan stabil 1% lalu kenaikan 15% dalam 7 hari, **when** evaluasi kualitas dijalankan, **then** flag `follower_spike` dibuat dengan ambang, nilai, dan periode; **given** hanya 3 snapshot, **then** tidak ada flag dan alasannya data belum cukup. | FR-17-04 | Formula | E2E-17-03, AT-17-04 |
| AC-17-05 | **Given** baseline ER 4% dari 12 post lalu ER 1% dari 8 post, **when** evaluasi dijalankan, **then** flag muncul dengan baseline, nilai terkini, jumlah sampel, dan periode; **given** hanya 4 post, **then** tidak ada flag. | FR-17-05 | Formula | AT-17-05 |
| AC-17-06 | **Given** dua sumber sah melaporkan followers berbeda > 10% dalam ≤ 24 jam, **when** evaluasi dijalankan, **then** flag inkonsistensi dibuat dengan kedua nilai/sumber/waktu; tidak ada teks “fake follower” atau “fraud”. | FR-17-06 | Aturan bisnis | E2E-17-04, AT-17-06 |
| AC-17-07 | **Given** flag follower_spike, **when** pengguna membuka detail lalu memilih “bukan masalah” dengan catatan, **then** status flag menjadi `dismissed` dengan aktor, waktu, dan catatan; flag lain tidak terpengaruh. | FR-17-07 | Fungsional | E2E-17-03, E2E-17-05, AT-17-07 |
| AC-17-08 | **Given** audit teks UI dan ekspor, **when** halaman/ekspor fitur ini diperiksa, **then** tidak ditemukan klaim persentase fake follower atau tuduhan; semua label memakai bahasa review flag. | FR-17-08 | Kepatuhan | E2E-17-04, AT-17-08 |
| AC-17-09 | **Given** sesi Viewer, **when** membuka URL/endpoint insight audiens, **then** ditolak dengan pesan tanpa data; **given** Analyst, **then** akses diberikan dengan provenance lengkap. | FR-17-09 | Keamanan | E2E-17-05, AT-17-09 |
| AC-17-10 | **Given** platform tidak menyediakan insight audiens, **when** halaman dibuka, **then** tertulis alasannya dengan tautan ke matriks ketersediaan; **given** mode keyboard, **then** tabel/flag dapat dinavigasi dan dibaca. | FR-17-10 | Aksesibilitas | AT-17-10 |

Setiap `AC-17-nn` wajib memiliki uji otomatis `AT-17-nn` yang lulus saat implementasi dan, bila dirujuk, skenario E2E terkait. Kolom “Rencana bukti” adalah rencana verifikasi, bukan bukti yang sudah dijalankan.

## 13. Rencana uji end-to-end

| ID | Skenario | Data | Langkah | Hasil yang diharapkan | AC |
|---|---|---|---|---|---|
| E2E-17-01 | Insight resmi tampil | Mock API audiens usia/gender/negara dengan scope owner_authorized | Buka tab Audiens. | Distribusi tampil dengan periode, sumber, waktu, dan catatan ambang; bucket yang tidak tersedia N/A. | AC-17-01, AC-17-02 |
| E2E-17-02 | Ambang platform dan agregasi | Mock platform menyembunyikan usia; data kota tidak tersedia | Buka tab Audiens; coba filter kota. | Pesan ambang/privasi tampil; tidak ada filter kota yang menghasilkan data; tidak ada penggabungan sel kecil. | AC-17-02, AC-17-03 |
| E2E-17-03 | Flag spike dan data kurang | 6 snapshot naik 1% lalu 15%; kedua: 3 snapshot | Jalankan evaluasi kualitas. | Flag follower_spike dengan bukti untuk kasus pertama; kasus kedua tanpa flag dengan alasan data belum cukup. | AC-17-04, AC-17-07 |
| E2E-17-04 | Flag inkonsistensi tanpa tuduhan | Dua sumber followers beda 15% dalam 24 jam | Evaluasi → buka detail flag → audit teks. | Flag inconsistent_public_metrics dengan kedua nilai/sumber; tidak ada istilah fake follower/fraud. | AC-17-06, AC-17-08 |
| E2E-17-05 | Review flag dan RBAC | Flag open; sesi Viewer | Analyst dismiss dengan catatan; Viewer membuka URL. | Flag dismissed dengan aktor/waktu/catatan dan bukti tetap; Viewer ditolak 403. | AC-17-07, AC-17-09 |

Selain skenario di atas, setiap `AC-17-nn` wajib memiliki uji otomatis `AT-17-nn` yang mencakup jalur normal dan minimal satu jalur negatif yang relevan. Level uji (unit/integrasi/kontrak/E2E) ditetapkan saat implementasi dan dicatat di artefak bersama hasil eksekusinya. Skenario belum dijalankan pada baseline dokumentasi.

## 14. Kasus batas dan negatif wajib

- Platform mengubah bucket usia/gender → mapping disimpan dan perubahan versi dicatat; data lama tetap dengan versi lamanya.
- Profil dengan audiens sangat kecil → semua insight N/A dengan alasan ambang; sinyal kualitas tidak dihitung bila data tidak cukup.
- Flag lama yang dihitung dengan ambang lama tidak dihitung ulang diam-diam; perubahan ambang hanya untuk evaluasi baru.
- Data demo tidak memiliki insight audiens nyata; bila disertakan, harus sintetis dan berlabel demo.
- Dua sumber insight (mis. API berbeda) dengan angka berbeda → konflik ditampilkan, bukan dirata-ratakan.

Kasus tambahan yang wajib diuji untuk semua fitur: akses lintas workspace, peran tanpa izin, ID yang tidak ada, input kosong, payload melebihi batas, kegagalan dependensi, percobaan ulang, dan data demo yang tidak boleh bercampur dengan data nyata.

## 15. Risiko dan pertanyaan terbuka

**Risiko:**

- Sinyal kualitas dapat disalahartikan sebagai tuduhan; bahasa dan pelatihan pengguna wajib.
- Data demografi sensitif; akses dan retensi harus ketat dan tidak masuk ekspor tak berizin.
- Ambang tetap dapat menghasilkan false positive; label keyakinan dan bukti harus jelas.

**Pertanyaan terbuka:**

- Konfirmasi ambang default flag, izin Viewer terhadap ringkasan audiens, dan apakah data impor audiens diterima pada V2.

Pertanyaan terbuka yang menghambat implementasi wajib diselesaikan atau dijadikan asumsi tertulis di decision log sebelum fitur dimulai. Lihat juga [daftar pertanyaan terbuka](../../00-governance/assumptions-and-open-questions.md).

## 16. Di luar lingkup / ditunda

- Perbandingan audiens antar-profil, lookalike audience, dan deteksi anomali berbasis model lanjuta.

## 17. Audit dokumen

Audit baseline ini hanya memeriksa dokumen, bukan perilaku aplikasi.

- [x] Metadata dan bagian 1–17 lengkap; tidak ada placeholder.
- [x] 10 FR, 10 AC, dan 5 E2E bernomor urut; setiap FR memiliki AC; setiap AC memiliki rencana bukti otomatis `AT-17-nn` dan/atau E2E; setiap rujukan AC pada E2E valid.
- [x] Aturan data kanonik, provenance, missing vs nol, keamanan, dan keadaan UI tercantum.
- [x] Status dokumen dan implementasi konsisten dengan [STATUS.md](../../STATUS.md); seluruh tautan relatif valid.
- [x] Tidak ada klaim bahwa fitur sudah diimplementasikan atau diuji.

**Hasil:** Lulus audit dokumen baseline — lihat [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md) dan [laporan baseline](../../reports/000-dokumentasi-baseline-report.md). Status ini tidak menyatakan fitur aplikasi lulus audit atau siap dipakai.

Kembali ke [katalog fitur](../README.md) · [artefak fitur](artifact.md) · [status](../../STATUS.md).
