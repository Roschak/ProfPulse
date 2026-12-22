# F-03 — Platform Connections & OAuth

| Field | Nilai |
|---|---|
| ID | F-03 |
| Fase | V1 |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Sumber PRD | §6.2 (OAuth), §5.1 (connect via OAuth), §8, §10 (A12) |
| Dependensi | F-01, F-02, F-06 (dan capability catalog dari F-21 untuk daftar provider aktif) |
| Dibutuhkan oleh | F-21, F-15, F-16, F-17 |
| Urutan bangun | 13 |
| Terakhir diperbarui | 2026-12-22 |

Dokumen terkait: [katalog fitur](../README.md) · [status](../../STATUS.md) · [PRD data & metrik](../../01-prd/04-data-and-metric-requirements.md) · [protokol provenance & metrik](../../02-protocol/05-data-provenance-and-metric-protocol.md) · [glosarium](../../00-governance/glossary.md) · [decision log](../../00-governance/decision-log.md) · [PRD sumber](../../../ProfPulse_Master_Feature_PRD.md).

## 1. Tujuan dan hasil pengguna

**Tujuan.** Mengelola koneksi resmi antara workspace dan akun platform: memulai OAuth dengan aman, menyimpan token terenkripsi, menautkan akun ke profil, memantau status koneksi, dan memungkinkan pengguna memutus/mencabut akses. Fitur ini hanya menangani izin dan siklus hidup token. Pengambilan metrik dilakukan adapter F-21/F-15; koneksi tidak boleh memberi kesan bahwa semua metrik akan tersedia.

**Hasil yang diharapkan:**

- Owner/Admin dapat menghubungkan akun yang didukung, melihat scope dan status, serta memutus koneksi kapan saja.
- Token tidak pernah bocor ke browser, log, ekspor, atau artefak; pencabutan benar-benar menghentikan akses.
- Kegagalan OAuth atau refresh token tidak merusak data valid dan ditangani dengan status yang jelas.

## 2. Lingkup

**Termasuk:**

- Daftar koneksi platform per workspace, status, scope, akun eksternal, dan waktu terkait.
- Alur OAuth authorization code (dengan PKCE bila didukung), validasi state, callback server-side.
- Enkripsi token, refresh server-side, rotasi, dan pencabutan token.
- Penautan akun eksternal ke profil workspace dan pencegahan duplikat.
- Disconnect/revoke yang menghentikan job dan menghapus token.

**Tidak termasuk:**

- Implementasi pemanggilan API metrik platform (F-21).
- Sinkronisasi terjadwal (F-15) dan penjadwalan notifikasi (F-16).
- Login pengguna memakai akun sosial platform (bukan tujuan fitur ini).
- Koneksi ke akun yang tidak mendukung OAuth resmi atau belum disetujui (tetap lewat impor/manual).

## 3. Aktor, izin, dan matriks akses

| Aksi | Owner | Admin | Analyst | Viewer | Catatan |
|---|---|---|---|---|---|
| Melihat daftar koneksi & status (tanpa token) | Ya | Ya | Ya | Ya | Viewer hanya status ringkas. |
| Menghubungkan akun platform | Ya | Ya | Tidak | Tidak | Hanya Owner/Admin. |
| Memutus / mencabut koneksi | Ya | Ya | Tidak | Tidak | Mencabut token dan menghentikan sync. |
| Memicu sinkron manual | Ya | Ya | Tidak | Tidak | Eksekusi oleh F-15; kontrol ada di Owner/Admin. |

Izin di atas adalah syarat produk; penolakan wajib terjadi di server, bukan hanya dengan menyembunyikan kontrol UI.

## 4. Kebutuhan fungsional

Semua kebutuhan di bawah ini berprioritas **Wajib** untuk fase yang dinyatakan, kecuali bila sebuah kebutuhan secara eksplisit menyebut ketergantungan pada fitur lain. ID kebutuhan tidak boleh dipakai ulang untuk hal yang berbeda.

| ID | Kebutuhan | Prioritas | Jenis | AC |
|---|---|---|---|---|
| FR-03-01 | Halaman koneksi menampilkan per workspace: platform, akun eksternal (nama/ID yang aman ditampilkan), profil tertaut, scope yang diberikan dalam bahasa yang dapat dipahami, status (`pending`, `active`, `needs_reauth`, `revoked`, `error`), siapa menghubungkan, kapan, dan waktu sync terakhir; token tidak pernah ditampilkan. | Wajib | Fungsional | AC-03-01 |
| FR-03-02 | Hanya Owner/Admin yang dapat memulai koneksi; sistem hanya menawarkan provider yang berstatus aktif di capability catalog (F-21). Permintaan koneksi ke provider tidak dikenal/tidak aktif ditolak di server. | Wajib | Kepatuhan | AC-03-02 |
| FR-03-03 | Alur OAuth menggunakan authorization code di server dengan parameter `state` acak berentropi tinggi yang terikat sesi dan kedaluwarsa, PKCE bila platform mendukung, serta `redirect_uri` yang terdaftar di allowlist. Callback memvalidasi state, sesi, dan error dari provider sebelum menukar kode. | Wajib | Keamanan | AC-03-03 |
| FR-03-04 | Sistem hanya meminta scope minimum yang diperlukan untuk fitur yang disetujui; daftar scope yang diminta dan diberikan dicatat. Bila pengguna menolak atau tidak memberikan scope wajib, koneksi tidak dibuat dan UI menjelaskan dampaknya. | Wajib | Kepatuhan | AC-03-04 |
| FR-03-05 | Access token dan refresh token disimpan terenkripsi menggunakan secret manager/KMS dengan kunci terpisah dari database; hanya referensi (`token_ref`) dan metadata (kedaluwarsa, scope) yang disimpan di tabel koneksi. Token tidak boleh muncul di log, pesan error, HTML, URL, ekspor, atau artefak uji. | Wajib | Keamanan | AC-03-05 |
| FR-03-06 | Refresh token dilakukan di server sebelum access token kedaluwarsa; bila refresh gagal atau scope dicabut di sisi provider, koneksi ditandai `needs_reauth`, job sinkronisasi berikutnya tidak dijalankan, data valid sebelumnya tetap utuh, dan pengguna diberi tahu untuk menghubungkan ulang. | Wajib | Kegagalan | AC-03-06 |
| FR-03-07 | Setelah callback sukses, sistem menautkan akun eksternal ke profil workspace yang dipilih atau membuat profil baru dengan `platform_profile_id` dari provider; satu akun eksternal per provider hanya dapat memiliki satu koneksi aktif per workspace, dan penautan ke profil workspace lain ditolak. | Wajib | Aturan bisnis | AC-03-07 |
| FR-03-08 | Owner/Admin dapat memutus koneksi: sistem mencabut token di sisi provider bila endpoint revoke tersedia, menghapus token tersimpan, menghentikan/membatalkan job sync untuk koneksi itu, mengubah status menjadi `revoked`, dan mencatat audit event. Profil dan metrik valid yang pernah dikumpulkan tetap ada dengan provenance-nya. | Wajib | Fungsional | AC-03-08 |
| FR-03-09 | Semua koneksi, state OAuth, dan token dibatasi per workspace; pengguna workspace lain tidak dapat melihat, memakai, atau memutus koneksi. Endpoint callback dan mulai koneksi dilindungi rate limit serta tidak membocorkan detail internal pada error. | Wajib | Keamanan | AC-03-09 |
| FR-03-10 | Halaman koneksi menampilkan keadaan kosong, pending, aktif, perlu reauth, error, dan dicabut; tombol hubungkan/putuskan dapat dioperasikan keyboard dan konsekuensi pemutusan dijelaskan sebelum konfirmasi. | Wajib | Aksesibilitas | AC-03-10 |

## 5. Alur pengguna

### 5.1 Alur utama

1. Owner/Admin membuka Koneksi → memilih provider aktif → memilih/ membuat profil tertaut → diarahkan ke halaman otorisasi provider.
2. Pengguna menyetujui scope minimum; provider mengarahkan kembali ke callback; server memvalidasi state, menukar kode, mengenkripsi token, dan menyimpan koneksi aktif.
3. Sistem menampilkan koneksi beserta scope dan status; F-15 dapat memicu sinkronisasi.
4. Owner/Admin dapat memutus koneksi; token dicabut, job dihentikan, data lama tetap dengan provenance.

### 5.2 Alur alternatif dan gagal

- Pengguna menolak izin → tidak ada koneksi; pesan jelas.
- State kedaluwarsa/digunakan ulang → ditolak, pengguna memulai ulang alur.
- Refresh gagal → `needs_reauth`; data lama utuh; Owner/Admin menghubungkan ulang.
- Revoke di provider gagal → token lokal tetap dihapus, koneksi `revoked`, kegagalan revoke provider dicatat untuk ditindaklanjuti.

## 6. Data dan kontrak

- `PlatformConnection`: `id`, `workspace_id`, `platform`, `external_account_id`, `external_account_name`, `profile_id`, `scopes[]`, `status`, `token_ref`, `connected_by`, `connected_at`, `last_sync_at`, `needs_reauth_at`, `revoked_at`, `revoke_error`.
- `OAuthCredential`: `id`, `connection_id`, `ciphertext`, `key_version`, `expires_at`, `refreshed_at`, `token_type`; tidak pernah diekspos lewat API publik.
- `OAuthState`: `id`, `workspace_id`, `user_id`, `provider`, `state_hash`, `code_verifier_ref` (bila PKCE), `expires_at`, `consumed_at`; sekali pakai.
- `AuditEvent`: aksi koneksi tanpa token/scope sensitif berlebih.

Kontrak data mengikuti aturan kanonik di [PRD data & metrik §4–§6](../../01-prd/04-data-and-metric-requirements.md): nilai hilang atau tidak didukung disimpan sebagai `NULL` dengan status/alasan, nol terukur disimpan sebagai `0`, setiap rekaman membawa provenance, dan data demo tidak dicampur dengan data nyata. Implementasi wajib menetapkan skema, tipe, indeks, dan constraint yang mewujudkan aturan ini sebelum endpoint atau UI dianggap selesai.

## 7. Aturan bisnis dan formula

- Hanya provider yang tercantum aktif di capability catalog dan lolos checklist kepatuhan yang dapat dihubungkan.
- Satu akun eksternal aktif per provider per workspace; reconnect menggantikan koneksi lama secara atomik atau ditolak bila konflik.
- Token dienkripsi dengan kunci yang dikelola KMS/secret manager; rotasi kunci tidak memutus koneksi (re-enkripsi saat aman).
- Pemutusan koneksi tidak menghapus metrik historis; penghapusan data dilakukan lewat alur F-01/F-02/F-06.
- Mock provider hanya untuk pengujian dan selalu berlabel mock; tidak pernah muncul sebagai koneksi aktif di UI produksi.

Setiap formula yang menghasilkan angka wajib menyimpan `formula_key`, versi, input, cakupan metrik, dan status hasil (`value`, `partial`, `not_available`). Pembulatan hanya dilakukan pada lapisan tampilan/ekspor; perhitungan memakai nilai penuh. Tidak ada `Infinity`, `NaN`, atau nilai pengganti untuk data yang hilang.

## 8. Keadaan UI, error, dan aksesibilitas

| Keadaan / aspek | Perilaku wajib |
|---|---|
| Loading | Daftar koneksi dan status dimuat tanpa menampilkan token. |
| Kosong | Belum ada koneksi: tampilkan provider yang tersedia dan penjelasan bahwa impor/manual tetap bisa dipakai. |
| Needs reauth / error | Pesan yang menjelaskan tindakan; tautan hubungkan ulang; data lama tetap terlihat. |
| Revoked | Koneksi tampil di riwayat dengan status dicabut, tanpa tombol untuk memakai token lama. |
| Aksesibilitas | Dialog konfirmasi putus koneksi dapat dioperasikan keyboard; status tidak hanya warna. |

Keadaan tanpa izin memakai pesan penolakan yang tidak membocorkan data. Semua status penting disampaikan dengan teks atau ikon, bukan warna saja.

## 9. Keamanan, privasi, dan kepatuhan

- Client secret dan kunci enkripsi hanya di server/secret manager; tidak pernah dikirim ke browser.
- Callback memvalidasi state, sesi, dan redirect URI; code hanya ditukar sekali dan tidak dicatat di log.
- Token tidak masuk ke URL setelah callback selesai; halaman sukses tidak memuat token.
- Rate limit endpoint mulai koneksi/callback; error generik untuk pihak tidak berwenang.

Kontrol wajib mengikuti [protokol keamanan, privasi, dan kepatuhan](../../02-protocol/06-security-privacy-compliance-protocol.md), termasuk pemeriksaan otorisasi di server, isolasi workspace/dataset, dan larangan mencatat token atau data sensitif di log.

## 10. Observabilitas dan audit

- Audit event: `connection.started`, `connection.connected`, `connection.reauth_required`, `connection.revoked`, `connection.revoke_failed_at_provider`, `connection.connect_failed`.
- Log hanya memuat provider, workspace, connection ID, kode error; tidak pernah authorization code/token.

Log dan audit event tidak boleh memuat token, payload mentah yang sensitif, atau data pribadi yang tidak diperlukan. ID korelasi (workspace, profil, pekerjaan, atau perhitungan) dipakai agar kejadian dapat ditelusuri.

## 11. Dependensi dan asumsi

- **Dependensi:** F-01, F-02, F-06 (dan capability catalog dari F-21 untuk daftar provider aktif).
- **Dibutuhkan oleh:** F-21, F-15, F-16, F-17.
- **Urutan bangun:** 13 dari 21. Fitur ini tidak boleh dimulai sebelum dependensi yang relevan berstatus `Selesai` dan pengguna memberi persetujuan eksplisit.
- **Asumsi dan keputusan terkait:**
  - Daftar provider aktif dan detail OAuth mengikuti F-21; F-03 tidak mendefinisikan endpoint platform secara langsung.
  - Login pengguna tidak memakai provider ini.
  - Bila platform tidak mendukung revoke token, pencabutan lokal tetap dilakukan dan pengguna diarahkan untuk mencabut akses di pengaturan platform.

## 12. Acceptance criteria

| ID | Given / When / Then | FR | Jenis | Rencana bukti |
|---|---|---|---|---|
| AC-03-01 | **Given** koneksi aktif, **when** halaman koneksi dibuka, **then** daftar koneksi menampilkan platform, akun, scope, status, dan waktu; tidak ada access/refresh token di DOM, respons API, maupun sumber halaman. | FR-03-01 | Fungsional | E2E-03-01, AT-03-01 |
| AC-03-02 | **Given** provider `linkedin` belum aktif di capability catalog, **when** pengguna memanggil endpoint mulai koneksi untuk provider itu, **then** ditolak dengan pesan bahwa provider belum didukung; tidak ada permintaan OAuth keluar. | FR-03-02 | Kepatuhan | E2E-03-06, AT-03-02 |
| AC-03-03 | **Given** callback dengan `state` tidak cocok, kedaluwarsa, atau bukan milik sesi, **when** diterima, **then** ditolak tanpa menukar kode/token dan tanpa menyimpan koneksi; state yang sah dan belum dipakai berhasil menukar kode sekali saja. | FR-03-03 | Keamanan | E2E-03-01, E2E-03-02, AT-03-03 |
| AC-03-04 | **Given** pengguna menolak izin di halaman provider, **when** callback error diterima, **then** tidak ada koneksi/token tersimpan, pengguna kembali ke halaman koneksi dengan pesan yang dapat dipahami, dan tidak ada data profil yang diubah. | FR-03-04 | Kepatuhan | E2E-03-01, AT-03-04 |
| AC-03-05 | **Given** koneksi berhasil dibuat, **when** database, log aplikasi, log akses, dan artefak uji diperiksa, **then** tidak ditemukan token asli; yang ada hanya ciphertext/referensi dan metadata yang diizinkan. | FR-03-05 | Keamanan | E2E-03-03, AT-03-05 |
| AC-03-06 | **Given** refresh mengembalikan `invalid_grant`, **when** proses refresh berjalan, **then** koneksi berstatus `needs_reauth`, tidak ada data metrik yang dihapus/dinolinolkan, dan pesan reauthorization tampil untuk Owner/Admin. | FR-03-06 | Kegagalan | E2E-03-04, AT-03-06 |
| AC-03-07 | **Given** akun YouTube eksternal sudah tertaut ke profil A, **when** pengguna mencoba menautkannya ke profil B di workspace yang sama, **then** sistem menawarkan membuka profil A atau menolak; tidak ada dua koneksi aktif untuk akun yang sama. | FR-03-07 | Aturan bisnis | E2E-03-01, AT-03-07 |
| AC-03-08 | **Given** koneksi aktif, **when** Owner memutus koneksi, **then** status menjadi `revoked`, token tidak dapat dipakai lagi, job berikutnya tidak berjalan, data metrik sebelumnya tetap dapat dibaca, dan audit event mencatat aktor/waktu. | FR-03-08 | Fungsional | E2E-03-05, AT-03-08 |
| AC-03-09 | **Given** pengguna workspace B mengetahui ID koneksi workspace A, **when** ia mencoba melihat/memutus/memicu sync, **then** respons tidak ditemukan/ditolak tanpa data; **given** callback error, **then** pesan tidak memuat token, kode, atau stack trace. | FR-03-09 | Keamanan | E2E-03-06, AT-03-09 |
| AC-03-10 | **Given** pengguna keyboard membuka dialog putus koneksi, **when** menekan Escape lalu mengonfirmasi, **then** fokus terkelola, konsekuensi (sync berhenti, data lama tetap ada) terbaca, dan hanya konfirmasi yang mencabut koneksi. | FR-03-10 | Aksesibilitas | AT-03-10 |

Setiap `AC-03-nn` wajib memiliki uji otomatis `AT-03-nn` yang lulus saat implementasi dan, bila dirujuk, skenario E2E terkait. Kolom “Rencana bukti” adalah rencana verifikasi, bukan bukti yang sudah dijalankan.

## 13. Rencana uji end-to-end

| ID | Skenario | Data | Langkah | Hasil yang diharapkan | AC |
|---|---|---|---|---|---|
| E2E-03-01 | Hubungkan akun (mock provider) | Provider mock aktif, akun uji | Mulai koneksi → setujui scope → callback → cek halaman koneksi. | Koneksi aktif, profil tertaut, scope tercatat, token tidak terlihat di respons/DOM. | AC-03-01, AC-03-03, AC-03-04, AC-03-07 |
| E2E-03-02 | State OAuth tidak sah | State acak/kedaluwarsa | Panggil callback dengan state salah. | Ditolak; tidak ada koneksi/token; tidak ada kebocoran detail. | AC-03-03 |
| E2E-03-03 | Token tidak bocor | Koneksi berhasil | Periksa database, log, HTML, ekspor, artefak uji untuk token asli. | Token asli tidak ditemukan di mana pun; hanya ciphertext/referensi. | AC-03-05 |
| E2E-03-04 | Refresh gagal | Mock refresh invalid_grant | Jalankan refresh. | Status needs_reauth; data lama utuh; pesan untuk Owner/Admin. | AC-03-06 |
| E2E-03-05 | Putus koneksi | Koneksi aktif dengan data | Putus koneksi → coba sync lagi → buka data lama. | Status revoked; token tidak dapat dipakai; sync tidak berjalan; data lama tetap terbaca. | AC-03-08 |
| E2E-03-06 | RBAC dan isolasi | Analyst/Viewer; workspace lain | Coba mulai koneksi/putus; akses ID koneksi workspace lain. | Aksi terlarang ditolak 403/tidak ditemukan; tidak ada data yang terkirim. | AC-03-02, AC-03-09 |

Selain skenario di atas, setiap `AC-03-nn` wajib memiliki uji otomatis `AT-03-nn` yang mencakup jalur normal dan minimal satu jalur negatif yang relevan. Level uji (unit/integrasi/kontrak/E2E) ditetapkan saat implementasi dan dicatat di artefak bersama hasil eksekusinya. Skenario belum dijalankan pada baseline dokumentasi.

## 14. Kasus batas dan negatif wajib

- Callback diterima dua kali (refresh halaman) → state sudah dikonsumsi, tidak ada koneksi ganda.
- Pengguna menyelesaikan OAuth untuk akun yang sudah tertaut ke workspace lain miliknya → tidak boleh memindahkan koneksi tanpa pemutusan eksplisit.
- Token kedaluwarsa saat callback sedang diproses → refresh atau minta ulang, jangan menyimpan koneksi rusak.
- Scope yang diberikan pengguna lebih sedikit dari yang diminta → koneksi dicatat dengan scope aktual; capability yang membutuhkan scope hilang ditandai unsupported, bukan error fatal.
- Provider mengembalikan error tanpa callback yang dapat diparse → halaman error generik, state tetap dapat kedaluwarsa.

Kasus tambahan yang wajib diuji untuk semua fitur: akses lintas workspace, peran tanpa izin, ID yang tidak ada, input kosong, payload melebihi batas, kegagalan dependensi, percobaan ulang, dan data demo yang tidak boleh bercampur dengan data nyata.

## 15. Risiko dan pertanyaan terbuka

**Risiko:**

- Kesalahan konfigurasi redirect URI/scope dapat menyebabkan penolakan provider; dokumentasi provider wajib diverifikasi saat F-21 dimulai.
- Refresh token rotation yang tidak ditangani dapat memutus koneksi; kontrak adapter harus menguji rotasi.
- Kebocoran token adalah risiko tertinggi; pemeriksaan log dan enkripsi wajib dibuktikan di audit.

**Pertanyaan terbuka:**

- OQ-12/OQ-13 (akun uji dan aplikasi developer) menghambat uji live, bukan implementasi dengan mock.

Pertanyaan terbuka yang menghambat implementasi wajib diselesaikan atau dijadikan asumsi tertulis di decision log sebelum fitur dimulai. Lihat juga [daftar pertanyaan terbuka](../../00-governance/assumptions-and-open-questions.md).

## 16. Di luar lingkup / ditunda

- Koneksi ke provider tanpa OAuth resmi, multi-akun per profil, dan login sosial penggun.

## 17. Audit dokumen

Audit baseline ini hanya memeriksa dokumen, bukan perilaku aplikasi.

- [x] Metadata dan bagian 1–17 lengkap; tidak ada placeholder.
- [x] 10 FR, 10 AC, dan 6 E2E bernomor urut; setiap FR memiliki AC; setiap AC memiliki rencana bukti otomatis `AT-03-nn` dan/atau E2E; setiap rujukan AC pada E2E valid.
- [x] Aturan data kanonik, provenance, missing vs nol, keamanan, dan keadaan UI tercantum.
- [x] Status dokumen dan implementasi konsisten dengan [STATUS.md](../../STATUS.md); seluruh tautan relatif valid.
- [x] Tidak ada klaim bahwa fitur sudah diimplementasikan atau diuji.

**Hasil:** Lulus audit dokumen baseline — lihat [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md) dan [laporan baseline](../../reports/000-dokumentasi-baseline-report.md). Status ini tidak menyatakan fitur aplikasi lulus audit atau siap dipakai.

Kembali ke [katalog fitur](../README.md) · [artefak fitur](artifact.md) · [status](../../STATUS.md).
