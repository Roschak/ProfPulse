# F-21 — Platform Integration Packs

| Field | Nilai |
|---|---|
| ID | F-21 |
| Fase | V1 (bertahap sesuai persetujuan) |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Sumber PRD | §7, §6.2 langkah 6–8, §4, §11, §12 |
| Dependensi | F-03, F-06, F-02 |
| Dibutuhkan oleh | F-15, F-16, F-17 (dan data API untuk fitur analitik) |
| Urutan bangun | 14 |
| Terakhir diperbarui | 2026-12-22 |

Dokumen terkait: [katalog fitur](../README.md) · [status](../../STATUS.md) · [PRD data & metrik](../../01-prd/04-data-and-metric-requirements.md) · [protokol provenance & metrik](../../02-protocol/05-data-provenance-and-metric-protocol.md) · [glosarium](../../00-governance/glossary.md) · [decision log](../../00-governance/decision-log.md) · [PRD sumber](../../../ProfPulse_Master_Feature_PRD.md).

## 1. Tujuan dan hasil pengguna

**Tujuan.** Menyediakan adapter platform yang modular dan terverifikasi: mendeklarasikan kemampuan, memetakan respons API ke metrik kanonik beserta provenance, menghormati kuota, dan dapat dinonaktifkan tanpa merusak fitur inti. Karena ketentuan dan ketersediaan API berubah, adapter bukan janji. Provider hanya berstatus aktif setelah checklist kepatuhan terisi, scope diverifikasi, dan uji kontrak/live (atau mock berlabel) tersedia.

**Hasil yang diharapkan:**

- Pengguna melihat matriks ketersediaan platform yang jujur dan metrik yang benar-benar didukung per provider.
- Data API masuk ke model kanonik dengan nama metrik asli, definisi views, dan provenance yang benar.
- Kegagalan, rate limit, atau perubahan kebijakan satu platform tidak memengaruhi fitur inti atau platform lain.

## 2. Lingkup

**Termasuk:**

- Kontrak adapter seragam (capability, fetch profil/post/metrik, mapping, error, revoke, metadata versi API).
- Capability catalog per platform: metrik didukung, scope, jenis akun, sumber, batasan.
- Adapter awal: YouTube (Data API v3 + Analytics OAuth), Instagram Professional, Facebook Page; provider lain setelah verifikasi persetujuan.
- Dukungan penyedia pihak ketiga sebagai `third_party_api` dengan penilaian ketentuan tersendiri.
- Rate limit/backoff, kill switch, pemetaan error, contract test, dan bukti verifikasi.

**Tidak termasuk:**

- Membangun ulang API platform atau meniru endpoint tidak resmi.
- Scraping halaman login atau pengambilan data dari akun yang tidak mengotorisasi.
- Menjamin semua metrik tersedia untuk semua akun.
- Penyimpanan payload mentah jangka panjang; baseline hanya menyimpan metadata dan field yang dipetakan.

## 3. Aktor, izin, dan matriks akses

| Aksi | Owner | Admin | Analyst | Viewer | Catatan |
|---|---|---|---|---|---|
| Melihat matriks ketersediaan platform | Ya | Ya | Ya | Ya | Selalu disertai tanggal verifikasi. |
| Mengaktifkan/menonaktifkan adapter (kill switch) | Ya | Ya | Tidak | Tidak | Hanya owner/admin melalui konfigurasi rilis; tercatat. |
| Melihat diagnostik adapter | Ya | Ya | Ya | Tidak | Tanpa payload sensitif. |

Izin di atas adalah syarat produk; penolakan wajib terjadi di server, bukan hanya dengan menyembunyikan kontrol UI.

## 4. Kebutuhan fungsional

Semua kebutuhan di bawah ini berprioritas **Wajib** untuk fase yang dinyatakan, kecuali bila sebuah kebutuhan secara eksplisit menyebut ketergantungan pada fitur lain. ID kebutuhan tidak boleh dipakai ulang untuk hal yang berbeda.

| ID | Kebutuhan | Prioritas | Jenis | AC |
|---|---|---|---|---|
| FR-21-01 | Setiap adapter mengimplementasikan kontrak seragam: `capabilities()` (metrik, akses, scope, definisi views), `fetchProfile`, `fetchPosts`, `fetchMetrics`, `revoke`, dan metadata versi API; kontrak mengembalikan hasil ternormalisasi atau error terstruktur, bukan struktur khusus platform yang bocor ke fitur inti. | Wajib | Arsitektur | AC-21-01 |
| FR-21-02 | Tersedia capability catalog yang dapat dibaca mesin dan ditampilkan di UI: untuk setiap platform/provider mencantumkan jenis akun yang didukung, metrik yang tersedia sebagai publik vs terotorisasi, scope minimum, sumber (`official_api`/`third_party_api`), status (`active`, `pending_review`, `unavailable`, `disabled`), dan tanggal verifikasi terakhir. | Wajib | Fungsional | AC-21-02 |
| FR-21-03 | Adapter hanya dapat berstatus `active` bila checklist kepatuhan terisi: tautan dokumentasi resmi dan tanggal verifikasi, scope yang disetujui, dasar penggunaan untuk analitik/benchmarking, batas retensi/penghapusan, serta bukti uji kontrak dan uji live (atau mock berlabel yang disetujui). Tanpa itu statusnya `pending_review`/`unavailable`. | Wajib | Kepatuhan | AC-21-03 |
| FR-21-04 | Pemetaan metrik platform ke `metric_key` kanonik disimpan eksplisit per adapter, termasuk `platform_metric_name`, definisi views, dan aturan ketersediaan; metrik yang tidak dapat dipetakan dengan yakin ditandai `unsupported`/`not_applicable`, bukan dipaksa menjadi metrik lain (mis. reach tidak dipetakan ke views). | Wajib | Data | AC-21-04 |
| FR-21-05 | Adapter menghormati kuota dan rate limit: membaca header kuota yang tersedia, membatasi laju, melakukan backoff eksponensial dengan jitter untuk 429/5xx, dan berhenti sebelum melewati batas; hasil yang hanya sebagian terambil dilaporkan `partial` dengan metrik yang tidak terambil ditandai, tanpa mengarang nilai. | Wajib | Kegagalan | AC-21-05 |
| FR-21-06 | Adapter tidak boleh menggunakan scraping area terautentikasi, endpoint tidak resmi, atau data yang ketentuannya melarang penggunaan untuk fitur ProfPulse. Data dari API yang melarang penggunaan discovery/ranking tidak boleh dimasukkan ke dataset F-20; pemisahan ini didokumentasikan per provider. | Wajib | Kepatuhan | AC-21-06 |
| FR-21-07 | Kegagalan satu adapter terisolasi: error, timeout, perubahan skema, atau kill switch pada satu provider tidak menghentikan fitur inti atau adapter lain; data valid yang sudah tersimpan tetap utuh dan dapat dibaca. | Wajib | Kegagalan | AC-21-07 |
| FR-21-08 | Setiap adapter memiliki contract test dengan fixture respons (termasuk error, field hilang, nilai nol, tipe berubah, dan 429) dan, bila kredensial uji tersedia, bukti uji live yang mencatat tanggal, akun uji, scope, dan hasil; bukti mock selalu berlabel mock dan tidak cukup untuk status `active` tanpa persetujuan eksplisit. | Wajib | Audit | AC-21-08 |
| FR-21-09 | Setiap adapter mendeklarasikan metadata versi API dan `source_provider` yang disimpan pada setiap rekaman metrik; perubahan versi/ skema API yang memengaruhi mapping ditangani dengan versi adapter baru dan uji regresi sebelum diaktifkan. | Wajib | Data | AC-21-09 |
| FR-21-10 | Penyedia pihak ketiga (unified API) diperlakukan sebagai `third_party_api`, bukan `official_api`; sebelum dipakai, ketentuannya dinilai untuk analitik, benchmarking, dan (bila relevan) discovery, serta cakupan metrik aktualnya dipetakan dan diuji. Tidak ada klaim “official” untuk data penyedia pihak ketiga. | Wajib | Kepatuhan | AC-21-10 |
| FR-21-11 | Halaman ketersediaan platform menampilkan status adapter, metrik yang didukung, batasan, dan tautan penjelasan; pengguna dapat melihat alasan metrik tertentu tidak tersedia untuk platform tersebut. Kill switch dapat dinonaktifkan tanpa menghapus data. | Wajib | UX | AC-21-11 |

## 5. Alur pengguna

### 5.1 Alur utama

1. Sebelum adapter dibangun: verifikasi dokumentasi resmi, scope, ketentuan, kuota, dan dasar penggunaan; isi checklist kepatuhan.
2. Bangun adapter sesuai kontrak, mapping metrik, error handling, dan contract test; bila memungkinkan jalankan uji live dengan akun uji.
3. Aktifkan provider di capability catalog setelah bukti lengkap; pengguna melihat status di matriks ketersediaan.
4. F-03/F-15 memakai adapter untuk koneksi dan sinkron; bila kebijakan berubah, kill switch menonaktifkan adapter tanpa menghapus data.

### 5.2 Alur alternatif dan gagal

- Provider belum disetujui → status `pending_review`, tidak dapat dihubungkan.
- API mengembalikan field hilang/berubah → metrik terkait `missing`/`unsupported`, error dicatat, data lain tetap diproses.
- Kuota habis → backoff dan job partial/gagal; data valid lama utuh.
- Kill switch aktif → koneksi/sync dihentikan, data lama tetap dapat dibaca.

## 6. Data dan kontrak

- `PlatformCapability`: `provider`, `platform`, `status`, `account_types[]`, `metrics[]` (dengan `availability`, `access_scope`, `scope_required`, `view_definition`), `api_version`, `adapter_version`, `verified_at`, `compliance_ref`, `limitations[]`.
- `AdapterMapping`: `provider`, `platform_metric_name`, `metric_key`, `unit`, `transform_rule`, `version`, `notes`.
- `AdapterFetchResult`: hasil ternormalisasi berisi snapshot/post/metrik dengan provenance; tidak disimpan sebagai tabel domain terpisah.

Kontrak data mengikuti aturan kanonik di [PRD data & metrik §4–§6](../../01-prd/04-data-and-metric-requirements.md): nilai hilang atau tidak didukung disimpan sebagai `NULL` dengan status/alasan, nol terukur disimpan sebagai `0`, setiap rekaman membawa provenance, dan data demo tidak dicampur dengan data nyata. Implementasi wajib menetapkan skema, tipe, indeks, dan constraint yang mewujudkan aturan ini sebelum endpoint atau UI dianggap selesai.

## 7. Aturan bisnis dan formula

- Tidak ada adapter yang aktif hanya karena kode selesai; status aktif adalah keputusan kepatuhan dan kualitas.
- Field yang tidak ada dalam respons tidak boleh diisi 0; status `missing`/`unsupported` disertai alasan.
- Definisi views per platform ditetapkan di capability catalog dan ditampilkan di dekat ER by Views.
- Untuk provider dengan batasan penggunaan, capability catalog mencantumkan `allowed_uses[]`; F-20 dan fitur lain wajib memeriksanya.
- Versi adapter/API dicatat per rekaman; perubahan mapping = versi baru.

Setiap formula yang menghasilkan angka wajib menyimpan `formula_key`, versi, input, cakupan metrik, dan status hasil (`value`, `partial`, `not_available`). Pembulatan hanya dilakukan pada lapisan tampilan/ekspor; perhitungan memakai nilai penuh. Tidak ada `Infinity`, `NaN`, atau nilai pengganti untuk data yang hilang.

## 8. Keadaan UI, error, dan aksesibilitas

| Keadaan / aspek | Perilaku wajib |
|---|---|
| Matriks | Tabel platform vs metrik dengan status didukung/terbatas/tidak didukung dan tanggal verifikasi. |
| Detail | Penjelasan batasan, scope, dan alasan metrik tidak tersedia. |
| Nonaktif | Banner bahwa adapter dinonaktifkan dan data lama tetap tersedia. |
| Aksesibilitas | Tabel matriks berheader dan status memakai teks/ikon, bukan warna saja. |

Keadaan tanpa izin memakai pesan penolakan yang tidak membocorkan data. Semua status penting disampaikan dengan teks atau ikon, bukan warna saja.

## 9. Keamanan, privasi, dan kepatuhan

- Adapter menerima token dari secret store F-03; tidak menyimpan token sendiri di file/log.
- Respons API divalidasi ukuran dan skema sebelum diproses; tidak menyimpan payload mentah yang memuat PII berlebih.
- Endpoint diagnostik adapter tidak menampilkan payload mentah atau token.

Kontrol wajib mengikuti [protokol keamanan, privasi, dan kepatuhan](../../02-protocol/06-security-privacy-compliance-protocol.md), termasuk pemeriksaan otorisasi di server, isolasi workspace/dataset, dan larangan mencatat token atau data sensitif di log.

## 10. Observabilitas dan audit

- Log fetch: provider, versi adapter/API, jumlah item, jumlah metrik missing, kode error, durasi; tanpa payload mentah.
- Audit event: `adapter.status_changed`, `adapter.kill_switch_toggled`, `adapter.version_activated`.

Log dan audit event tidak boleh memuat token, payload mentah yang sensitif, atau data pribadi yang tidak diperlukan. ID korelasi (workspace, profil, pekerjaan, atau perhitungan) dipakai agar kejadian dapat ditelusuri.

## 11. Dependensi dan asumsi

- **Dependensi:** F-03, F-06, F-02.
- **Dibutuhkan oleh:** F-15, F-16, F-17 (dan data API untuk fitur analitik).
- **Urutan bangun:** 14 dari 21. Fitur ini tidak boleh dimulai sebelum dependensi yang relevan berstatus `Selesai` dan pengguna memberi persetujuan eksplisit.
- **Asumsi dan keputusan terkait:**
  - Adapter awal V1: YouTube Data API v3 + YouTube Analytics API, Instagram Graph untuk akun Professional, Facebook Page Insights. Platform lain menyusul hanya setelah persetujuan.
  - Bila kredensial live tidak tersedia, implementasi dapat diuji dengan mock/fixture tetapi status aktif menunggu keputusan pengguna dan bukti tambahan.
  - Tautan resmi di PRD sumber belum diverifikasi ulang pada baseline dokumen.

## 12. Acceptance criteria

| ID | Given / When / Then | FR | Jenis | Rencana bukti |
|---|---|---|---|---|
| AC-21-01 | **Given** adapter YouTube dan Instagram, **when** kontrak diuji, **then** keduanya mengembalikan bentuk hasil yang sama (snapshot profil, daftar post, metrik dengan status/asal), dan fitur inti dapat memprosesnya tanpa kode khusus platform. | FR-21-01 | Arsitektur | E2E-21-01, AT-21-01 |
| AC-21-02 | **Given** halaman ketersediaan platform dibuka, **when** pengguna melihat daftar provider, **then** setiap provider menampilkan status dan metrik yang didukung/tidak didukung beserta tanggal verifikasi; metrik yang tidak didukung tidak ditawarkan untuk koneksi dan ditandai `unsupported` bila tetap diminta. | FR-21-02 | Fungsional | E2E-21-02, AT-21-02 |
| AC-21-03 | **Given** adapter TikTok belum memiliki bukti persetujuan produk dan scope, **when** status provider diminta, **then** statusnya `pending_review`/`unavailable` dan UI tidak menawarkan tombol hubungkan; memaksa endpoint koneksi ditolak. | FR-21-03 | Kepatuhan | E2E-21-02, AT-21-03 |
| AC-21-04 | **Given** respons API berisi field `video_views` dengan definisi tertentu, **when** dipetakan, **then** tersimpan sebagai `views` dengan `platform_metric_name=video_views` dan catatan definisi; **given** field reach tidak dikembalikan, **then** reach tercatat `unsupported`/`missing`, bukan diisi dari views. | FR-21-04 | Data | E2E-21-01, AT-21-04 |
| AC-21-05 | **Given** mock API mengembalikan 429 berulang, **when** sync dijalankan, **then** adapter melakukan backoff terbatas, job berstatus gagal/partial dengan alasan rate limit, tidak ada data valid yang ditimpa, dan tidak ada loop tak terbatas. | FR-21-05 | Kegagalan | E2E-21-03, AT-21-05 |
| AC-21-06 | **Given** tinjauan desain adapter, **when** daftar endpoint dan tujuan penggunaan diperiksa, **then** tidak ada endpoint scraping dan setiap provider memiliki pernyataan izin penggunaan untuk fitur yang direncanakan; bila tidak diizinkan, fitur terkait diblokir untuk data itu. | FR-21-06 | Kepatuhan | AT-21-06 |
| AC-21-07 | **Given** adapter Instagram dimatikan lewat kill switch, **when** pengguna membuka data lama dan menjalankan sync YouTube, **then** data Instagram lama tetap terbaca dengan status adapter nonaktif, sync YouTube tetap berjalan, dan tidak ada error global. | FR-21-07 | Kegagalan | E2E-21-04, AT-21-07 |
| AC-21-08 | **Given** artefak adapter, **when** audit kepatuhan dilakukan, **then** contract test lulus untuk kasus wajib dan status `active` hanya diberikan bila bukti live atau persetujuan mock tertulis tersedia; tanpa itu status `pending_review`. | FR-21-08 | Audit | AT-21-08 |
| AC-21-09 | **Given** adapter dinaikkan versinya, **when** metrik ditulis, **then** rekaman mencatat `api_version`/versi adapter yang benar; laporan lama tidak berubah dan rekaman lama tetap dapat ditelusuri. | FR-21-09 | Data | AT-21-09 |
| AC-21-10 | **Given** metrik berasal dari penyedia unified, **when** ditampilkan/diekspor, **then** `source_type=third_party_api` dan `source_provider` nama penyedia; tidak pernah dilabeli `official_api`. | FR-21-10 | Kepatuhan | E2E-21-05, AT-21-10 |
| AC-21-11 | **Given** pengguna membuka halaman ketersediaan, **when** melihat platform Instagram, **then** tertulis jenis akun yang didukung, metrik yang tersedia/tidak, dan status verifikasi; **given** adapter dinonaktifkan, **then** status berubah dan data lama tetap dapat diakses dengan label. | FR-21-11 | UX | E2E-21-02, E2E-21-04, AT-21-11 |

Setiap `AC-21-nn` wajib memiliki uji otomatis `AT-21-nn` yang lulus saat implementasi dan, bila dirujuk, skenario E2E terkait. Kolom “Rencana bukti” adalah rencana verifikasi, bukan bukti yang sudah dijalankan.

## 13. Rencana uji end-to-end

| ID | Skenario | Data | Langkah | Hasil yang diharapkan | AC |
|---|---|---|---|---|---|
| E2E-21-01 | Kontrak adapter dan mapping | Fixture YouTube (channel, video, views, likes, comments) | Jalankan fetch melalui kontrak → periksa hasil ternormalisasi. | Snapshot/post/metrik tersimpan dengan `source_type=official_api`, `api_version`, `platform_metric_name`, definisi views; metrik yang tidak ada berstatus missing/unsupported. | AC-21-01, AC-21-04 |
| E2E-21-02 | Provider belum aktif ditolak | Capability TikTok `pending_review` | Coba mulai koneksi TikTok. | Ditolak; tombol hubungkan tidak tersedia; matriks menampilkan alasan. | AC-21-02, AC-21-03, AC-21-11 |
| E2E-21-03 | Rate limit dan kegagalan sebagian | Mock 429 berulang dan respons field hilang | Jalankan fetch. | Backoff terbatas; job partial/gagal beralasan; data valid lama utuh; tidak ada nilai karangan. | AC-21-05 |
| E2E-21-04 | Kill switch dan isolasi | Dua provider aktif | Nonaktifkan adapter A; baca data A; jalankan sync B. | Data A lama tetap terbaca berlabel; sync B berjalan normal; tidak ada error global. | AC-21-07, AC-21-11 |
| E2E-21-05 | Penyedia pihak ketiga | Fixture third-party | Ambil metrik dari adapter pihak ketiga → periksa provenance. | `source_type=third_party_api`; tidak pernah official_api; ketentuan tercatat. | AC-21-10 |

Selain skenario di atas, setiap `AC-21-nn` wajib memiliki uji otomatis `AT-21-nn` yang mencakup jalur normal dan minimal satu jalur negatif yang relevan. Level uji (unit/integrasi/kontrak/E2E) ditetapkan saat implementasi dan dicatat di artefak bersama hasil eksekusinya. Skenario belum dijalankan pada baseline dokumentasi.

## 14. Kasus batas dan negatif wajib

- API mengubah nama field atau tipe data (mis. string angka) → validator menolak field itu, menandai metrik missing/unsupported, dan mencatat error; tidak crash dan tidak mengisi 0.
- Platform mengembalikan daftar post kosong karena gangguan sementara → jangan menghapus post lama; tandai hasil kosong mencurigakan untuk ditinjau bila sebelumnya ada post.
- Token hanya punya sebagian scope → capability yang membutuhkan scope hilang ditandai unsupported, bukan error total.
- Kuota habis di tengah halaman (pagination) → data halaman yang sudah valid disimpan dengan status partial; halaman berikutnya dijadwalkan ulang.
- Provider pihak ketiga mengklaim menyediakan metrik yang tidak ada di ketentuannya → tidak dipetakan; dicatat sebagai risiko.

Kasus tambahan yang wajib diuji untuk semua fitur: akses lintas workspace, peran tanpa izin, ID yang tidak ada, input kosong, payload melebihi batas, kegagalan dependensi, percobaan ulang, dan data demo yang tidak boleh bercampur dengan data nyata.

## 15. Risiko dan pertanyaan terbuka

**Risiko:**

- Ketersediaan API dan persetujuan platform dapat berubah atau ditolak; MVP tidak boleh bergantung pada adapter.
- Penyedia pihak ketiga dapat memiliki ketentuan yang melarang penggunaan untuk benchmarking/discovery; wajib dinilai sebelum dipakai.
- Data live tidak dapat diuji tanpa akun/aplikasi developer (OQ-12, OQ-13); status aktif tidak boleh diberikan tanpa bukti.

**Pertanyaan terbuka:**

- OQ-12, OQ-13, dan verifikasi ulang seluruh tautan/ketentuan platform di PRD §7/§12.

Pertanyaan terbuka yang menghambat implementasi wajib diselesaikan atau dijadikan asumsi tertulis di decision log sebelum fitur dimulai. Lihat juga [daftar pertanyaan terbuka](../../00-governance/assumptions-and-open-questions.md).

## 16. Di luar lingkup / ditunda

- Adapter Threads, Pinterest, Bluesky, X, TikTok/LinkedIn aktif, dan penyedia unified; masing-masing melalui change request dan checklist kepatuha.

## 17. Audit dokumen

Audit baseline ini hanya memeriksa dokumen, bukan perilaku aplikasi.

- [x] Metadata dan bagian 1–17 lengkap; tidak ada placeholder.
- [x] 11 FR, 11 AC, dan 5 E2E bernomor urut; setiap FR memiliki AC; setiap AC memiliki rencana bukti otomatis `AT-21-nn` dan/atau E2E; setiap rujukan AC pada E2E valid.
- [x] Aturan data kanonik, provenance, missing vs nol, keamanan, dan keadaan UI tercantum.
- [x] Status dokumen dan implementasi konsisten dengan [STATUS.md](../../STATUS.md); seluruh tautan relatif valid.
- [x] Tidak ada klaim bahwa fitur sudah diimplementasikan atau diuji.

**Hasil:** Lulus audit dokumen baseline — lihat [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md) dan [laporan baseline](../../reports/000-dokumentasi-baseline-report.md). Status ini tidak menyatakan fitur aplikasi lulus audit atau siap dipakai.

Kembali ke [katalog fitur](../README.md) · [artefak fitur](artifact.md) · [status](../../STATUS.md).
