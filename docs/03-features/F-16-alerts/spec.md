# F-16 — Alerts

| Field | Nilai |
|---|---|
| ID | F-16 |
| Fase | V1 |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Sumber PRD | §5.14 |
| Dependensi | F-08, F-11, F-15, F-06 |
| Dibutuhkan oleh | F-19 (bila alert dipakai sebagai konteks) |
| Urutan bangun | 16 |
| Terakhir diperbarui | 2026-12-22 |

Dokumen terkait: [katalog fitur](../README.md) · [status](../../STATUS.md) · [PRD data & metrik](../../01-prd/04-data-and-metric-requirements.md) · [protokol provenance & metrik](../../02-protocol/05-data-provenance-and-metric-protocol.md) · [glosarium](../../00-governance/glossary.md) · [decision log](../../00-governance/decision-log.md) · [PRD sumber](../../../ProfPulse_Master_Feature_PRD.md).

## 1. Tujuan dan hasil pengguna

**Tujuan.** Memberi tahu pengguna ketika sesuatu yang penting berubah melewati ambang yang mereka tetapkan: ER bergeser, pertumbuhan follower melonjak atau turun, post baru memiliki metrik, sinkronisasi gagal/token kedaluwarsa, atau data menjadi stale. Alert harus dapat ditindaklanjuti dan dapat diaudit: setiap kejadian menyimpan sumber, jendela waktu, ambang, nilai pemicu, dan sudah/tidaknya notifikasi terkirim. Alert tidak boleh muncul karena data hilang atau nol palsu.

**Hasil yang diharapkan:**

- Pengguna dapat membuat aturan alert untuk metrik dan ambang yang mereka tentukan, lalu menerima notifikasi in-app/email dengan bukti pemicu.
- Alert tidak spam (deduplikasi/cooldown) dan tidak menyesatkan (data tidak cukup → tidak ada alert).
- Kegagalan pengiriman notifikasi tercatat dan dapat dicoba ulang tanpa menggandakan alert.

## 2. Lingkup

**Termasuk:**

- Aturan alert untuk tipe: perubahan ER, perubahan growth followers, post baru dengan metrik, sync gagal/token kedaluwarsa, data stale.
- Operator ambang (`gt`, `gte`, `lt`, `lte`, `changed_by_pct`, `change_absolute`), jendela waktu, saluran in-app dan email.
- Evaluasi berbasis data kanonik setelah snapshot/job baru; deduplikasi, cooldown, dan status kejadian.
- Halaman daftar alert, detail bukti pemicu, tandai dibaca/akui, riwayat pengiriman.

**Tidak termasuk:**

- Webhook dan integrasi Slack/Teams (dapat ditambahkan kemudian sesuai OQ-11).
- Prediksi atau rekomendasi tindakan otomatis.
- Alert berbasis konten caption/AI.
- Notifikasi SMS/push mobile.

## 3. Aktor, izin, dan matriks akses

| Aksi | Owner | Admin | Analyst | Viewer | Catatan |
|---|---|---|---|---|---|
| Melihat alert dan riwayatnya | Ya | Ya | Ya | Ya (hanya alert yang ditujukan untuk workspace) | Tanpa data sensitif berlebih. |
| Membuat/mengubah/menonaktifkan aturan alert | Ya | Ya | Ya | Tidak | Perubahan aturan dicatat. |
| Menandai alert dibaca/diakui | Ya | Ya | Ya | Tidak | Viewer hanya baca. |

Izin di atas adalah syarat produk; penolakan wajib terjadi di server, bukan hanya dengan menyembunyikan kontrol UI.

## 4. Kebutuhan fungsional

Semua kebutuhan di bawah ini berprioritas **Wajib** untuk fase yang dinyatakan, kecuali bila sebuah kebutuhan secara eksplisit menyebut ketergantungan pada fitur lain. ID kebutuhan tidak boleh dipakai ulang untuk hal yang berbeda.

| ID | Kebutuhan | Prioritas | Jenis | AC |
|---|---|---|---|---|
| FR-16-01 | Analyst ke atas dapat membuat aturan alert dengan: nama, tipe, subjek (profil/all profil dalam workspace), metrik, operator, ambang, jendela waktu, saluran (`in_app`, `email`), dan status aktif. Aturan hanya dapat dibuat untuk metrik/tipe yang didukung; ambang harus angka valid (kecuali operator yang tidak memerlukannya). | Wajib | Fungsional | AC-16-01 |
| FR-16-02 | Evaluasi alert berjalan setelah data baru tersimpan (snapshot, post metric, sync job, status stale) dan memakai mesin kanonik F-06/F-08/F-11; alert hanya dipicu bila data yang dibutuhkan tersedia dan memenuhi syarat minimal (mis. dua titik untuk perbandingan, nilai sebelumnya bukan nol untuk perubahan persen). Data hilang tidak pernah dianggap nol atau memicu alert palsu. | Wajib | Data | AC-16-02 |
| FR-16-03 | Setiap `AlertEvent` yang dipicu menyimpan: aturan dan versinya, subjek, metrik, jendela waktu, ambang, nilai/observasi pemicu, sumber data (source_type/penyedia), waktu evaluasi, dan tautan bukti; detail ini ditampilkan di UI dan tidak boleh hilang saat notifikasi dikirim. | Wajib | Data | AC-16-03 |
| FR-16-04 | Sistem melakukan deduplikasi/cooldown: alert yang sama untuk aturan dan subjek yang sama dalam jendela cooldown (default 24 jam, dapat dikonfigurasi) tidak membuat kejadian/notifikasi baru, tetapi kejadian yang ada dapat diperbarui dengan observasi terbaru. Bila kondisi kembali normal, kejadian ditandai `resolved` dan alert baru boleh dibuat setelah kondisi terpicu lagi di luar cooldown. | Wajib | Aturan bisnis | AC-16-04 |
| FR-16-05 | Notifikasi in-app ditampilkan di daftar alert dengan status belum dibaca/dibaca; notifikasi email dikirim ke alamat anggota workspace yang berwenang (atau penerima yang dipilih) dan hanya memuat ringkasan aman + tautan ke aplikasi, tanpa token atau data sensitif. Pengiriman yang gagal dicatat dan di-retry terbatas tanpa menggandakan alert. | Wajib | Kegagalan | AC-16-05 |
| FR-16-06 | Aturan tipe kegagalan operasional (sync gagal, token perlu reauth, data stale) dibuat dari status F-15/F-06 tanpa membutuhkan ambang numerik; alert data stale dipicu hanya setelah melewati ambang kesegaran yang berlaku dan tidak berulang setiap evaluasi dalam cooldown. | Wajib | Fungsional | AC-16-06 |
| FR-16-07 | Pengguna dapat menonaktifkan/mengaktifkan aturan, mengakui (acknowledge) atau menandai alert selesai dengan catatan opsional; aksi ini tidak menghapus riwayat kejadian dan tidak mengubah data metrik. Aturan yang dihapus tidak memicu alert baru, tetapi riwayat kejadian tetap tersimpan. | Wajib | Fungsional | AC-16-07 |
| FR-16-08 | Viewer dapat melihat alert dan detailnya tetapi tidak dapat membuat/mengubah aturan atau mengakui alert; Analyst ke atas dapat mengelola aturan untuk workspace aktif. Semua evaluasi dan notifikasi dibatasi pada data workspace dan dataset yang dipilih; data demo diberi label demo. | Wajib | Keamanan | AC-16-08 |
| FR-16-09 | Halaman alert memiliki keadaan kosong, belum ada aturan, error, dan riwayat; status alert (terbuka, diakui, selesai, resolved) dan pengiriman disampaikan dengan teks/ikon, bukan warna saja; form aturan dan daftar dapat dioperasikan keyboard. | Wajib | Aksesibilitas | AC-16-09 |
| FR-16-10 | Audit event mencatat pembuatan/perubahan/penghapusan aturan, pengakuan alert, dan perubahan konfigurasi cooldown; log pengiriman mencatat saluran, status, percobaan, dan kode error tanpa isi email/token. | Wajib | Audit | AC-16-10 |

## 5. Alur pengguna

### 5.1 Alur utama

1. Analyst membuat aturan alert untuk metrik/subjek/jendela/ambang dan saluran.
2. Setelah sync/impor/evaluasi data, sistem mengevaluasi aturan terhadap data kanonik.
3. Bila ambang terlampaui dan cooldown mengizinkan, `AlertEvent` dibuat, notifikasi in-app/email dikirim, dan bukti pemicu disimpan.
4. Anggota workspace membuka detail, mengakui/menyelesaikan alert; kondisi normal menandai resolved.

### 5.2 Alur alternatif dan gagal

- Data belum cukup → evaluasi `insufficient_data`, tidak ada alert.
- Masih dalam cooldown → tidak ada event baru; event lama diperbarui.
- Pengiriman email gagal → status failed, retry terbatas, alert in-app tetap ada.
- Aturan dinonaktifkan/dihapus → tidak ada event baru; riwayat tetap.

## 6. Data dan kontrak

- `AlertRule`: `id`, `workspace_id`, `name`, `type`, `subject_type`/`subject_id`, `dataset`, `metric_key`, `operator`, `threshold`, `window_minutes`, `cooldown_minutes`, `channels[]`, `recipients[]` (opsional), `enabled`, `version`, `created_by`, `updated_at`.
- `AlertEvent`: `id`, `rule_id`, `rule_version`, `workspace_id`, `subject_id`, `metric_key`, `window_start`, `window_end`, `threshold`, `observed_value`, `previous_value`, `source_summary`, `status` (`open`, `acknowledged`, `resolved`, `dismissed`), `triggered_at`, `resolved_at`, `evidence_json`.
- `AlertDelivery`: `id`, `event_id`, `channel`, `recipient`, `status`, `attempt`, `error_code`, `sent_at`.

Kontrak data mengikuti aturan kanonik di [PRD data & metrik §4–§6](../../01-prd/04-data-and-metric-requirements.md): nilai hilang atau tidak didukung disimpan sebagai `NULL` dengan status/alasan, nol terukur disimpan sebagai `0`, setiap rekaman membawa provenance, dan data demo tidak dicampur dengan data nyata. Implementasi wajib menetapkan skema, tipe, indeks, dan constraint yang mewujudkan aturan ini sebelum endpoint atau UI dianggap selesai.

## 7. Aturan bisnis dan formula

- Tipe alert yang didukung V1: `er_change`, `follower_growth`, `new_post_metrics`, `sync_failed`, `reauth_required`, `data_stale`. Tipe atau metrik lain ditolak sampai capability ditambahkan.
- Perbandingan persentase memakai denominator aman: nilai sebelumnya 0/hilang → tidak ada alert perubahan persen; gunakan operator absolut bila diinginkan.
- Evaluasi harus idempoten: evaluasi ulang data yang sama tidak membuat event baru di luar aturan cooldown.
- Email penerima harus anggota workspace atau alamat yang diverifikasi; baseline mengirim ke anggota dengan role yang berwenang yang memilih menerima alert.
- Dataset demo alert dipisahkan; aturan untuk `all` tidak mencakup data demo bila workspace memiliki data nyata.

Setiap formula yang menghasilkan angka wajib menyimpan `formula_key`, versi, input, cakupan metrik, dan status hasil (`value`, `partial`, `not_available`). Pembulatan hanya dilakukan pada lapisan tampilan/ekspor; perhitungan memakai nilai penuh. Tidak ada `Infinity`, `NaN`, atau nilai pengganti untuk data yang hilang.

## 8. Keadaan UI, error, dan aksesibilitas

| Keadaan / aspek | Perilaku wajib |
|---|---|
| Loading | Skeleton daftar aturan/alert; status evaluasi tidak menampilkan hasil sementara sebagai final. |
| Kosong | Belum ada aturan: tampilkan contoh aturan yang dapat dibuat dan penjelasan bahwa alert butuh data cukup. |
| Error | Error evaluasi/pengiriman ditampilkan terpisah dari data alert; tidak menghapus riwayat. |
| Detail | Menampilkan ambang, jendela, nilai pemicu, sumber, dan tautan bukti. |
| Aksesibilitas | Form aturan berlabel; status memakai teks/ikon; daftar alert dapat dinavigasi keyboard. |

Keadaan tanpa izin memakai pesan penolakan yang tidak membocorkan data. Semua status penting disampaikan dengan teks atau ikon, bukan warna saja.

## 9. Keamanan, privasi, dan kepatuhan

- Aturan dan event dibatasi workspace; notifikasi hanya ke penerima yang sah dan tidak memuat token/data sensitif.
- Email penerima divalidasi; perubahan penerima dicatat di audit.
- Tautan di email mengarah ke aplikasi, bukan menyematkan token sesi di URL.

Kontrol wajib mengikuti [protokol keamanan, privasi, dan kepatuhan](../../02-protocol/06-security-privacy-compliance-protocol.md), termasuk pemeriksaan otorisasi di server, isolasi workspace/dataset, dan larangan mencatat token atau data sensitif di log.

## 10. Observabilitas dan audit

- Audit event: `alert_rule.created`, `alert_rule.updated`, `alert_rule.disabled`, `alert.acknowledged`, `alert.resolved`.
- Log evaluasi: jumlah aturan dievaluasi, jumlah event, alasan insufficient_data, durasi; tanpa nilai mentah sensitif.

Log dan audit event tidak boleh memuat token, payload mentah yang sensitif, atau data pribadi yang tidak diperlukan. ID korelasi (workspace, profil, pekerjaan, atau perhitungan) dipakai agar kejadian dapat ditelusuri.

## 11. Dependensi dan asumsi

- **Dependensi:** F-08, F-11, F-15, F-06.
- **Dibutuhkan oleh:** F-19 (bila alert dipakai sebagai konteks).
- **Urutan bangun:** 16 dari 21. Fitur ini tidak boleh dimulai sebelum dependensi yang relevan berstatus `Selesai` dan pengguna memberi persetujuan eksplisit.
- **Asumsi dan keputusan terkait:**
  - Kanal default in-app + email; webhook menunggu OQ-11.
  - Interval evaluasi mengikuti event data baru dan scheduler periodik (mis. stale check); tidak real-time lebih cepat dari data.
  - Nilai cooldown default 24 jam untuk alert perubahan; alert kegagalan dapat memakai cooldown lebih pendek yang dapat dikonfigurasi.

## 12. Acceptance criteria

| ID | Given / When / Then | FR | Jenis | Rencana bukti |
|---|---|---|---|---|
| AC-16-01 | **Given** Analyst membuat aturan “ER turun > 2 poin persentase dalam 7 hari untuk profil A”, **when** disimpan, **then** aturan aktif tampil dengan ambang, jendela, saluran, pembuat, dan waktu; **when** ambang kosong/bukan angka, **then** ditolak dengan pesan validasi. | FR-16-01 | Fungsional | E2E-16-01, AT-16-01 |
| AC-16-02 | **Given** aturan ER turun > 2 poin dan data ER sebelumnya hilang, **when** evaluasi berjalan, **then** tidak ada alert yang dibuat dan evaluasi dicatat `insufficient_data`; **given** data tersedia dan ambang terlampaui, **then** alert dibuat dengan nilai sebelum/sesudah. | FR-16-02 | Data | E2E-16-01, E2E-16-02, AT-16-02 |
| AC-16-03 | **Given** alert “followers naik > 5% dalam 7 hari” terpicu, **when** pengguna membuka detail, **then** tertulis nilai awal, nilai akhir, persentase, periode, sumber data, dan waktu evaluasi yang cocok dengan data kanonik. | FR-16-03 | Data | E2E-16-01, AT-16-03 |
| AC-16-04 | **Given** aturan dengan cooldown 24 jam terpicu pada 10.00, **when** evaluasi berikutnya pada 11.00 masih melewati ambang, **then** tidak ada event/notifikasi baru; **when** kondisi normal lalu terpicu lagi setelah cooldown, **then** event baru dibuat. | FR-16-04 | Aturan bisnis | E2E-16-03, AT-16-04 |
| AC-16-05 | **Given** alert terpicu dengan saluran email dan penyedia email gagal, **when** pengiriman gagal, **then** status pengiriman `failed` dengan alasan aman dan retry dilakukan terbatas; **when** retry berhasil, **then** hanya satu email sukses yang tercatat. | FR-16-05 | Kegagalan | E2E-16-04, AT-16-05 |
| AC-16-06 | **Given** data profil berumur 8 hari dengan ambang stale 7 hari, **when** evaluasi berjalan, **then** satu alert stale dibuat dengan umur data dan sumber terakhir; **given** sync gagal dengan kode reauth_required, **then** alert reauth dibuat untuk Owner/Admin. | FR-16-06 | Fungsional | E2E-16-05, AT-16-06 |
| AC-16-07 | **Given** alert aktif, **when** pengguna menonaktifkan aturan, **then** evaluasi berikutnya tidak membuat alert baru dan riwayat lama tetap ada; **when** alert diakui, **then** status pengakuan, aktor, dan waktu tercatat. | FR-16-07 | Fungsional | E2E-16-03, AT-16-07 |
| AC-16-08 | **Given** sesi Viewer, **when** memanggil endpoint buat/ubah aturan atau acknowledge, **then** ditolak 403; **given** aturan untuk dataset demo, **then** alert yang dihasilkan berlabel demo dan tidak mencampur data nyata. | FR-16-08 | Keamanan | E2E-16-06, AT-16-08 |
| AC-16-09 | **Given** pengguna keyboard membuat aturan dan membuka detail alert, **when** menelusuri detail dan formulir dengan keyboard, **then** semua field berlabel, pesan validasi terbaca, dan tombol aksi dapat dijangkau tanpa mouse. | FR-16-09 | Aksesibilitas | E2E-16-06, AT-16-09 |
| AC-16-10 | **Given** Analyst mengubah ambang aturan dari 2% ke 3%, **when** audit log dibaca, **then** tercatat aktor, aturan, nilai lama/baru, dan waktu; log email tidak memuat token atau data metrik mentah. | FR-16-10 | Audit | E2E-16-06, AT-16-10 |

Setiap `AC-16-nn` wajib memiliki uji otomatis `AT-16-nn` yang lulus saat implementasi dan, bila dirujuk, skenario E2E terkait. Kolom “Rencana bukti” adalah rencana verifikasi, bukan bukti yang sudah dijalankan.

## 13. Rencana uji end-to-end

| ID | Skenario | Data | Langkah | Hasil yang diharapkan | AC |
|---|---|---|---|---|---|
| E2E-16-01 | Alert ambang terpicu | ER 5% lalu 2% dalam 7 hari; aturan turun > 2 poin | Buat aturan → masukkan data baru → evaluasi → buka detail. | Event dibuat dengan nilai 5%→2%, ambang, jendela, sumber, waktu; notifikasi in-app muncul. | AC-16-01, AC-16-02, AC-16-03 |
| E2E-16-02 | Data hilang tidak memicu alert | ER sebelumnya missing | Evaluasi aturan perubahan persen. | Tidak ada alert; alasan insufficient_data tercatat. | AC-16-02 |
| E2E-16-03 | Cooldown dan resolve | Aturan cooldown 24 jam | Terpicu 10.00; evaluasi 11.00 masih terpicu; normal; terpicu lagi setelah cooldown. | Tidak ada event ganda dalam cooldown; event resolved saat normal; event baru setelah cooldown. | AC-16-04, AC-16-07 |
| E2E-16-04 | Email gagal dan retry | Penyedia email mock gagal dua kali lalu sukses | Terpicu → periksa pengiriman. | Status failed tercatat, retry terbatas, hanya satu email sukses; alert in-app tetap ada. | AC-16-05 |
| E2E-16-05 | Sync gagal, reauth, stale | Job gagal reauth; data 8 hari | Jalankan evaluasi. | Alert reauth untuk Owner/Admin dan alert stale dengan umur data; tidak berulang setiap evaluasi. | AC-16-06 |
| E2E-16-06 | RBAC | Viewer | Coba buat aturan/acknowledge lewat UI/endpoint. | Ditolak 403; Viewer tetap dapat melihat daftar. | AC-16-08, AC-16-09, AC-16-10 |

Selain skenario di atas, setiap `AC-16-nn` wajib memiliki uji otomatis `AT-16-nn` yang mencakup jalur normal dan minimal satu jalur negatif yang relevan. Level uji (unit/integrasi/kontrak/E2E) ditetapkan saat implementasi dan dicatat di artefak bersama hasil eksekusinya. Skenario belum dijalankan pada baseline dokumentasi.

## 14. Kasus batas dan negatif wajib

- Nilai sebelumnya 0 dan sekarang 100 → tidak ada alert persen; alert absolut hanya bila aturan memakai operator absolut.
- Dua aturan sama persis dibuat pengguna berbeda → diizinkan tetapi dapat menimbulkan notifikasi ganda; UI memberi peringatan duplikat aturan.
- Zona waktu pengguna dan jendela 7 hari → jendela dihitung dalam UTC berdasarkan periode data, ditampilkan dalam zona waktu pengguna.
- Alert untuk profil yang kemudian dihapus/diarsipkan → event lama tetap dengan penanda profil tidak aktif; aturan dinonaktifkan otomatis bila profil dihapus.
- Email bounce → status gagal dicatat; tidak retry tanpa batas.

Kasus tambahan yang wajib diuji untuk semua fitur: akses lintas workspace, peran tanpa izin, ID yang tidak ada, input kosong, payload melebihi batas, kegagalan dependensi, percobaan ulang, dan data demo yang tidak boleh bercampur dengan data nyata.

## 15. Risiko dan pertanyaan terbuka

**Risiko:**

- Ambang yang terlalu sensitif menghasilkan spam; cooldown dan UI yang jelas diperlukan.
- Kesalahan evaluasi dapat menimbulkan alert palsu yang merusak kepercayaan; semua alert harus memakai mesin kanonik dan diuji dengan data missing/zero.
- Pengiriman email melibatkan penyedia eksternal; kegagalan dan batas pengiriman harus ditangani.

**Pertanyaan terbuka:**

- OQ-11 (kanal notifikasi), kebijakan retensi log pengiriman, dan apakah alert dikirim ke semua anggota atau hanya yang berlangganan.

Pertanyaan terbuka yang menghambat implementasi wajib diselesaikan atau dijadikan asumsi tertulis di decision log sebelum fitur dimulai. Lihat juga [daftar pertanyaan terbuka](../../00-governance/assumptions-and-open-questions.md).

## 16. Di luar lingkup / ditunda

- Webhook/Slack/Teams, alert berbasis AI, dan ringkasan digest harian/minggua.

## 17. Audit dokumen

Audit baseline ini hanya memeriksa dokumen, bukan perilaku aplikasi.

- [x] Metadata dan bagian 1–17 lengkap; tidak ada placeholder.
- [x] 10 FR, 10 AC, dan 6 E2E bernomor urut; setiap FR memiliki AC; setiap AC memiliki rencana bukti otomatis `AT-16-nn` dan/atau E2E; setiap rujukan AC pada E2E valid.
- [x] Aturan data kanonik, provenance, missing vs nol, keamanan, dan keadaan UI tercantum.
- [x] Status dokumen dan implementasi konsisten dengan [STATUS.md](../../STATUS.md); seluruh tautan relatif valid.
- [x] Tidak ada klaim bahwa fitur sudah diimplementasikan atau diuji.

**Hasil:** Lulus audit dokumen baseline — lihat [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md) dan [laporan baseline](../../reports/000-dokumentasi-baseline-report.md). Status ini tidak menyatakan fitur aplikasi lulus audit atau siap dipakai.

Kembali ke [katalog fitur](../README.md) · [artefak fitur](artifact.md) · [status](../../STATUS.md).
