# F-06 — Canonical Metric Store & Provenance

| Field | Nilai |
|---|---|
| ID | F-06 |
| Fase | MVP |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Sumber PRD | §8, §2, §6.2 langkah 7–9, §6.6 langkah 4–8, §10 (A06, A11, A13) |
| Dependensi | F-01, F-02 |
| Dibutuhkan oleh | F-04, F-05, F-07–F-15, F-17–F-20 |
| Urutan bangun | 3 |
| Terakhir diperbarui | 2026-12-22 |

Dokumen terkait: [katalog fitur](../README.md) · [status](../../STATUS.md) · [PRD data & metrik](../../01-prd/04-data-and-metric-requirements.md) · [protokol provenance & metrik](../../02-protocol/05-data-provenance-and-metric-protocol.md) · [glosarium](../../00-governance/glossary.md) · [decision log](../../00-governance/decision-log.md) · [PRD sumber](../../../ProfPulse_Master_Feature_PRD.md).

## 1. Tujuan dan hasil pengguna

**Tujuan.** Menyediakan satu sumber kebenaran untuk semua angka: definisi metrik kanonik, snapshot yang tidak ditimpa, provenance, status kualitas, dan agregasi aman. Semua fitur analitik membaca dari lapisan ini, bukan menghitung dari tabel masing-masing. Lapisan ini adalah penjaga prinsip inti: `0` terukur berbeda dari `missing` dan `unsupported`; error tidak menimpa data valid; sumber dan waktu selalu dapat ditelusuri.

**Hasil yang diharapkan:**

- Setiap nilai profil/post dapat ditelusuri ke definisi metrik, sumber, waktu, cakupan akses, dan status kualitas.
- Agregasi tidak pernah mengubah data hilang menjadi nol dan melaporkan jumlah nilai tersedia.
- Penulisan ulang/retry tidak menggandakan data; konflik antar-sumber terlihat, bukan dirata-ratakan diam-diam.

## 2. Lingkup

**Termasuk:**

- Kamus metrik kanonik dan definisi terversi.
- Penyimpanan snapshot profil dan post secara append-only.
- Validasi provenance, nilai, timestamp, dan satuan.
- Mesin agregasi dasar yang sadar status nilai.
- Perhitungan kesegaran dan deteksi konflik sumber.
- API internal dan tampilan diagnostik kualitas data workspace (Analyst+).

**Tidak termasuk:**

- Formula ER dan kalkulator (F-08).
- Adapter pengambilan data platform (F-21) dan OAuth (F-03).
- UI overview/dashboard lengkap (F-07, F-09, F-10).
- Penyimpanan payload mentah API dalam jangka panjang; baseline hanya menyimpan metadata yang diperlukan.

## 3. Aktor, izin, dan matriks akses

| Aksi | Owner | Admin | Analyst | Viewer | Catatan |
|---|---|---|---|---|---|
| Membaca metrik sesuai izin | Ya | Ya | Ya | Ya | Data demo mengikuti isolasi dataset. |
| Menulis via impor/entri manual | Ya | Ya | Ya | Tidak | Semua lewat validasi kanonik. |
| Melihat diagnostik kualitas & konflik | Ya | Ya | Ya | Tidak | Viewer melihat ringkasan pada UI analitik. |
| Mengubah definisi/versi metrik | Ya | Ya | Tidak | Tidak | Lewat rilis kode/migrasi, bukan UI bebas. |

Izin di atas adalah syarat produk; penolakan wajib terjadi di server, bukan hanya dengan menyembunyikan kontrol UI.

## 4. Kebutuhan fungsional

Semua kebutuhan di bawah ini berprioritas **Wajib** untuk fase yang dinyatakan, kecuali bila sebuah kebutuhan secara eksplisit menyebut ketergantungan pada fitur lain. ID kebutuhan tidak boleh dipakai ulang untuk hal yang berbeda.

| ID | Kebutuhan | Prioritas | Jenis | AC |
|---|---|---|---|---|
| FR-06-01 | Tersedia katalog `MetricDefinition` kanonik untuk seluruh metrik di PRD data (followers, likes, comments, shares, saves, views, reach, impressions, watch time, completion, dan turunan yang didefinisikan), lengkap dengan `metric_key`, satuan, deskripsi, dan aturan ketersediaan per platform; kunci dan enum berasal dari satu sumber yang dipakai API, UI, dan ekspor. | Wajib | Data | AC-06-01 |
| FR-06-02 | Setiap rekaman metrik wajib menyimpan provenance minimum: `source_type`, `access_scope`, `source_provider`, `collected_at`, `captured_at`, `quality_status`, `value_status`, dan `unavailable_reason` bila bukan `value`; rekaman tanpa field wajib ditolak. | Wajib | Data | AC-06-02 |
| FR-06-03 | Nilai metrik disimpan sebagai angka atau `NULL` dengan `value_status` (`value`, `missing`, `unsupported`, `not_applicable`). Nilai `0` dari sumber disimpan sebagai `0` berstatus `value`; nilai negatif untuk metrik count ditolak; `NaN`, `Infinity`, dan string kosong ditolak. | Wajib | Data | AC-06-03 |
| FR-06-04 | Snapshot profil dan post bersifat append-only. Koreksi atau pembaruan membuat rekaman baru yang menautkan rekaman yang digantikan (`supersedes_id`) dan alasan; tidak ada operasi UPDATE yang menimpa nilai historis. | Wajib | Data | AC-06-04 |
| FR-06-05 | Penulisan menerima kunci idempotensi dari pemanggil (mis. `(profile_id, captured_at, source_type, source_provider)` atau `(import_job_id, row_hash)`); permintaan ulang dengan kunci sama mengembalikan rekaman yang ada, bukan membuat duplikat. Batch tulis bersifat atomik: semua valid tersimpan atau tidak sama sekali. | Wajib | Kegagalan | AC-06-05 |
| FR-06-06 | Sistem mendeteksi konflik bila dua rekaman `value` dari sumber berbeda ada untuk metrik, subjek, dan periode yang sama (atau sama-sama berlaku pada waktu acuan) dengan nilai berbeda; keduanya disimpan, konflik ditandai, dan API pembacaan mengembalikan keduanya beserta metadata agar UI dapat memilih default terbaru tanpa merata-ratakan. | Wajib | Data | AC-06-06 |
| FR-06-07 | API pembacaan menyediakan baris metrik terbaru per subjek untuk UI dengan field nilai, status, alasan, provenance, kesegaran, dan daftar konflik; data `demo` dipisahkan dari data non-demo dan query gabungan tanpa pemisahan ditolak. | Wajib | Data | AC-06-07 |
| FR-06-08 | Agregasi dasar (sum, average, median, count available) mengabaikan `NULL`, mengembalikan jumlah tersedia dan jumlah diharapkan, memakai `0` terukur sebagai nilai sah, dan mengembalikan `N/A` bila tidak ada nilai tersedia; fungsi ini dipakai bersama oleh fitur analitik. | Wajib | Formula | AC-06-08 |
| FR-06-09 | Kesegaran dihitung terhadap waktu acuan dan ambang per konteks yang dapat dikonfigurasi workspace (default di PRD rinci), menghasilkan status `fresh`, `needs_attention`, atau `stale` beserta umur data; data stale tetap dikembalikan dengan nilainya, tidak dihapus. | Wajib | Data | AC-06-09 |
| FR-06-10 | Kegagalan penulisan, validasi, atau pembatalan transaksi tidak mengubah snapshot valid yang sudah ada dan tidak menyisakan rekaman yatim; kegagalan dicatat sebagai job/event dengan kode dan konteks yang aman. | Wajib | Kegagalan | AC-06-10 |
| FR-06-11 | Workspace dapat mengekspor seluruh metrik dan provenance dalam format terdokumentasi, serta menghapus data profil/post beserta snapshot turunannya melalui alur F-01/F-02; penghapusan tidak menyisakan snapshot yang dapat dibaca. | Wajib | Keamanan | AC-06-11 |
| FR-06-12 | Halaman diagnostik kualitas data (Analyst ke atas) menampilkan peringatan validasi, konflik, metrik tidak didukung, dan kesegaran per profil; Viewer tidak dapat membuka detail diagnostik workspace. | Wajib | Keamanan | AC-06-12 |

## 5. Alur pengguna

### 5.1 Alur utama

1. Pemanggil (impor/API/demo) mengirim batch tervalidasi berisi subjek, metrik, provenance, dan kunci idempotensi.
2. Lapisan kanonik memvalidasi katalog metrik, nilai, status, timestamp, dan workspace; menyimpan snapshot baru secara atomik.
3. Sistem menghitung konflik dan kesegaran; menyimpan metadata yang diperlukan.
4. Fitur analitik membaca baris metrik dengan status, alasan, provenance, dan konflik untuk ditampilkan.

### 5.2 Alur alternatif dan gagal

- Batch invalid → seluruh batch ditolak, pesan per baris/field; tidak ada data parsial.
- Retry batch yang sama → mengembalikan hasil sebelumnya tanpa duplikasi.
- Sumber mengirim nilai baru lebih rendah → snapshot baru tersimpan; snapshot lama tetap untuk histori.
- Waktu acuan berubah/umur bertambah → status kesegaran berubah saat dibaca, tanpa mengubah nilai.
- Data demo dan nyata → dipisahkan; permintaan gabungan ditolak atau dikelompokkan.

## 6. Data dan kontrak

- `MetricDefinition`: `metric_key` (PK), `display_name`, `unit`, `description`, `aggregation`, `is_derived`, `platform_notes`, `introduced_version`.
- `ProfileMetricSnapshot`: `id`, `workspace_id`, `profile_id`, `metric_key`, `metric_value` (nullable), `value_status`, `unavailable_reason`, `metric_unit`, `source_type`, `source_provider`, `access_scope`, `collected_at`, `captured_at`, `period_start`, `period_end`, `platform_metric_name`, `quality_status`, `is_estimated`, `import_job_id`, `supersedes_id`, `idempotency_key`, `notes`, `dataset` (`real`/`demo`).
- `PostMetricSnapshot`: field sama dengan `ProfileMetricSnapshot`, ditambah `post_id`; satu baris per metrik per snapshot (model sempit) atau skema setara yang mempertahankan provenance per metrik.
- `MetricConflict`: `id`, `workspace_id`, `subject_type`, `subject_id`, `metric_key`, `snapshot_ids[]`, `detected_at`, `status`.
- `FreshnessPolicy`: `workspace_id`, `context`, `fresh_hours`, `stale_days` (default dari PRD rinci).
- Kunci unik idempotensi dan indeks baca `(workspace_id, profile_id, metric_key, captured_at)`.

Kontrak data mengikuti aturan kanonik di [PRD data & metrik §4–§6](../../01-prd/04-data-and-metric-requirements.md): nilai hilang atau tidak didukung disimpan sebagai `NULL` dengan status/alasan, nol terukur disimpan sebagai `0`, setiap rekaman membawa provenance, dan data demo tidak dicampur dengan data nyata. Implementasi wajib menetapkan skema, tipe, indeks, dan constraint yang mewujudkan aturan ini sebelum endpoint atau UI dianggap selesai.

## 7. Aturan bisnis dan formula

- `value_status=value` ⇔ `metric_value` bukan NULL; status lain ⇒ `metric_value` NULL dan `unavailable_reason` wajib.
- `quality_status` mengikuti sumber: API resmi → `verified_source`; impor/manual → `imported_unverified`; turunan estimasi → `estimated`; data parsial → `partial`; stale bukan nilai `quality_status` yang disimpan, melainkan status kesegaran yang dihitung.
- Zona waktu: semua timestamp disimpan UTC; `collected_at` tidak boleh di masa depan melebihi toleransi jam (default 5 menit) dan bila demikian ditandai/ditolak.
- Dataset demo dipisahkan pada level rekaman (`dataset=demo`) dan wajib difilter pada setiap query agregat.
- Tidak ada operasi hapus snapshot individual melalui UI; retensi dan penghapusan mengikuti alur workspace/profil.

Setiap formula yang menghasilkan angka wajib menyimpan `formula_key`, versi, input, cakupan metrik, dan status hasil (`value`, `partial`, `not_available`). Pembulatan hanya dilakukan pada lapisan tampilan/ekspor; perhitungan memakai nilai penuh. Tidak ada `Infinity`, `NaN`, atau nilai pengganti untuk data yang hilang.

## 8. Keadaan UI, error, dan aksesibilitas

| Keadaan / aspek | Perilaku wajib |
|---|---|
| Loading | Diagnostik memuat status ringkas per bagian. |
| Kosong | Tidak ada anomali: tampilkan pesan positif yang faktual, bukan grafik kosong. |
| Konflik | Setiap konflik menampilkan metrik, dua nilai atau lebih, sumber, waktu, dan tindakan tinjau; tidak ada tombol merge otomatis. |
| Error | Kegagalan query diagnostik tidak menghapus atau mengubah data. |
| Aksesibilitas | Tabel diagnostik dapat dinavigasi keyboard dan status konflik memakai teks, bukan warna saja. |

Keadaan tanpa izin memakai pesan penolakan yang tidak membocorkan data. Semua status penting disampaikan dengan teks atau ikon, bukan warna saja.

## 9. Keamanan, privasi, dan kepatuhan

- Semua query dibatasi `workspace_id`; subjek harus berada di workspace yang sama.
- Payload validasi error tidak membocorkan isi workspace lain.
- Data mentah sensitif tidak masuk log; hanya ID, kode error, jumlah baris.
- Endpoint diagnostik memerlukan role Analyst ke atas.

Kontrol wajib mengikuti [protokol keamanan, privasi, dan kepatuhan](../../02-protocol/06-security-privacy-compliance-protocol.md), termasuk pemeriksaan otorisasi di server, isolasi workspace/dataset, dan larangan mencatat token atau data sensitif di log.

## 10. Observabilitas dan audit

- Log terstruktur per penulisan batch: `workspace_id`, `source_type`, jumlah valid/invalid, idempotency hit, durasi; tanpa nilai metrik mentah yang sensitif.
- Audit event: `metrics.batch_committed`, `metrics.batch_rejected`, `metrics.conflict_detected`, `freshness_policy_updated`.

Log dan audit event tidak boleh memuat token, payload mentah yang sensitif, atau data pribadi yang tidak diperlukan. ID korelasi (workspace, profil, pekerjaan, atau perhitungan) dipakai agar kejadian dapat ditelusuri.

## 11. Dependensi dan asumsi

- **Dependensi:** F-01, F-02.
- **Dibutuhkan oleh:** F-04, F-05, F-07–F-15, F-17–F-20.
- **Urutan bangun:** 3 dari 21. Fitur ini tidak boleh dimulai sebelum dependensi yang relevan berstatus `Selesai` dan pengguna memberi persetujuan eksplisit.
- **Asumsi dan keputusan terkait:**
  - Implementasi fisik boleh memakai tabel sempit (satu baris per metrik) atau tabel lebar dengan tabel provenance; kontrak API wajib mempertahankan provenance per metrik.
  - Belum ada data historis eksternal selain yang diimpor pengguna; sistem tidak mengisi snapshot sebelum waktu koleksi/impor.
  - Tidak ada estimasi otomatis pada metrik dasar; semua `is_estimated=true` hanya untuk turunan yang diberi label.

## 12. Acceptance criteria

| ID | Given / When / Then | FR | Jenis | Rencana bukti |
|---|---|---|---|---|
| AC-06-01 | **Given** definisi metrik dirilis, **when** API katalog dipanggil, **then** setiap `metric_key` memiliki satuan, deskripsi, dan status turunan; menambah/mengubah kunci dilakukan lewat migrasi terversi dan tidak ada string metrik liar yang diterima saat menulis. | FR-06-01 | Data | AT-06-01 |
| AC-06-02 | **Given** payload tanpa `source_type` atau `collected_at`, **when** dicoba disimpan, **then** validasi menolak seluruh batch dengan error yang menyebut field dan baris/objek; tidak ada rekaman setengah lengkap yang tersimpan. | FR-06-02 | Data | E2E-06-01, AT-06-02 |
| AC-06-03 | **Given** tiga input: `likes=0` valid, `likes=null` dengan alasan `not_reported`, dan `likes=-3`, **when** diproses, **then** dua yang pertama tersimpan dengan status berbeda dan yang ketiga ditolak dengan pesan validasi. | FR-06-03 | Data | E2E-06-01, AT-06-03 |
| AC-06-04 | **Given** snapshot `S1` bernilai 100, **when** sumber melaporkan 120 pada waktu berikutnya, **then** `S2=120` ditambahkan dan `S1` tetap 100; bila pengguna mengoreksi `S2` alasannya, rekaman koreksi baru dibuat tanpa mengubah `S2`. | FR-06-04 | Data | E2E-06-02, AT-06-04 |
| AC-06-05 | **Given** batch impor berisi 10 baris valid dan 1 baris invalid, **when** commit dijalankan, **then** tidak ada baris yang tersimpan dan error menunjuk baris invalid; **when** batch valid yang sama dikirim ulang dengan kunci idempoten sama, **then** jumlah rekaman tidak bertambah. | FR-06-05 | Kegagalan | E2E-06-03, AT-06-05 |
| AC-06-06 | **Given** impor melaporkan likes 10 dan API resmi (mock) melaporkan likes 12 untuk post dan periode yang sama, **when** data dibaca, **then** kedua nilai tampil dengan label sumbernya dan status konflik; tidak ada nilai 11 yang dibuat sistem. | FR-06-06 | Data | E2E-06-04, AT-06-06 |
| AC-06-07 | **Given** workspace memiliki data demo dan data impor, **when** pembacaan diminta tanpa filter dataset, **then** sistem menolak permintaan agregat gabungan atau mengembalikan dua kelompok terpisah berlabel; tidak ada total campuran. | FR-06-07 | Data | E2E-06-01, E2E-06-06, AT-06-07 |
| AC-06-08 | **Given** nilai `[0, 10, null]`, **when** average dihitung, **then** hasilnya 5 dengan `available=2`, `expected=3`; **given** semua `null`, **then** hasilnya `N/A` dengan `available=0`, bukan 0. | FR-06-08 | Formula | E2E-06-02, E2E-06-05, AT-06-08 |
| AC-06-09 | **Given** snapshot dengan `collected_at` 8 hari sebelum waktu acuan dan ambang stale 7 hari, **when** dibaca, **then** nilainya tetap tampil dengan label `stale` dan umur 8 hari; tidak diubah menjadi nol atau kosong. | FR-06-09 | Data | E2E-06-07, AT-06-09 |
| AC-06-10 | **Given** post memiliki snapshot valid 50 likes, **when** proses pembaruan gagal di tengah transaksi, **then** snapshot 50 tetap satu-satunya nilai terbaru, tidak ada snapshot 0/NULL baru, dan kegagalan tercatat. | FR-06-10 | Kegagalan | E2E-06-03, E2E-06-07, AT-06-10 |
| AC-06-11 | **Given** profil dengan snapshot dan post metrics, **when** profil dihapus permanen, **then** pembacaan snapshot/post mengembalikan tidak ditemukan dan ekspor workspace tidak lagi memuat data tersebut; audit event penghapusan tersedia. | FR-06-11 | Keamanan | AT-06-11 |
| AC-06-12 | **Given** Analyst membuka diagnostik setelah impor berisi konflik dan metrik unsupported, **when** halaman dimuat, **then** daftar konflik dan alasan unsupported tampil dengan tautan ke profil/post; Viewer yang memanggil endpoint diagnostik ditolak 403. | FR-06-12 | Keamanan | E2E-06-04, AT-06-12 |

Setiap `AC-06-nn` wajib memiliki uji otomatis `AT-06-nn` yang lulus saat implementasi dan, bila dirujuk, skenario E2E terkait. Kolom “Rencana bukti” adalah rencana verifikasi, bukan bukti yang sudah dijalankan.

## 13. Rencana uji end-to-end

| ID | Skenario | Data | Langkah | Hasil yang diharapkan | AC |
|---|---|---|---|---|---|
| E2E-06-01 | Tiga keadaan nilai tersimpan benar | Fixture 0, null/missing, unsupported | Kirim batch → baca kembali via API → buka diagnostik. | 0 tampil 0; missing dan unsupported tampil N/A dengan alasan berbeda; tiga status tidak tercampur. | AC-06-02, AC-06-03, AC-06-07 |
| E2E-06-02 | Append-only dan koreksi | Snapshot 100 lalu 120 | Simpan S1, simpan S2, koreksi S2 dengan supersedes. | Tiga rekaman ada; S1 utuh; record terbaru dan histori dapat dibaca. | AC-06-04, AC-06-08 |
| E2E-06-03 | Batch atomik dan idempoten | Batch 10 valid + 1 invalid; lalu batch valid dikirim dua kali | Commit batch invalid; commit batch valid dua kali dengan kunci sama. | Batch invalid tidak menyimpan apa pun; batch valid kedua tidak menggandakan data. | AC-06-05, AC-06-10 |
| E2E-06-04 | Konflik sumber | Impor likes 10, mock API likes 12 | Simpan keduanya → baca → buka diagnostik. | Dua nilai dengan label sumber; konflik tampil; tidak ada rata-rata 11. | AC-06-06, AC-06-12 |
| E2E-06-05 | Agregasi aman | [0, 10, null] dan [null, null] | Panggil agregasi average/sum untuk dua set. | Set pertama avg 5, available 2; set kedua N/A, bukan 0. | AC-06-08 |
| E2E-06-06 | Demo tidak bercampur | Satu snapshot demo dan satu impor | Minta agregat tanpa filter dataset. | Permintaan gabungan ditolak atau dipisah berlabel; tidak ada total campuran. | AC-06-07 |
| E2E-06-07 | Kesegaran dan kegagalan | Snapshot 8 hari, lalu simulasi kegagalan tulis | Baca kesegaran; jalankan batch gagal di tengah transaksi. | Data lama tetap dengan label stale; tidak ada snapshot baru 0/NULL; kegagalan tercatat. | AC-06-09, AC-06-10 |

Selain skenario di atas, setiap `AC-06-nn` wajib memiliki uji otomatis `AT-06-nn` yang mencakup jalur normal dan minimal satu jalur negatif yang relevan. Level uji (unit/integrasi/kontrak/E2E) ditetapkan saat implementasi dan dicatat di artefak bersama hasil eksekusinya. Skenario belum dijalankan pada baseline dokumentasi.

## 14. Kasus batas dan negatif wajib

- Dua batch identik berjalan bersamaan (race condition) tetap tidak boleh menggandakan snapshot.
- Nilai desimal untuk metrik count (mis. likes 10,5) ditolak atau dijelaskan; metrik count harus bilangan bulat.
- `collected_at` lebih lama dari `captured_at` adalah normal untuk impor historis; `captured_at` di masa lalu tidak boleh dipalsukan sistem.
- Zona waktu pengguna berbeda dengan UTC di batas hari; `period_end` inklusif/eksklusif harus dinyatakan dan diuji.
- Snapshot dengan metrik sama, waktu sama, sumber sama, tetapi nilai berbeda dalam satu batch harus ditolak sebagai duplikat/konflik input, bukan disimpan diam-diam.
- Nilai sangat besar di atas batas aman integer harus ditolak dengan pesan yang jelas, bukan kehilangan presisi.

Kasus tambahan yang wajib diuji untuk semua fitur: akses lintas workspace, peran tanpa izin, ID yang tidak ada, input kosong, payload melebihi batas, kegagalan dependensi, percobaan ulang, dan data demo yang tidak boleh bercampur dengan data nyata.

## 15. Risiko dan pertanyaan terbuka

**Risiko:**

- Model sempit vs lebar memengaruhi performa dashboard; keputusan teknis diambil saat F-06 dimulai dan diuji dengan volume acuan.
- Deteksi konflik dapat menghasilkan banyak flag bila platform dan impor sering berbeda; UI harus membantu tanpa membuat pengguna mengabaikan semuanya.
- Kesegaran default (24 jam/7 hari) adalah asumsi produk yang perlu dikonfirmasi.

**Pertanyaan terbuka:**

- OQ-01, OQ-03, OQ-04, OQ-14 memengaruhi desain penyimpanan dan retensi.

Pertanyaan terbuka yang menghambat implementasi wajib diselesaikan atau dijadikan asumsi tertulis di decision log sebelum fitur dimulai. Lihat juga [daftar pertanyaan terbuka](../../00-governance/assumptions-and-open-questions.md).

## 16. Di luar lingkup / ditunda

- Data lineage visual lanjutan, deduplikasi semantik lintas platform, dan pembersihan otomatis konfli.

## 17. Audit dokumen

Audit baseline ini hanya memeriksa dokumen, bukan perilaku aplikasi.

- [x] Metadata dan bagian 1–17 lengkap; tidak ada placeholder.
- [x] 12 FR, 12 AC, dan 7 E2E bernomor urut; setiap FR memiliki AC; setiap AC memiliki rencana bukti otomatis `AT-06-nn` dan/atau E2E; setiap rujukan AC pada E2E valid.
- [x] Aturan data kanonik, provenance, missing vs nol, keamanan, dan keadaan UI tercantum.
- [x] Status dokumen dan implementasi konsisten dengan [STATUS.md](../../STATUS.md); seluruh tautan relatif valid.
- [x] Tidak ada klaim bahwa fitur sudah diimplementasikan atau diuji.

**Hasil:** Lulus audit dokumen baseline — lihat [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md) dan [laporan baseline](../../reports/000-dokumentasi-baseline-report.md). Status ini tidak menyatakan fitur aplikasi lulus audit atau siap dipakai.

Kembali ke [katalog fitur](../README.md) · [artefak fitur](artifact.md) · [status](../../STATUS.md).
