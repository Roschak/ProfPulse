# F-01 — Workspace, Onboarding & Roles

| Field | Nilai |
|---|---|
| ID | F-01 |
| Fase | MVP |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Sumber PRD | §5.15, §6.1, §10 (A18) |
| Dependensi | Tidak ada (fitur pertama) |
| Dibutuhkan oleh | F-02, F-03, F-04, F-05, F-13, F-14, F-16 |
| Urutan bangun | 1 |
| Terakhir diperbarui | 2026-12-22 |

Dokumen terkait: [katalog fitur](../README.md) · [status](../../STATUS.md) · [PRD data & metrik](../../01-prd/04-data-and-metric-requirements.md) · [protokol provenance & metrik](../../02-protocol/05-data-provenance-and-metric-protocol.md) · [glosarium](../../00-governance/glossary.md) · [decision log](../../00-governance/decision-log.md) · [PRD sumber](../../../ProfPulse_Master_Feature_PRD.md).

## 1. Tujuan dan hasil pengguna

**Tujuan.** Menyediakan batas kerja yang aman bagi satu tim atau organisasi: workspace sebagai isolasi data, onboarding yang menjelaskan cara data masuk dan batasannya, serta role yang membatasi siapa boleh membaca, mengubah, menghubungkan akun, dan menghapus data. Tanpa fitur ini tidak ada tempat yang sah untuk menyimpan profil, metrik, kampanye, atau laporan. Onboarding juga menjadi titik pertama produk menjelaskan bahwa akses API bergantung pada platform dan bahwa impor/demo adalah jalur yang setara untuk memulai.

**Hasil yang diharapkan:**

- Pengguna baru dapat membuat workspace, memahami pilihan sumber data, dan mencapai dashboard kosong yang siap diisi.
- Setiap resource berdata terikat pada satu workspace; percobaan mengakses resource workspace lain ditolak.
- Owner/Admin dapat mengundang anggota, mengubah role, mengekspor data workspace, dan menghapus workspace dengan aman.

## 2. Lingkup

**Termasuk:**

- Pembuatan workspace dengan nama, tujuan, zona waktu, dan mata uang default.
- Wizard onboarding: tujuan, pilihan platform, penjelasan cara akses data (OAuth, manual, impor, demo), persetujuan catatan sumber data dan privasi.
- Anggota workspace, undangan, dan role `owner`, `admin`, `analyst`, `viewer`.
- Pemeriksaan session, keanggotaan, role, dan isolasi workspace di server.
- Audit event untuk aksi sensitif.
- Ekspor data workspace untuk portabilitas dan penghapusan workspace dengan konfirmasi.

**Tidak termasuk:**

- Login sosial/OAuth platform sebagai sumber data (menjadi F-03).
- SSO enterprise, SCIM, dan izin granular per profil (V2 atau lebih baru).
- Tautan laporan publik read-only (perluasan F-14 di V2).
- Billing, langganan, dan manajemen kuota komersial.

## 3. Aktor, izin, dan matriks akses

| Aksi | Owner | Admin | Analyst | Viewer | Catatan |
|---|---|---|---|---|---|
| Membuat workspace | Ya | — | — | — | Pembuat otomatis menjadi owner pertama. |
| Mengundang / mengubah role anggota | Ya | Ya | Tidak | Tidak | Owner tidak dapat diturunkan bila ia satu-satunya owner aktif. |
| Mengubah pengaturan workspace | Ya | Ya | Tidak | Tidak | Zona waktu, mata uang, nama. |
| Melihat data workspace | Ya | Ya | Ya | Ya | Selalu dibatasi pada workspace aktif. |
| Mengekspor data workspace | Ya | Ya | Tidak | Tidak | Sesuai acceptance A18; Viewer hanya dapat membaca laporan yang dibagikan. |
| Menghapus workspace | Ya | Tidak | Tidak | Tidak | Hanya owner; perlu konfirmasi nama workspace. |

Izin di atas adalah syarat produk; penolakan wajib terjadi di server, bukan hanya dengan menyembunyikan kontrol UI.

## 4. Kebutuhan fungsional

Semua kebutuhan di bawah ini berprioritas **Wajib** untuk fase yang dinyatakan, kecuali bila sebuah kebutuhan secara eksplisit menyebut ketergantungan pada fitur lain. ID kebutuhan tidak boleh dipakai ulang untuk hal yang berbeda.

| ID | Kebutuhan | Prioritas | Jenis | AC |
|---|---|---|---|---|
| FR-01-01 | Pengguna terautentikasi dapat membuat workspace dengan nama wajib, tujuan (pribadi, agensi, riset merek, pelacakan kampanye), zona waktu IANA, dan mata uang ISO 4217; pembuat menjadi owner aktif pertama. | Wajib | Fungsional | AC-01-01 |
| FR-01-02 | Wizard onboarding menjelaskan empat jalur data (OAuth resmi, entri manual, impor CSV/XLSX, dataset demo) beserta batasnya, meminta pengguna memilih minimal satu platform, dan mencatat persetujuan catatan sumber data serta privasi sebelum dashboard dibuat; pengguna dapat melewati langkah opsional dan melanjutkan nanti. | Wajib | Fungsional | AC-01-02 |
| FR-01-03 | Owner/Admin dapat mengundang anggota melalui email dengan role yang dipilih; undangan memiliki masa berlaku, token acak, dapat dibatalkan, dan penerimaan undangan hanya berhasil bila email undangan cocok dengan akun yang login. | Wajib | Keamanan | AC-01-03 |
| FR-01-04 | Sistem menegakkan role di server: `viewer` hanya membaca; `analyst` boleh mengelola data analitik (profil, impor, kampanye, analisis) tetapi tidak mengelola anggota/koneksi/penghapusan workspace; `admin` dan `owner` boleh mengelola workspace. Aksi terlarang ditolak walaupun UI dimanipulasi. | Wajib | Keamanan | AC-01-04 |
| FR-01-05 | Setiap operasi baca/tulis resource berdata wajib memeriksa keanggotaan pengguna pada workspace resource tersebut; ID resource milik workspace lain tidak boleh mengungkap keberadaannya. | Wajib | Keamanan | AC-01-05 |
| FR-01-06 | Workspace selalu memiliki minimal satu owner aktif; sistem mencegah owner terakhir keluar, diturunkan, atau dinonaktifkan. Perubahan role terakhir yang sah dicatat di audit log. | Wajib | Aturan bisnis | AC-01-06 |
| FR-01-07 | Sistem mencatat audit event append-only untuk pembuatan workspace, perubahan pengaturan, undangan, perubahan role, ekspor, penghapusan, dan percobaan akses terlarang; metadata tidak memuat token, password, atau isi data sensitif. | Wajib | Audit | AC-01-07 |
| FR-01-08 | Owner/Admin dapat meminta ekspor data workspace berupa arsip terstruktur (minimal JSON/CSV) yang memuat manifest versi, data profil, snapshot, post, metrik, perhitungan tersimpan, kampanye, dan audit event yang diizinkan; tautan unduhan memakai token acak, kedaluwarsa, dan hanya dapat diakses anggota berwenang. | Wajib | Fungsional | AC-01-08 |
| FR-01-09 | Owner dapat menghapus workspace setelah mengetik ulang nama workspace dan mengonfirmasi; sistem lebih dulu membatalkan/mencabut koneksi dan job aktif, lalu menghapus atau menganonimkan data sesuai kebijakan retensi, dan mencatat audit event penghapusan. | Wajib | Fungsional | AC-01-09 |
| FR-01-10 | Semua halaman workspace memerlukan sesi terautentikasi; pengguna tanpa sesi diarahkan ke halaman masuk tanpa membocorkan data. Logout mengakhiri sesi di server, dan session ID berubah setelah login (mencegah session fixation). | Wajib | Keamanan | AC-01-10 |
| FR-01-11 | Keadaan kosong, loading, error, dan tanpa izin ditampilkan dengan pesan yang dapat dipahami; wizard dan matriks role dapat dioperasikan dengan keyboard serta status persetujuan tidak disampaikan hanya lewat warna. | Wajib | Aksesibilitas | AC-01-11 |

## 5. Alur pengguna

### 5.1 Alur utama

1. Pengguna mendaftar/masuk, membuat workspace, mengisi nama, tujuan, zona waktu, dan mata uang.
2. Wizard onboarding menampilkan penjelasan cara data masuk; pengguna memilih platform dan mencentang persetujuan.
3. Sistem mencatat persetujuan, membuat keanggotaan owner, dan menampilkan dashboard kosong dengan langkah berikutnya (tambah profil, impor, atau demo).
4. Owner mengundang anggota dan memilih role; anggota menerima undangan dan bergabung.

### 5.2 Alur alternatif dan gagal

- Undangan kedaluwarsa atau email tidak cocok → ditolak dengan pesan yang tidak membocorkan data akun lain; Owner dapat mengirim ulang undangan baru.
- Pengguna mencoba mengakses resource workspace lain → respons tidak ditemukan/ditolak; percobaan sensitif dicatat.
- Owner terakhir mencoba turun dari role → aksi ditolak dan dijelaskan.
- Owner menghapus workspace → konfirmasi nama, pembatalan job/koneksi, penghapusan, audit event; pengguna diarahkan keluar workspace.

## 6. Data dan kontrak

- `Workspace`: `id`, `name`, `purpose` (enum), `timezone` (IANA), `currency` (ISO 4217), `status`, `onboarding_state`, `consent_version`, `consented_at`, `created_by`, `created_at`, `deleted_at`.
- `WorkspaceMember`: `workspace_id`, `user_id`, `role` (`owner`/`admin`/`analyst`/`viewer`), `status` (`invited`/`active`/`removed`), `invited_by`, `joined_at`; unik per `(workspace_id, user_id)`.
- `Invitation`: `id`, `workspace_id`, `email_normalized`, `role`, `token_hash`, `expires_at`, `accepted_at`, `revoked_at`; token asli tidak disimpan di database.
- `AuditEvent`: `id`, `workspace_id`, `actor_id`, `action`, `target_type`, `target_id`, `metadata_redacted`, `occurred_at`; append-only.
- `DataExportJob`: `id`, `workspace_id`, `requested_by`, `status`, `manifest`, `file_ref`, `expires_at`.

Kontrak data mengikuti aturan kanonik di [PRD data & metrik §4–§6](../../01-prd/04-data-and-metric-requirements.md): nilai hilang atau tidak didukung disimpan sebagai `NULL` dengan status/alasan, nol terukur disimpan sebagai `0`, setiap rekaman membawa provenance, dan data demo tidak dicampur dengan data nyata. Implementasi wajib menetapkan skema, tipe, indeks, dan constraint yang mewujudkan aturan ini sebelum endpoint atau UI dianggap selesai.

## 7. Aturan bisnis dan formula

- Pembuat workspace otomatis menjadi owner; tidak ada workspace tanpa owner aktif.
- Role bersifat aditif sesuai tabel; tidak ada role kustom pada MVP.
- Nama workspace wajib 1–120 karakter setelah trim; email dinormalisasi (trim + lowercase) sebelum perbandingan.
- Zona waktu dan mata uang disimpan sebagai kode standar, bukan teks bebas, agar filter tanggal dan uang konsisten.
- Penghapusan workspace adalah aksi owner tunggal yang tidak dapat dibatalkan setelah konfirmasi; UI menjelaskan konsekuensinya sebelum eksekusi.

Setiap formula yang menghasilkan angka wajib menyimpan `formula_key`, versi, input, cakupan metrik, dan status hasil (`value`, `partial`, `not_available`). Pembulatan hanya dilakukan pada lapisan tampilan/ekspor; perhitungan memakai nilai penuh. Tidak ada `Infinity`, `NaN`, atau nilai pengganti untuk data yang hilang.

## 8. Keadaan UI, error, dan aksesibilitas

| Keadaan / aspek | Perilaku wajib |
|---|---|
| Loading | Kerangka halaman dan status wizard; tidak menampilkan data workspace lain. |
| Kosong | Dashboard kosong menjelaskan tiga langkah berikutnya: tambah profil, impor, atau coba demo. |
| Sebagian / error | Bila pembuatan workspace berhasil tetapi langkah berikutnya gagal, pengguna dapat melanjutkan onboarding tanpa membuat duplikat. |
| Tanpa izin | Halaman anggota menampilkan penjelasan bahwa role tidak memiliki akses, tanpa detail data. |
| Aksesibilitas | Fokus terlihat, urutan tab logis, pesan error terkait field, status persetujuan memakai teks dan ikon. |

Keadaan tanpa izin memakai pesan penolakan yang tidak membocorkan data. Semua status penting disampaikan dengan teks atau ikon, bukan warna saja.

## 9. Keamanan, privasi, dan kepatuhan

- Session dan cookie mengikuti protokol keamanan; token undangan disimpan sebagai hash, acak, sekali pakai, dan kedaluwarsa.
- Pemeriksaan role dan workspace dilakukan di server pada setiap endpoint; UI hanya menyembunyikan aksi sebagai kenyamanan.
- Rate limit login, undangan, dan permintaan ekspor; respons error tidak membedakan email terdaftar/tidak.
- Arsip ekspor dan file sementara dihapus setelah masa retensi; tautan unduhan tidak dapat ditebak.

Kontrol wajib mengikuti [protokol keamanan, privasi, dan kepatuhan](../../02-protocol/06-security-privacy-compliance-protocol.md), termasuk pemeriksaan otorisasi di server, isolasi workspace/dataset, dan larangan mencatat token atau data sensitif di log.

## 10. Observabilitas dan audit

- Audit event wajib: `workspace.created`, `onboarding.consent_recorded`, `member.invited`, `member.role_changed`, `member.removed`, `workspace.export_requested`, `workspace.export_downloaded`, `workspace.deleted`, `access.denied` (tanpa payload sensitif).
- Log terstruktur untuk job ekspor: ID job, workspace, status, durasi, kode error; tanpa token/email di URL.

Log dan audit event tidak boleh memuat token, payload mentah yang sensitif, atau data pribadi yang tidak diperlukan. ID korelasi (workspace, profil, pekerjaan, atau perhitungan) dipakai agar kejadian dapat ditelusuri.

## 11. Dependensi dan asumsi

- **Dependensi:** Tidak ada (fitur pertama).
- **Dibutuhkan oleh:** F-02, F-03, F-04, F-05, F-13, F-14, F-16.
- **Urutan bangun:** 1 dari 21. Fitur ini tidak boleh dimulai sebelum dependensi yang relevan berstatus `Selesai` dan pengguna memberi persetujuan eksplisit.
- **Asumsi dan keputusan terkait:**
  - Stack, penyedia autentikasi, hosting, dan retensi belum dipilih (OQ-01 s.d. OQ-04); default di PRD rinci dipakai sampai diputuskan.
  - Autentikasi minimum adalah akun email/password atau setara yang aman; MFA untuk admin dapat ditambahkan tanpa mengubah acceptance dasar.
  - Ekspor portabilitas workspace di sini adalah arsip data mentah; laporan PDF/CSV/XLSX adalah F-14.

## 12. Acceptance criteria

| ID | Given / When / Then | FR | Jenis | Rencana bukti |
|---|---|---|---|---|
| AC-01-01 | **Given** pengguna terautentikasi tanpa workspace, **when** mengisi nama, tujuan, zona waktu, dan mata uang lalu menyimpan, **then** workspace dibuat dengan pembuat sebagai `owner` dan pengguna diarahkan ke onboarding. | FR-01-01 | Fungsional | E2E-01-01, AT-01-01 |
| AC-01-02 | **Given** owner baru menyelesaikan pembuatan workspace, **when** ia menyelesaikan wizard dan mencentang persetujuan, **then** persetujuan tercatat dengan versi teks dan waktu, pilihan platform tersimpan, dan dashboard kosong ditampilkan; bila persetujuan belum dicentang, dashboard belum dibuat. | FR-01-02 | Fungsional | E2E-01-01, AT-01-02 |
| AC-01-03 | **Given** Owner mengundang `viewer@example.test` sebagai Viewer, **when** undangan diterima oleh akun dengan email tersebut sebelum kedaluwarsa, **then** anggota aktif dengan role Viewer terbentuk dan audit event mencatat undangan serta penerimaan. | FR-01-03 | Keamanan | E2E-01-02, AT-01-03 |
| AC-01-04 | **Given** sesi Viewer atau Analyst aktif, **when** ia memanggil langsung endpoint ubah role, undang anggota, atau hapus workspace, **then** server menolak dengan status 403 dan tidak ada perubahan data. | FR-01-04 | Keamanan | E2E-01-02, AT-01-04 |
| AC-01-05 | **Given** pengguna adalah owner workspace A dan resource milik workspace B, **when** pengguna meminta/mengubah resource B dengan ID-nya, **then** respons adalah tidak ditemukan atau ditolak tanpa membocorkan isi workspace B. | FR-01-05 | Keamanan | E2E-01-03, AT-01-05 |
| AC-01-06 | **Given** workspace hanya memiliki satu owner aktif, **when** owner mencoba menurunkan dirinya sendiri atau menghapus keanggotaan terakhirnya, **then** aksi ditolak dengan penjelasan dan owner tetap aktif. | FR-01-06 | Aturan bisnis | E2E-01-04, AT-01-06 |
| AC-01-07 | **Given** Owner mengubah role anggota lalu mengundang anggota baru, **when** audit log dibaca, **then** kedua aksi tercatat dengan aktor, target, waktu, workspace, dan metadata yang sudah diredaksi tanpa secret. | FR-01-07 | Audit | E2E-01-02, AT-01-07 |
| AC-01-08 | **Given** workspace berisi data, **when** Owner meminta ekspor, **then** job ekspor dibuat, arsip dapat diunduh sebelum kedaluwarsa, isinya sesuai manifest, dan percobaan mengunduh tanpa sesi/izin ditolak. | FR-01-08 | Fungsional | E2E-01-05, AT-01-08 |
| AC-01-09 | **Given** workspace dengan koneksi dan data, **when** Owner mengonfirmasi penghapusan, **then** koneksi ditandai dicabut, job dihentikan, data workspace tidak lagi dapat diakses, dan audit event penghapusan tercatat tanpa PII berlebih. | FR-01-09 | Fungsional | E2E-01-05, AT-01-09 |
| AC-01-10 | **Given** pengguna belum login atau sudah logout, **when** ia membuka URL dashboard workspace, **then** ia tidak melihat data apa pun dan diarahkan ke halaman masuk; setelah login, ID sesi baru berbeda dari sebelumnya. | FR-01-10 | Keamanan | E2E-01-06, AT-01-10 |
| AC-01-11 | **Given** pengguna hanya memakai keyboard dan screen reader pada wizard onboarding, **when** ia berpindah langkah dan mencoba lanjut tanpa persetujuan, **then** fokus terlihat, label terbaca, pesan kesalahan diumumkan, dan tombol lanjut tidak membuka akses tanpa persetujuan. | FR-01-11 | Aksesibilitas | E2E-01-01, AT-01-11 |

Setiap `AC-01-nn` wajib memiliki uji otomatis `AT-01-nn` yang lulus saat implementasi dan, bila dirujuk, skenario E2E terkait. Kolom “Rencana bukti” adalah rencana verifikasi, bukan bukti yang sudah dijalankan.

## 13. Rencana uji end-to-end

| ID | Skenario | Data | Langkah | Hasil yang diharapkan | AC |
|---|---|---|---|---|---|
| E2E-01-01 | Onboarding sampai dashboard kosong | Akun baru, data uji | Daftar → buat workspace → isi wizard → centang persetujuan → selesai. | Workspace dan keanggotaan owner ada; persetujuan tercatat; dashboard kosong dengan langkah berikutnya tampil. | AC-01-01, AC-01-02, AC-01-11 |
| E2E-01-02 | Undangan dan pembatasan role | Dua akun uji | Owner mengundang akun kedua sebagai Viewer; akun kedua menerima; mencoba mengubah data lewat UI dan endpoint langsung. | Undangan diterima; aksi baca diizinkan; aksi tulis ditolak 403 dan tidak mengubah data. | AC-01-03, AC-01-04, AC-01-07 |
| E2E-01-03 | Isolasi workspace | Dua workspace, dua akun | Akun A meminta resource workspace B dengan ID yang diketahui. | Respons tidak ditemukan/ditolak; tidak ada data B yang tampil. | AC-01-05 |
| E2E-01-04 | Owner terakhir | Workspace dengan satu owner | Owner mencoba menurunkan dirinya atau keluar. | Aksi ditolak; owner tetap aktif. | AC-01-06 |
| E2E-01-05 | Ekspor dan hapus workspace | Workspace berisi satu profil dan satu snapshot | Minta ekspor → unduh → periksa manifest → hapus workspace → coba akses ulang. | Arsip valid dan kedaluwarsa; setelah hapus data tidak dapat diakses; audit event ada. | AC-01-08, AC-01-09 |
| E2E-01-06 | Akses tanpa sesi | Browser tanpa sesi | Buka URL dashboard dan unduhan arsip ekspor. | Diarahkan ke halaman masuk; tidak ada data atau file yang terkirim. | AC-01-10 |

Selain skenario di atas, setiap `AC-01-nn` wajib memiliki uji otomatis `AT-01-nn` yang mencakup jalur normal dan minimal satu jalur negatif yang relevan. Level uji (unit/integrasi/kontrak/E2E) ditetapkan saat implementasi dan dicatat di artefak bersama hasil eksekusinya. Skenario belum dijalankan pada baseline dokumentasi.

## 14. Kasus batas dan negatif wajib

- Dua permintaan pembuatan workspace bersamaan dari pengguna yang sama tidak boleh menghasilkan workspace duplikat tanpa disadari.
- Undangan untuk email yang sudah menjadi anggota harus ditolak dengan pesan jelas, bukan membuat keanggotaan ganda.
- Menghapus workspace saat job ekspor/impor/sinkron berjalan harus membatalkan atau menunggu job dengan aman tanpa menulis data setelah penghapusan.
- Perubahan role owner terakhir saat ada permintaan bersamaan harus diserialisasi sehingga minimal satu owner selalu ada.
- Nama workspace berisi karakter khusus/HTML harus di-escape di UI dan ekspor.
- Token unduhan ekspor yang kedaluwarsa atau sudah dicabut harus gagal tanpa membocorkan isi arsip.

Kasus tambahan yang wajib diuji untuk semua fitur: akses lintas workspace, peran tanpa izin, ID yang tidak ada, input kosong, payload melebihi batas, kegagalan dependensi, percobaan ulang, dan data demo yang tidak boleh bercampur dengan data nyata.

## 15. Risiko dan pertanyaan terbuka

**Risiko:**

- Bila keputusan stack/auth tertunda, implementasi F-01 tidak dapat dimulai; default di OQ-01/OQ-02 harus dikonfirmasi.
- Kebijakan retensi belum ditetapkan (OQ-04); tanpa itu, perilaku penghapusan dan file sementara tidak boleh diklaim memenuhi standar tertentu.
- Ekspor portabilitas bisa tumpang tindih dengan F-14; batasnya ditegaskan: F-01 mengekspor data mentah workspace, F-14 membuat laporan yang diformat.

**Pertanyaan terbuka:**

- OQ-01, OQ-02, OQ-03, OQ-04, OQ-15 menghambat atau memengaruhi implementasi F-01.

Pertanyaan terbuka yang menghambat implementasi wajib diselesaikan atau dijadikan asumsi tertulis di decision log sebelum fitur dimulai. Lihat juga [daftar pertanyaan terbuka](../../00-governance/assumptions-and-open-questions.md).

## 16. Di luar lingkup / ditunda

- SSO/SCIM, role kustom, tautan read-only klien (V2), dan audit log viewer lanjuta.

## 17. Audit dokumen

Audit baseline ini hanya memeriksa dokumen, bukan perilaku aplikasi.

- [x] Metadata dan bagian 1–17 lengkap; tidak ada placeholder.
- [x] 11 FR, 11 AC, dan 6 E2E bernomor urut; setiap FR memiliki AC; setiap AC memiliki rencana bukti otomatis `AT-01-nn` dan/atau E2E; setiap rujukan AC pada E2E valid.
- [x] Aturan data kanonik, provenance, missing vs nol, keamanan, dan keadaan UI tercantum.
- [x] Status dokumen dan implementasi konsisten dengan [STATUS.md](../../STATUS.md); seluruh tautan relatif valid.
- [x] Tidak ada klaim bahwa fitur sudah diimplementasikan atau diuji.

**Hasil:** Lulus audit dokumen baseline — lihat [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md) dan [laporan baseline](../../reports/000-dokumentasi-baseline-report.md). Status ini tidak menyatakan fitur aplikasi lulus audit atau siap dipakai.

Kembali ke [katalog fitur](../README.md) · [artefak fitur](artifact.md) · [status](../../STATUS.md).
