# F-15 — Scheduled Sync & Freshness

| Field | Nilai |
|---|---|
| ID | F-15 |
| Fase | V1 |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Sumber PRD | §6.6, §5.2 (freshness), §10 (A11) |
| Dependensi | F-03, F-21, F-06 |
| Dibutuhkan oleh | F-16, F-17, F-18, F-19 |
| Urutan bangun | 15 |
| Terakhir diperbarui | 2026-12-22 |

Dokumen terkait: [katalog fitur](../README.md) · [status](../../STATUS.md) · [PRD data & metrik](../../01-prd/04-data-and-metric-requirements.md) · [protokol provenance & metrik](../../02-protocol/05-data-provenance-and-metric-protocol.md) · [glosarium](../../00-governance/glossary.md) · [decision log](../../00-governance/decision-log.md) · [PRD sumber](../../../ProfPulse_Master_Feature_PRD.md).

## 1. Tujuan dan hasil pengguna

**Tujuan.** Menjalankan sinkronisasi berkala untuk koneksi yang sah: memilih profil yang jatuh tempo, memeriksa token dan kuota, mengambil metrik yang diizinkan, menyimpannya sebagai snapshot idempoten, memperbarui kesegaran, dan mencatat keberhasilan atau kegagalan. Aturan terpenting: kegagalan tidak pernah menghapus atau menimpa data valid dengan nol/kosong. Pengguna harus dapat melihat kapan data terakhir berhasil diperbarui dan mengapa sync gagal.

**Hasil yang diharapkan:**

- Data koneksi resmi diperbarui sesuai jadwal tanpa duplikasi snapshot dan tanpa melanggar kuota.
- Kegagalan, rate limit, atau token kedaluwarsa terlihat jelas; data terakhir yang valid tetap dipakai dengan label kesegaran.
- Pengguna dapat memicu sync manual dan melihat riwayat job.

## 2. Lingkup

**Termasuk:**

- Jadwal sync per koneksi (interval default, next_run_at) dan pemilihan job yang jatuh tempo.
- Pemeriksaan status koneksi/token/scope sebelum fetch; penanganan reauth.
- Eksekusi fetch melalui adapter F-21 dan penulisan melalui F-06 secara idempoten.
- Status job, retry/backoff, kunci konkurensi, dan riwayat error.
- Pembaruan status kesegaran dan tampilan terakhir sukses/gagal/berikutnya; sync manual.

**Tidak termasuk:**

- Menentukan kebijakan API platform atau menambah scope (F-03/F-21).
- Mengambil metrik di luar capability catalog.
- Notifikasi pengguna tingkat lanjut (F-16); baseline hanya status di UI dan event untuk alert.
- Sync real-time/webhook; baseline berbasis jadwal.

## 3. Aktor, izin, dan matriks akses

| Aksi | Owner | Admin | Analyst | Viewer | Catatan |
|---|---|---|---|---|---|
| Melihat status & riwayat sync | Ya | Ya | Ya | Ya | Tanpa token/payload sensitif. |
| Mengatur jadwal & memicu sync manual | Ya | Ya | Tidak | Tidak | Owner/Admin; baseline jadwal global default atau per koneksi. |
| Melihat diagnostik error | Ya | Ya | Ya | Tidak | Kode error yang aman. |

Izin di atas adalah syarat produk; penolakan wajib terjadi di server, bukan hanya dengan menyembunyikan kontrol UI.

## 4. Kebutuhan fungsional

Semua kebutuhan di bawah ini berprioritas **Wajib** untuk fase yang dinyatakan, kecuali bila sebuah kebutuhan secara eksplisit menyebut ketergantungan pada fitur lain. ID kebutuhan tidak boleh dipakai ulang untuk hal yang berbeda.

| ID | Kebutuhan | Prioritas | Jenis | AC |
|---|---|---|---|---|
| FR-15-01 | Scheduler memilih koneksi aktif yang `next_run_at`-nya sudah lewat (atau diminta manual) dan membuat `SyncJob` dengan ID unik; setiap koneksi memiliki jadwal yang dapat dikonfigurasi (default: setiap 6 jam) dan `next_run_at` dihitung dari keberhasilan/percobaan terakhir. | Wajib | Fungsional | AC-15-01 |
| FR-15-02 | Sebelum fetch, sistem memeriksa koneksi `active`, scope yang dibutuhkan tersedia, dan token dapat di-refresh. Bila token tidak valid/scope kurang, job tidak melakukan fetch, koneksi ditandai `needs_reauth` (bila token gagal) atau metrik terkait `unsupported` (bila scope kurang), dan alasan dicatat. | Wajib | Kegagalan | AC-15-02 |
| FR-15-03 | Sync hanya mengambil metrik yang dideklarasikan capability catalog dan diizinkan scope; hasil adapter ditulis ke F-06 dengan provenance `official_api`, `access_scope` sesuai akun, `api_version`, dan `captured_at`. Metrik yang tidak dikembalikan API dicatat `missing`/`unsupported` sesuai alasan, tidak pernah diisi 0. | Wajib | Data | AC-15-03 |
| FR-15-04 | Penulisan snapshot bersifat idempoten terhadap `(profile/post, metrik, captured_at, source)` atau kunci setara; menjalankan ulang job yang sama atau tumpang tindih jendela waktu tidak menggandakan snapshot/post. Post yang sudah ada diperbarui metriknya melalui snapshot baru, bukan diduplikasi. | Wajib | Kegagalan | AC-15-04 |
| FR-15-05 | Bila fetch gagal total, sebagian, atau mengembalikan data tidak valid, sistem tidak menulis nilai pengganti untuk metrik yang gagal dan tidak menghapus snapshot/post valid. Job dicatat `failed` atau `partial` dengan kode error; metrik yang berhasil tetap disimpan dengan status parsial bila relevan, dan data lama tetap menjadi data terbaru yang valid untuk metrik yang gagal. | Wajib | Kegagalan | AC-15-05 |
| FR-15-06 | Retry otomatis menggunakan backoff eksponensial dengan jitter dan batas percobaan, menghormati `Retry-After`/rate limit; setelah batas tercapai job berstatus `failed` dan dijadwalkan pada `next_run_at` normal, bukan loop tak terbatas. Kegagalan autentikasi tidak di-retry otomatis tanpa reauth. | Wajib | Kegagalan | AC-15-06 |
| FR-15-07 | Hanya satu job sync boleh berjalan untuk koneksi/profil yang sama pada satu waktu (kunci/lease); job manual saat job lain berjalan ditolak atau digabung dengan penjelasan, bukan dijalankan paralel yang menimbulkan duplikasi/rate limit ganda. | Wajib | Kegagalan | AC-15-07 |
| FR-15-08 | Setelah setiap job, status kesegaran profil diperbarui berdasarkan data terakhir yang berhasil dan waktu acuan; halaman profil/dashboard menampilkan waktu sukses terakhir, waktu upaya terakhir, status upaya terakhir, dan jadwal berikutnya. Kegagalan tidak mengubah waktu sukses terakhir menjadi waktu gagal. | Wajib | Data | AC-15-08 |
| FR-15-09 | Riwayat `SyncJob` dapat dilihat (status, mulai/selesai, durasi, jumlah metrik ditulis, kode error) dan dibatasi per workspace; pengguna berwenang dapat memicu sync manual untuk koneksi aktif dan melihat hasilnya; Viewer hanya membaca ringkasan. | Wajib | Keamanan | AC-15-09 |
| FR-15-10 | Log dan audit event tidak memuat token, payload mentah, atau data pribadi berlebih; aksi perubahan jadwal, sync manual, kegagalan reauth, dan kill switch adapter dicatat dengan aktor/waktu/workspace. | Wajib | Keamanan | AC-15-10 |
| FR-15-11 | Halaman/riwayat sync memiliki keadaan kosong, berjalan, sukses, partial, gagal, dan perlu reauth yang jelas; status disampaikan lewat teks dan ikon, dan tombol sync manual memiliki status sibuk serta umpan balik. | Wajib | Aksesibilitas | AC-15-11 |

## 5. Alur pengguna

### 5.1 Alur utama

1. Scheduler menemukan koneksi jatuh tempo → membuat job → memeriksa koneksi/token.
2. Adapter mengambil data yang diizinkan → hasil dinormalisasi → ditulis idempoten ke F-06 dengan provenance.
3. Job selesai sukses/partial/gagal → status kesegaran dan waktu sukses terakhir diperbarui → riwayat tercatat.
4. Owner/Admin melihat status, memicu sync manual bila perlu, atau menghubungkan ulang bila `needs_reauth`.

### 5.2 Alur alternatif dan gagal

- Rate limit → backoff sesuai Retry-After; setelah batas job gagal dan dijadwalkan normal.
- Token invalid → needs_reauth, tanpa retry otomatis, data lama tetap.
- Sebagian metrik gagal → job partial; metrik yang gagal tidak ditimpa.
- Sync manual saat job berjalan → ditolak/digabung.

## 6. Data dan kontrak

- `SyncSchedule` (bila per koneksi): `connection_id`, `interval_minutes`, `next_run_at`, `enabled`, `updated_by`.
- `SyncJob`: `id`, `workspace_id`, `connection_id`, `trigger` (`schedule`/`manual`/`retry`), `status` (`queued`, `running`, `succeeded`, `partial`, `failed`, `skipped`), `started_at`, `finished_at`, `attempt`, `metrics_written`, `error_code`, `error_detail_redacted`, `cursor`.
- `SyncWatermark`: `connection_id`, `last_success_at`, `last_attempt_at`, `last_status`, `next_run_at`.
- Data hasil ditulis melalui F-06; tidak ada tabel metrik terpisah.

Kontrak data mengikuti aturan kanonik di [PRD data & metrik §4–§6](../../01-prd/04-data-and-metric-requirements.md): nilai hilang atau tidak didukung disimpan sebagai `NULL` dengan status/alasan, nol terukur disimpan sebagai `0`, setiap rekaman membawa provenance, dan data demo tidak dicampur dengan data nyata. Implementasi wajib menetapkan skema, tipe, indeks, dan constraint yang mewujudkan aturan ini sebelum endpoint atau UI dianggap selesai.

## 7. Aturan bisnis dan formula

- `last_success_at` hanya diperbarui bila job sukses/partial memiliki minimal satu metrik valid yang ditulis; kegagalan tidak mengubahnya.
- `next_run_at` dijadwalkan dari waktu selesai + interval, atau lebih lambat bila Retry-After; tidak boleh lebih cepat dari batas rate limit.
- Job partial dianggap kegagalan untuk alert yang relevan tetapi data yang berhasil tetap tersedia; status kesegaran per metrik mengikuti data terakhir masing-masing.
- Pagination API harus aman diulang; cursor hanya disimpan setelah halaman berhasil ditulis agar crash tidak melewatkan data.
- Kebijakan jadwal default adalah usulan produk (6 jam) dan dapat dikonfigurasi; tidak ada janji real-time.

Setiap formula yang menghasilkan angka wajib menyimpan `formula_key`, versi, input, cakupan metrik, dan status hasil (`value`, `partial`, `not_available`). Pembulatan hanya dilakukan pada lapisan tampilan/ekspor; perhitungan memakai nilai penuh. Tidak ada `Infinity`, `NaN`, atau nilai pengganti untuk data yang hilang.

## 8. Keadaan UI, error, dan aksesibilitas

| Keadaan / aspek | Perilaku wajib |
|---|---|
| Loading | Status job dan waktu terakhir dimuat; tombol sync manual sibuk. |
| Kosong | Belum ada koneksi/job: jelaskan bahwa sync hanya untuk koneksi API aktif. |
| Partial / gagal | Kode error yang dapat dibaca, metrik yang gagal, waktu upaya, dan tindakan (coba lagi, reauth). |
| Needs reauth | Banner untuk Owner/Admin dengan tautan ke F-03; data lama tetap tampil. |
| Aksesibilitas | Status job disampaikan dengan teks/ikon; tabel riwayat berheader; tombol memiliki status sibuk yang diumumkan. |

Keadaan tanpa izin memakai pesan penolakan yang tidak membocorkan data. Semua status penting disampaikan dengan teks atau ikon, bukan warna saja.

## 9. Keamanan, privasi, dan kepatuhan

- Scheduler dan worker hanya memakai token dari secret store; tidak pernah mengirim token ke klien.
- Job dibatasi per workspace/koneksi; worker memeriksa kepemilikan sebelum menulis.
- Payload error provider diredaksi sebelum disimpan/ditampilkan; tidak ada stack trace di UI.

Kontrol wajib mengikuti [protokol keamanan, privasi, dan kepatuhan](../../02-protocol/06-security-privacy-compliance-protocol.md), termasuk pemeriksaan otorisasi di server, isolasi workspace/dataset, dan larangan mencatat token atau data sensitif di log.

## 10. Observabilitas dan audit

- Log terstruktur per job: job_id, connection_id, status, durasi, metrics_written, error_code, attempt; tanpa payload mentah.
- Audit event: `sync.manual_requested`, `sync.schedule_updated`, `sync.job_failed`, `sync.reauth_required_at`.
- Metrik operasional: jumlah job sukses/partial/gagal, umur data terakhir, 429 rate.

Log dan audit event tidak boleh memuat token, payload mentah yang sensitif, atau data pribadi yang tidak diperlukan. ID korelasi (workspace, profil, pekerjaan, atau perhitungan) dipakai agar kejadian dapat ditelusuri.

## 11. Dependensi dan asumsi

- **Dependensi:** F-03, F-21, F-06.
- **Dibutuhkan oleh:** F-16, F-17, F-18, F-19.
- **Urutan bangun:** 15 dari 21. Fitur ini tidak boleh dimulai sebelum dependensi yang relevan berstatus `Selesai` dan pengguna memberi persetujuan eksplisit.
- **Asumsi dan keputusan terkait:**
  - Interval default 6 jam dapat diubah sesuai kuota platform pada capability catalog; tidak ada sync lebih cepat dari yang diizinkan.
  - Sync tidak mengambil lebih dari yang dibutuhkan UI/analitik; field yang tidak dipetakan tidak disimpan mentah jangka panjang.
  - Job berjalan pada worker/queue yang andal; bila stack belum dipilih, kontrak job tetap sama.

## 12. Acceptance criteria

| ID | Given / When / Then | FR | Jenis | Rencana bukti |
|---|---|---|---|---|
| AC-15-01 | **Given** koneksi aktif dengan `next_run_at` di masa lalu, **when** scheduler berjalan, **then** satu job dibuat dan `next_run_at` berikutnya dijadwalkan; **given** `next_run_at` belum lewat, **then** tidak ada job otomatis. | FR-15-01 | Fungsional | E2E-15-01, AT-15-01 |
| AC-15-02 | **Given** token refresh mengembalikan invalid_grant, **when** job sync dimulai, **then** tidak ada panggilan API metrik, job berstatus `failed` dengan kode `reauth_required`, koneksi `needs_reauth`, dan data valid lama tetap utuh. | FR-15-02 | Kegagalan | E2E-15-04, AT-15-02 |
| AC-15-03 | **Given** adapter mengembalikan profil dengan followers 12000, likes 45, dan tidak mengembalikan saves, **when** sync selesai, **then** followers/likes tersimpan dengan provenance lengkap dan saves berstatus unsupported/missing beralasan, bukan 0. | FR-15-03 | Data | E2E-15-01, AT-15-03 |
| AC-15-04 | **Given** job sync sukses, **when** job yang sama dijalankan ulang untuk data yang sama, **then** jumlah snapshot dan post tidak bertambah; **given** post yang sama muncul lagi dengan metrik baru, **then** snapshot baru dibuat untuk post yang sama, bukan post kedua. | FR-15-04 | Kegagalan | E2E-15-06, AT-15-04 |
| AC-15-05 | **Given** post memiliki likes valid 50, **when** sync berikutnya gagal mengambil likes (timeout) tetapi berhasil mengambil comments, **then** likes terbaru tetap 50, comments baru tersimpan, job berstatus partial dengan `likes_fetch_failed`, dan tidak ada likes 0/NULL baru. | FR-15-05 | Kegagalan | E2E-15-02, AT-15-05 |
| AC-15-06 | **Given** API mengembalikan 429 dengan Retry-After 60 detik, **when** job gagal, **then** percobaan berikutnya tidak lebih cepat dari 60 detik, jumlah percobaan dibatasi, dan setelah batas job failed tanpa loop; **given** 401 invalid token, **then** tidak ada retry otomatis. | FR-15-06 | Kegagalan | E2E-15-03, AT-15-06 |
| AC-15-07 | **Given** job sync untuk koneksi X sedang berjalan, **when** Owner memicu sync manual untuk X, **then** permintaan ditolak/digabung dengan pesan “sync sedang berjalan” dan tidak ada job paralel untuk koneksi yang sama. | FR-15-07 | Kegagalan | E2E-15-05, AT-15-07 |
| AC-15-08 | **Given** sukses terakhir 10.00 dan kegagalan 16.00, **when** panel status dibuka, **then** tertulis sukses terakhir 10.00, upaya terakhir 16.00 gagal, dan data tetap berlabel sesuai umur dari 10.00. | FR-15-08 | Data | E2E-15-01, E2E-15-02, AT-15-08 |
| AC-15-09 | **Given** tiga job sync dengan hasil berbeda, **when** riwayat dibuka, **then** ketiganya tampil dengan status dan jumlah metrik; Viewer tidak melihat tombol sync manual dan endpoint menolaknya 403. | FR-15-09 | Keamanan | AT-15-09 |
| AC-15-10 | **Given** job gagal dengan error provider yang memuat potongan token di pesan mentah, **when** log disimpan, **then** token telah diredaksi dan hanya kode error aman yang tampil di UI. | FR-15-10 | Keamanan | AT-15-10 |
| AC-15-11 | **Given** job partial, **when** pengguna membuka detail, **then** tertulis metrik mana yang berhasil/gagal, waktu, dan tindakan berikutnya; tombol sync manual menonaktifkan diri saat berjalan dan mengumumkan hasil. | FR-15-11 | Aksesibilitas | AT-15-11 |

Setiap `AC-15-nn` wajib memiliki uji otomatis `AT-15-nn` yang lulus saat implementasi dan, bila dirujuk, skenario E2E terkait. Kolom “Rencana bukti” adalah rencana verifikasi, bukan bukti yang sudah dijalankan.

## 13. Rencana uji end-to-end

| ID | Skenario | Data | Langkah | Hasil yang diharapkan | AC |
|---|---|---|---|---|---|
| E2E-15-01 | Sync sukses dengan provenance | Adapter mock mengembalikan profil/post/metrik | Jalankan sync → periksa snapshot/post dan halaman status. | Data tersimpan dengan source/scope/api_version; waktu sukses terakhir dan next_run_at benar; post tidak duplikat. | AC-15-01, AC-15-03, AC-15-08 |
| E2E-15-02 | Sync gagal tidak menimpa data valid | Data likes 50; sync berikutnya timeout untuk likes | Jalankan sync gagal → baca ulang metrik. | likes tetap 50; job gagal/partial beralasan; waktu sukses terakhir tidak berubah. | AC-15-05, AC-15-08 |
| E2E-15-03 | Retry dan rate limit | Mock 429 Retry-After 60, lalu 500 berulang | Jalankan job → periksa jadwal retry dan batas percobaan. | Retry tidak lebih cepat dari 60 detik, jumlah dibatasi, setelah batas job failed tanpa loop; last_success tetap. | AC-15-06 |
| E2E-15-04 | Reauth dan scope kurang | Mock invalid_grant; mock scope tanpa izin insight | Jalankan sync. | Invalid token → needs_reauth tanpa fetch; scope kurang → metrik terkait unsupported/ditolak, bukan 0. | AC-15-02 |
| E2E-15-05 | Kunci konkurensi | Job berjalan untuk koneksi X | Picu sync manual untuk X. | Ditolak/digabung; tidak ada job paralel. | AC-15-07 |
| E2E-15-06 | Idempotensi | Job sukses dijalankan ulang dengan data sama | Jalankan ulang job. | Jumlah snapshot/post tidak bertambah. | AC-15-04 |

Selain skenario di atas, setiap `AC-15-nn` wajib memiliki uji otomatis `AT-15-nn` yang mencakup jalur normal dan minimal satu jalur negatif yang relevan. Level uji (unit/integrasi/kontrak/E2E) ditetapkan saat implementasi dan dicatat di artefak bersama hasil eksekusinya. Skenario belum dijalankan pada baseline dokumentasi.

## 14. Kasus batas dan negatif wajib

- Sync berjalan melewati tengah malam/zona waktu: `captured_at` UTC tetap benar; tampilan mengikuti zona waktu pengguna.
- Platform tidak mengembalikan daftar post baru karena gangguan sementara: jangan hapus post lama; tandai hasil kosong untuk ditinjau.
- Job crash setelah menulis sebagian halaman: lease kedaluwarsa, job diulang dari cursor terakhir yang tersimpan tanpa duplikasi.
- Koneksi diputus saat job berjalan: job dibatalkan/dihentikan; tidak ada penulisan setelah revoke.
- Adapter dinonaktifkan kill switch saat job berjalan: job dihentikan aman; data valid lama utuh.

Kasus tambahan yang wajib diuji untuk semua fitur: akses lintas workspace, peran tanpa izin, ID yang tidak ada, input kosong, payload melebihi batas, kegagalan dependensi, percobaan ulang, dan data demo yang tidak boleh bercampur dengan data nyata.

## 15. Risiko dan pertanyaan terbuka

**Risiko:**

- Kuota platform dapat habis karena banyak koneksi; penjadwalan harus menghormati kuota dan dapat diatur per provider.
- Job partial meningkatkan kompleksitas status kesegaran per metrik; UI harus menampilkan per metrik, bukan satu label global yang menyesatkan.
- Uji live bergantung pada akun/aplikasi developer (OQ-12/OQ-13); tanpa itu bukti hanya mock berlabel.

**Pertanyaan terbuka:**

- OQ-12, OQ-13, OQ-14 (volume), dan interval default final per provider.

Pertanyaan terbuka yang menghambat implementasi wajib diselesaikan atau dijadikan asumsi tertulis di decision log sebelum fitur dimulai. Lihat juga [daftar pertanyaan terbuka](../../00-governance/assumptions-and-open-questions.md).

## 16. Di luar lingkup / ditunda

- Webhook real-time, sinkronisasi berbasis perubahan (incremental delta) di luar pagination aman, dan penjadwalan per profi.

## 17. Audit dokumen

Audit baseline ini hanya memeriksa dokumen, bukan perilaku aplikasi.

- [x] Metadata dan bagian 1–17 lengkap; tidak ada placeholder.
- [x] 11 FR, 11 AC, dan 6 E2E bernomor urut; setiap FR memiliki AC; setiap AC memiliki rencana bukti otomatis `AT-15-nn` dan/atau E2E; setiap rujukan AC pada E2E valid.
- [x] Aturan data kanonik, provenance, missing vs nol, keamanan, dan keadaan UI tercantum.
- [x] Status dokumen dan implementasi konsisten dengan [STATUS.md](../../STATUS.md); seluruh tautan relatif valid.
- [x] Tidak ada klaim bahwa fitur sudah diimplementasikan atau diuji.

**Hasil:** Lulus audit dokumen baseline — lihat [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md) dan [laporan baseline](../../reports/000-dokumentasi-baseline-report.md). Status ini tidak menyatakan fitur aplikasi lulus audit atau siap dipakai.

Kembali ke [katalog fitur](../README.md) · [artefak fitur](artifact.md) · [status](../../STATUS.md).
