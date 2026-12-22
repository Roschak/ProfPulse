# F-02 — Profile Registry

| Field | Nilai |
|---|---|
| ID | F-02 |
| Fase | MVP |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Sumber PRD | §5.1, §6.1, §6.2 langkah 1–3 dan 10, §10 (A01) |
| Dependensi | F-01 |
| Dibutuhkan oleh | F-03, F-04, F-05, F-06, F-07, F-12, F-13, F-20 |
| Urutan bangun | 2 |
| Terakhir diperbarui | 2026-12-22 |

Dokumen terkait: [katalog fitur](../README.md) · [status](../../STATUS.md) · [PRD data & metrik](../../01-prd/04-data-and-metric-requirements.md) · [protokol provenance & metrik](../../02-protocol/05-data-provenance-and-metric-protocol.md) · [glosarium](../../00-governance/glossary.md) · [decision log](../../00-governance/decision-log.md) · [PRD sumber](../../../ProfPulse_Master_Feature_PRD.md).

## 1. Tujuan dan hasil pengguna

**Tujuan.** Menjadi daftar induk profil yang dianalisis: satu identitas per platform per workspace, lengkap dengan metadata riset (niche, negara, tier, tag kampanye), catatan, status, dan penanda sumber. Registry harus dapat dipakai tanpa koneksi API. Registry tidak menyimpan angka follower sebagai kolom bebas. Semua nilai metrik wajib melewati penyimpanan metrik kanonik (F-06) agar provenance dan aturan missing/zero tidak bocor.

**Hasil yang diharapkan:**

- Pengguna dapat menambah profil manual dalam kurang dari satu menit dan menemukannya kembali lewat pencarian/filter.
- Duplikat identitas dicegah; status aktif/arsip/dalam tinjauan jelas dan dapat difilter.
- Viewer dapat melihat registry; Analyst/Admin/Owner dapat mengubahnya; data terisolasi per workspace.

## 2. Lingkup

**Termasuk:**

- Tambah, ubah, arsipkan, dan hapus profil manual.
- Field identitas dan metadata: platform, handle, display name, URL, tipe profil, niche/kategori, negara/region, tier kreator, tag kampanye, catatan, pemilik/sumber data.
- Pencarian, filter, urutan, dan paginasi daftar profil.
- Deteksi duplikat identitas dan peringatan kemiripan handle.
- Halaman detail profil dengan metadata, status data, dan tautan ke fitur analitik terkait.

**Tidak termasuk:**

- Pengambilan data otomatis/OAuth (F-03, F-21).
- Impor massal dari file (F-04) dan dataset demo (F-05).
- Penggabungan (merge) dua profil menjadi satu; bila dibutuhkan, menjadi fitur terpisah dengan change request.
- Penilaian kualitas atau skor profil (F-18).

## 3. Aktor, izin, dan matriks akses

| Aksi | Owner | Admin | Analyst | Viewer | Catatan |
|---|---|---|---|---|---|
| Melihat daftar dan detail profil | Ya | Ya | Ya | Ya | Hanya dalam workspace aktif. |
| Menambah / mengubah profil | Ya | Ya | Ya | Tidak | Viewer read-only. |
| Mengarsipkan / menghapus profil | Ya | Ya | Ya | Tidak | Penghapusan permanen memerlukan konfirmasi eksplisit. |
| Mengelola koneksi platform | Ya | Ya | Tidak | Tidak | Diatur di F-03. |

Izin di atas adalah syarat produk; penolakan wajib terjadi di server, bukan hanya dengan menyembunyikan kontrol UI.

## 4. Kebutuhan fungsional

Semua kebutuhan di bawah ini berprioritas **Wajib** untuk fase yang dinyatakan, kecuali bila sebuah kebutuhan secara eksplisit menyebut ketergantungan pada fitur lain. ID kebutuhan tidak boleh dipakai ulang untuk hal yang berbeda.

| ID | Kebutuhan | Prioritas | Jenis | AC |
|---|---|---|---|---|
| FR-02-01 | Analyst ke atas dapat menambah profil manual dengan platform (enum yang dikenal), handle, dan/atau URL profil; display name dan field metadata lain opsional. Minimal salah satu dari handle atau URL wajib diisi. | Wajib | Fungsional | AC-02-01 |
| FR-02-02 | Sistem menolak duplikat identitas berdasarkan `(workspace_id, platform, platform_profile_id)` bila ID platform diketahui, atau `(workspace_id, platform, normalized_handle)` bila ID belum ada; kemiripan handle dinormalisasi (huruf kecil, tanpa `@`, tanpa garis miring akhir) memunculkan peringatan sebelum simpan. | Wajib | Aturan bisnis | AC-02-02 |
| FR-02-03 | Pengguna dapat mengubah metadata: display name, tipe profil (`creator`, `business`, `page`, `channel`, `other`), kategori/niche, negara/region, tier kreator, tag kampanye, catatan, dan sumber/pemilik data. Nilai enum divalidasi; tag dinormalisasi dan dibatasi panjangnya. | Wajib | Fungsional | AC-02-03 |
| FR-02-04 | Daftar profil mendukung pencarian berdasarkan handle/display name, filter platform, status, niche, negara, tag, dan tipe profil, serta urutan yang stabil dan paginasi; filter dapat dikombinasikan dan ditampilkan sebagai chip yang dapat dihapus. | Wajib | Fungsional | AC-02-04 |
| FR-02-05 | Profil memiliki status `active`, `under_review`, atau `archived`. Profil arsip tidak tampil pada filter default tetapi tetap dapat dicari dengan filter status; mengarsipkan tidak menghapus metrik historis. | Wajib | Aturan bisnis | AC-02-05 |
| FR-02-06 | Menghapus profil permanen hanya dapat dilakukan Analyst ke atas setelah konfirmasi yang menyebut jumlah data terkait; penghapusan menghapus/menganonimkan data terkait sesuai kebijakan retensi dan mencatat audit event. Membatalkan dialog tidak mengubah data. | Wajib | Fungsional | AC-02-06 |
| FR-02-07 | Halaman detail profil menampilkan identitas, metadata, status, sumber data, serta area status data (metrik terbaru dan kesegaran) yang dibaca dari F-06/F-07; bila belum ada data, tampilkan `Belum ada data` dan tautan ke impor/demo, bukan angka nol. | Wajib | Data | AC-02-07 |
| FR-02-08 | Viewer dapat membaca daftar dan detail tetapi tidak dapat membuat, mengubah, mengarsipkan, atau menghapus; Analyst ke atas hanya dapat mengakses profil dalam workspace aktif. Semua penolakan terjadi di server. | Wajib | Keamanan | AC-02-08 |
| FR-02-09 | Halaman daftar menyediakan titik masuk `Tambah Profil`, `Impor`, dan `Coba Demo`; aksi impor/demo mengarah ke fitur F-04/F-05 bila tersedia, dan tidak membuat data tiruan bila fitur tersebut belum ada. | Wajib | UX | AC-02-09 |
| FR-02-10 | Formulir tambah/ubah profil mengumumkan error validasi di dekat field, mempertahankan input yang sudah benar, dan dapat diselesaikan hanya dengan keyboard; tabel daftar memiliki header dan kontrol yang berlabel. | Wajib | Aksesibilitas | AC-02-10 |

## 5. Alur pengguna

### 5.1 Alur utama

1. Analyst membuka Registry → klik Tambah Profil → pilih platform → isi handle/URL → lengkapi metadata opsional → simpan.
2. Sistem memvalidasi format, normalisasi handle, duplikat, dan workspace; profil tersimpan aktif.
3. Pengguna mencari/memfilter daftar dan membuka detail untuk melihat metadata serta status data.
4. Pengguna mengubah metadata, mengarsipkan, atau menghapus sesuai kebutuhan.

### 5.2 Alur alternatif dan gagal

- Handle tidak valid atau duplikat → formulir menampilkan error dan nilai yang sudah diisi dipertahankan.
- Platform belum didukung API → profil tetap dapat disimpan; sumber data ditandai manual/impor dan tidak ada klaim integrasi.
- Pengguna tanpa izin membuka formulir → diarahkan ke tampilan baca dengan penjelasan, dan endpoint tetap menolak.
- Hapus permanen dibatalkan → tidak ada perubahan.

## 6. Data dan kontrak

- `SocialProfile`: `id`, `workspace_id`, `platform`, `platform_profile_id` (nullable untuk entri manual), `handle`, `handle_normalized`, `display_name`, `profile_url`, `profile_type`, `niche`, `country_region`, `creator_tier`, `tags[]`, `notes`, `data_owner_source`, `status`, `created_by`, `created_at`, `updated_at`, `archived_at`, `deleted_at`.
- Indeks unik: `(workspace_id, platform, platform_profile_id)` bila `platform_profile_id` ada; `(workspace_id, platform, handle_normalized)` untuk mencegah duplikat handle dalam workspace.
- Tag disimpan terpisah atau sebagai array tervalidasi; perbandingan tag case-insensitive.

Kontrak data mengikuti aturan kanonik di [PRD data & metrik §4–§6](../../01-prd/04-data-and-metric-requirements.md): nilai hilang atau tidak didukung disimpan sebagai `NULL` dengan status/alasan, nol terukur disimpan sebagai `0`, setiap rekaman membawa provenance, dan data demo tidak dicampur dengan data nyata. Implementasi wajib menetapkan skema, tipe, indeks, dan constraint yang mewujudkan aturan ini sebelum endpoint atau UI dianggap selesai.

## 7. Aturan bisnis dan formula

- Platform awal yang dikenali: `youtube`, `instagram`, `facebook`, `tiktok`, `linkedin`, `threads`, `pinterest`, `bluesky`, `x`, `other`; daftar mengikuti capability catalog dan dapat diperluas lewat perubahan kode.
- Normalisasi handle: trim, hapus awalan `@`, lowercase, hapus trailing slash; URL disimpan apa adanya setelah validasi skema http/https dan host dikenal bila platform dikenal.
- Negara/region memakai kode ISO 3166-1 alpha-2 atau nilai `unknown`; nilai tidak dikenal ditolak.
- Metadata boleh kosong; sistem tidak mengisi otomatis niche/negara dari asumsi.
- Menghapus profil tidak otomatis menghapus audit event; audit event mempertahankan ID target tanpa data pribadi berlebih.

Setiap formula yang menghasilkan angka wajib menyimpan `formula_key`, versi, input, cakupan metrik, dan status hasil (`value`, `partial`, `not_available`). Pembulatan hanya dilakukan pada lapisan tampilan/ekspor; perhitungan memakai nilai penuh. Tidak ada `Infinity`, `NaN`, atau nilai pengganti untuk data yang hilang.

## 8. Keadaan UI, error, dan aksesibilitas

| Keadaan / aspek | Perilaku wajib |
|---|---|
| Loading | Skeleton baris tabel; filter tetap dapat difokuskan. |
| Kosong | Pesan `Belum ada profil` dengan tiga jalur: Tambah Profil, Impor, Coba Demo. |
| Sebagian | Profil tanpa metrik menampilkan `Belum ada data`, bukan kartu angka nol. |
| Error | Kegagalan memuat daftar menampilkan pesan dan tombol coba lagi; data yang sudah ada tidak dihapus. |
| Tanpa izin | Aksi tulis tidak tampil bagi Viewer; percobaan langsung ditolak 403. |
| Aksesibilitas | Tabel responsif dengan header berlabel; dialog hapus memerangkap fokus dan dapat ditutup Escape. |

Keadaan tanpa izin memakai pesan penolakan yang tidak membocorkan data. Semua status penting disampaikan dengan teks atau ikon, bukan warna saja.

## 9. Keamanan, privasi, dan kepatuhan

- Semua query memfilter `workspace_id` dari sesi, bukan dari parameter klien.
- Catatan pengguna di-escape saat ditampilkan; URL profil tidak dirender sebagai HTML mentah.
- Endpoint daftar dibatasi rate/paginasi untuk mencegah enumerasi massal.
- Penghapusan memakai transaksi agar tidak meninggalkan post/snapshot yatim.

Kontrol wajib mengikuti [protokol keamanan, privasi, dan kepatuhan](../../02-protocol/06-security-privacy-compliance-protocol.md), termasuk pemeriksaan otorisasi di server, isolasi workspace/dataset, dan larangan mencatat token atau data sensitif di log.

## 10. Observabilitas dan audit

- Audit event: `profile.created`, `profile.updated`, `profile.archived`, `profile.restored`, `profile.deleted`, `profile.duplicate_rejected` (metadata tanpa isi catatan).
- Log error validasi tidak memuat seluruh payload pengguna.

Log dan audit event tidak boleh memuat token, payload mentah yang sensitif, atau data pribadi yang tidak diperlukan. ID korelasi (workspace, profil, pekerjaan, atau perhitungan) dipakai agar kejadian dapat ditelusuri.

## 11. Dependensi dan asumsi

- **Dependensi:** F-01.
- **Dibutuhkan oleh:** F-03, F-04, F-05, F-06, F-07, F-12, F-13, F-20.
- **Urutan bangun:** 2 dari 21. Fitur ini tidak boleh dimulai sebelum dependensi yang relevan berstatus `Selesai` dan pengguna memberi persetujuan eksplisit.
- **Asumsi dan keputusan terkait:**
  - Field followers ditampilkan dari canonical store F-06 setelah tersedia; F-02 tidak membuat kolom angka terpisah.
  - Belum ada kebutuhan merge profil; duplikat harus diselesaikan dengan menghapus salah satu atau mengubah ID platform secara manual.

## 12. Acceptance criteria

| ID | Given / When / Then | FR | Jenis | Rencana bukti |
|---|---|---|---|---|
| AC-02-01 | **Given** Analyst di workspace, **when** mengisi platform dan handle valid lalu menyimpan, **then** profil dibuat dengan `status=active`, sumber `user_import` (entri manual), dan tampil di daftar. | FR-02-01 | Fungsional | E2E-02-01, AT-02-01 |
| AC-02-02 | **Given** profil Instagram `@Studio.A` sudah ada, **when** pengguna menambah `studio.a` di platform dan workspace yang sama, **then** penyimpanan duplikat ditolak dan pengguna diarahkan ke profil yang ada. | FR-02-02 | Aturan bisnis | E2E-02-02, AT-02-02 |
| AC-02-03 | **Given** profil aktif, **when** Analyst mengubah niche, negara, dua tag, dan catatan lalu menyimpan, **then** nilai baru tersimpan, terlihat di detail, dan perubahan metadata tercatat di audit event. | FR-02-03 | Fungsional | E2E-02-01, AT-02-03 |
| AC-02-04 | **Given** 30 profil dengan platform dan status berbeda, **when** pengguna memfilter platform Instagram dan tag `skincare` lalu mencari nama, **then** hanya profil yang cocok tampil, jumlah hasil sesuai, dan filter tetap aktif saat berpindah halaman. | FR-02-04 | Fungsional | E2E-02-03, AT-02-04 |
| AC-02-05 | **Given** profil aktif dengan snapshot, **when** diarsipkan, **then** profil hilang dari daftar default, tetap dapat ditemukan dengan filter `archived`, dan snapshot tetap dapat dibaca. | FR-02-05 | Aturan bisnis | E2E-02-03, AT-02-05 |
| AC-02-06 | **Given** profil memiliki post dan snapshot, **when** pengguna mengonfirmasi hapus permanen, **then** profil dan data terkait tidak lagi dapat diakses, koneksi terkait ditandai perlu dicabut/dicabut, dan audit event tercatat; bila dibatalkan, semua data tetap utuh. | FR-02-06 | Fungsional | E2E-02-04, AT-02-06 |
| AC-02-07 | **Given** profil baru tanpa snapshot, **when** detail dibuka, **then** area metrik menampilkan `Belum ada data` dengan sumber yang jelas dan tidak menampilkan followers `0`. | FR-02-07 | Data | E2E-02-01, AT-02-07 |
| AC-02-08 | **Given** sesi Viewer, **when** ia mencoba membuat atau menghapus profil lewat UI maupun endpoint langsung, **then** permintaan ditolak 403 dan registry tidak berubah; **given** profil workspace lain, **when** diakses dengan ID, **then** hasilnya tidak ditemukan. | FR-02-08 | Keamanan | E2E-02-05, AT-02-08 |
| AC-02-09 | **Given** pengguna di halaman registry kosong, **when** ia memilih `Coba Demo` setelah F-05 tersedia, **then** dataset demo dibuat berlabel `demo`; bila F-05 belum tersedia, tombol tidak tampil atau menjelaskan bahwa fitur belum tersedia tanpa membuat data palsu. | FR-02-09 | UX | AT-02-09 |
| AC-02-10 | **Given** pengguna keyboard pada formulir tambah profil, **when** mengirim handle kosong dan URL kosong, **then** fokus berpindah ke pesan error pertama, pesan terbaca, dan input lain tidak hilang. | FR-02-10 | Aksesibilitas | AT-02-10 |

Setiap `AC-02-nn` wajib memiliki uji otomatis `AT-02-nn` yang lulus saat implementasi dan, bila dirujuk, skenario E2E terkait. Kolom “Rencana bukti” adalah rencana verifikasi, bukan bukti yang sudah dijalankan.

## 13. Rencana uji end-to-end

| ID | Skenario | Data | Langkah | Hasil yang diharapkan | AC |
|---|---|---|---|---|---|
| E2E-02-01 | Tambah profil manual | Workspace kosong | Registry → Tambah Profil → platform Instagram, handle `@contoh.kreator`, metadata niche dan tag → simpan → buka detail. | Profil tersimpan aktif; metadata tampil; area metrik menunjukkan `Belum ada data`; tidak ada angka nol palsu. | AC-02-01, AC-02-03, AC-02-07 |
| E2E-02-02 | Duplikat dan normalisasi | Profil Instagram `@Studio.A` | Tambah `studio.a` di platform dan workspace yang sama. | Ditolak sebagai duplikat dengan tautan ke profil yang ada. | AC-02-02 |
| E2E-02-03 | Filter, cari, arsip | 30 profil beragam | Filter Instagram + tag, cari nama, arsipkan satu profil, aktifkan filter archived. | Hasil terfilter benar; profil arsip pindah dari default ke hasil filter archived; metrik historis (bila ada) tetap ada. | AC-02-04, AC-02-05 |
| E2E-02-04 | Hapus permanen dan batal | Profil dengan snapshot/post | Buka dialog hapus → batal → ulangi → konfirmasi. | Pembatalan tidak mengubah data; konfirmasi menghapus data terkait dan mencatat audit event. | AC-02-06 |
| E2E-02-05 | RBAC dan isolasi | Viewer dan dua workspace | Viewer memanggil endpoint tambah/hapus; pengguna workspace A mengakses profil workspace B. | Keduanya ditolak tanpa perubahan data. | AC-02-08 |

Selain skenario di atas, setiap `AC-02-nn` wajib memiliki uji otomatis `AT-02-nn` yang mencakup jalur normal dan minimal satu jalur negatif yang relevan. Level uji (unit/integrasi/kontrak/E2E) ditetapkan saat implementasi dan dicatat di artefak bersama hasil eksekusinya. Skenario belum dijalankan pada baseline dokumentasi.

## 14. Kasus batas dan negatif wajib

- Handle dengan karakter Unicode atau spasi di sekitar `@` harus dinormalisasi/ditolak secara konsisten.
- Dua permintaan tambah profil identik bersamaan: constraint unik harus menjamin hanya satu yang tersimpan.
- URL profil dengan query string/tracking disimpan dengan aman atau dinormalisasi tanpa merusak identitas.
- Tag yang hanya berbeda kapitalisasi tidak boleh menjadi duplikat.
- Profil yang diarsipkan lalu dihapus permanen harus tetap dapat dihapus walaupun tidak tampil di daftar default.

Kasus tambahan yang wajib diuji untuk semua fitur: akses lintas workspace, peran tanpa izin, ID yang tidak ada, input kosong, payload melebihi batas, kegagalan dependensi, percobaan ulang, dan data demo yang tidak boleh bercampur dengan data nyata.

## 15. Risiko dan pertanyaan terbuka

**Risiko:**

- Aturan identitas untuk platform yang tidak memiliki ID publik stabil (mis. Bluesky/Threads) perlu ditinjau saat adapter dibuat.
- Tanpa merge, pengguna dengan data ganda harus menghapus salah satu; ini nyeri UX yang disadari dan dapat menjadi change request.
- Kualitas metadata bergantung pada input pengguna; registry tidak memverifikasi klaim niche/negara.

**Pertanyaan terbuka:**

- Daftar platform final mengikuti F-21; nilai negara/region dan tier perlu diusulkan sebagai enum saat implementasi.

Pertanyaan terbuka yang menghambat implementasi wajib diselesaikan atau dijadikan asumsi tertulis di decision log sebelum fitur dimulai. Lihat juga [daftar pertanyaan terbuka](../../00-governance/assumptions-and-open-questions.md).

## 16. Di luar lingkup / ditunda

- Merge profil, tag global yang dapat dikelola, dan kolom kusto.

## 17. Audit dokumen

Audit baseline ini hanya memeriksa dokumen, bukan perilaku aplikasi.

- [x] Metadata dan bagian 1–17 lengkap; tidak ada placeholder.
- [x] 10 FR, 10 AC, dan 5 E2E bernomor urut; setiap FR memiliki AC; setiap AC memiliki rencana bukti otomatis `AT-02-nn` dan/atau E2E; setiap rujukan AC pada E2E valid.
- [x] Aturan data kanonik, provenance, missing vs nol, keamanan, dan keadaan UI tercantum.
- [x] Status dokumen dan implementasi konsisten dengan [STATUS.md](../../STATUS.md); seluruh tautan relatif valid.
- [x] Tidak ada klaim bahwa fitur sudah diimplementasikan atau diuji.

**Hasil:** Lulus audit dokumen baseline — lihat [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md) dan [laporan baseline](../../reports/000-dokumentasi-baseline-report.md). Status ini tidak menyatakan fitur aplikasi lulus audit atau siap dipakai.

Kembali ke [katalog fitur](../README.md) · [artefak fitur](artifact.md) · [status](../../STATUS.md).
