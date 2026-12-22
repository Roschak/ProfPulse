# F-05 — Demo Dataset

| Field | Nilai |
|---|---|
| ID | F-05 |
| Fase | MVP |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Sumber PRD | §9 (MVP: Demo data), §6.1, §7.3 butir 7, §2 |
| Dependensi | F-02, F-06 |
| Dibutuhkan oleh | F-07–F-14, F-17–F-19 |
| Urutan bangun | 5 |
| Terakhir diperbarui | 2026-12-22 |

Dokumen terkait: [katalog fitur](../README.md) · [status](../../STATUS.md) · [PRD data & metrik](../../01-prd/04-data-and-metric-requirements.md) · [protokol provenance & metrik](../../02-protocol/05-data-provenance-and-metric-protocol.md) · [glosarium](../../00-governance/glossary.md) · [decision log](../../00-governance/decision-log.md) · [PRD sumber](../../../ProfPulse_Master_Feature_PRD.md).

## 1. Tujuan dan hasil pengguna

**Tujuan.** Memungkinkan pengguna dan penguji mencoba seluruh alur analitik tanpa akun API atau data nyata. Dataset demo harus cukup realistis untuk menguji tren, outlier, perbandingan lintas platform, dan kasus data hilang, tetapi selalu berlabel `demo` dan tidak pernah tercampur dengan data nyata. Dataset demo juga menjadi alat verifikasi: nilainya deterministik dan diketahui, sehingga hasil kalkulator, ranking, dan laporan dapat dihitung manual.

**Hasil yang diharapkan:**

- Satu aksi membuat workspace demo berisi beberapa profil, snapshot, post, dan metrik dengan label demo yang jelas.
- Semua fitur analitik MVP dapat didemonstrasikan tanpa API; angka hasilnya dapat diverifikasi terhadap nilai yang diketahui.
- Data demo tidak dapat masuk ke total gabungan dengan data non-demo.

## 2. Lingkup

**Termasuk:**

- Dataset demo deterministik untuk minimal 4 profil lintas platform (mis. YouTube, Instagram, TikTok, Bluesky) dengan skenario berbeda.
- Snapshot followers historis (minimal 8 titik mingguan), post dengan metrik lengkap/parsial/missing, dan beberapa outlier.
- Pembuatan workspace demo atau memasang dataset demo pada workspace yang diizinkan, dengan label yang tidak dapat dihapus diam-diam.
- Reset/hapus dataset demo tanpa memengaruhi data non-demo.

**Tidak termasuk:**

- Data nyata dari platform atau pengguna.
- Injeksi data demo ke workspace produksi tanpa penanda dataset.
- Generator data acak tak terbatas; dataset adalah fixture berversi, bukan simulasi live.
- Angka demografi audiens (menjadi contoh di F-17 bila diperlukan).

## 3. Aktor, izin, dan matriks akses

| Aksi | Owner | Admin | Analyst | Viewer | Catatan |
|---|---|---|---|---|---|
| Membuat workspace/dataset demo | Ya | Ya | Ya | Tidak | Viewer tidak dapat memicu pembuatan data. |
| Melihat data demo | Ya | Ya | Ya | Ya | Selalu berlabel demo. |
| Mereset / menghapus data demo | Ya | Ya | Analyst (hanya dataset demo yang ia buat di workspace non-demo) | Tidak | Tidak menyentuh data non-demo. |

Izin di atas adalah syarat produk; penolakan wajib terjadi di server, bukan hanya dengan menyembunyikan kontrol UI.

## 4. Kebutuhan fungsional

Semua kebutuhan di bawah ini berprioritas **Wajib** untuk fase yang dinyatakan, kecuali bila sebuah kebutuhan secara eksplisit menyebut ketergantungan pada fitur lain. ID kebutuhan tidak boleh dipakai ulang untuk hal yang berbeda.

| ID | Kebutuhan | Prioritas | Jenis | AC |
|---|---|---|---|---|
| FR-05-01 | Tersedia minimal dua jalur: (a) membuat workspace demo terpisah berisi dataset demo, dan (b) memasang dataset demo pada workspace yang diizinkan sebagai dataset terisolasi; setiap profil, post, snapshot, dan laporan yang berasal dari demo membawa penanda `demo`. | Wajib | Fungsional | AC-05-01 |
| FR-05-02 | Dataset demo mencakup minimal 4 profil lintas platform dengan karakter berbeda: profil tumbuh stabil, profil dengan outlier viral, profil dengan banyak metrik unsupported/missing, dan profil dengan pertumbuhan melambat; masing-masing memiliki minimal 8 snapshot followers bertanggal dan minimal 6 post. | Wajib | Data | AC-05-02 |
| FR-05-03 | Semua angka demo bersifat deterministik dan berversi; dataset yang sama menghasilkan angka yang sama di setiap instalasi. Versi dataset tercatat dan perubahan data demo menaikkan versi. | Wajib | Data | AC-05-03 |
| FR-05-04 | Dataset demo sengaja memuat kasus batas yang diketahui: minimal satu profil dengan `followers_total` valid, satu post tanpa metrik saves (unsupported untuk platformnya), satu post dengan likes=0 valid, satu post tanpa metrik interaksi, dan satu outlier ekstrem; kasus ini ditandai di dokumentasi dataset. | Wajib | Data | AC-05-04 |
| FR-05-05 | Data demo dipisahkan dari data non-demo pada semua query agregat; memilih profil demo dan profil non-demo dalam satu total/ranking gabungan ditolak atau ditampilkan sebagai dua kelompok terpisah dengan peringatan; tidak ada angka campuran. | Wajib | Data | AC-05-05 |
| FR-05-06 | Menghapus atau mereset dataset demo hanya menghapus data yang bertanda `demo` dan tidak mengubah profil, snapshot, post, atau kampanye non-demo; aksi memerlukan konfirmasi dan dicatat di audit event. | Wajib | Keamanan | AC-05-06 |
| FR-05-07 | Dataset demo tidak dapat diubah menjadi data nyata dengan mengganti label; tidak ada aksi UI yang menghapus penanda `demo`. Mengubah label hanya mungkin lewat migrasi/penghapusan dataset demo dan pembuatan data baru. | Wajib | Keamanan | AC-05-07 |
| FR-05-08 | Antarmuka demo menampilkan penjelasan singkat bahwa data adalah sintetis, daftar profil yang tersedia, dan panduan singkat skenario uji; status demo tetap terlihat saat data diekspor. | Wajib | UX | AC-05-08 |
| FR-05-09 | Pembuatan dataset demo bersifat idempoten per workspace/versi: memilih `Coba Demo` dua kali tidak menggandakan profil demo; bila dataset versi lama ada, pengguna diberi pilihan reset atau tetap. | Wajib | Kegagalan | AC-05-09 |
| FR-05-10 | Pembuatan data demo hanya dapat dipicu Analyst ke atas; Viewer hanya dapat melihat; seluruh data demo terisolasi dalam workspace yang sama seperti data lain dan tidak dapat diakses lintas workspace. | Wajib | Keamanan | AC-05-10 |

## 5. Alur pengguna

### 5.1 Alur utama

1. Pengguna memilih `Coba Demo` dari onboarding/registry/keadaan kosong.
2. Sistem membuat dataset demo berversi secara atomik: 4 profil, snapshot, post, metrik, dan penanda demo.
3. Pengguna diarahkan ke ringkasan demo dengan tautan ke overview, kalkulator, post, dashboard, dan perbandingan.
4. Pengguna bereksperimen; semua halaman menampilkan banner data demo.

### 5.2 Alur alternatif dan gagal

- Dataset demo sudah ada → tawarkan memakai yang ada atau reset.
- Pembuatan gagal di tengah → transaksi dibatalkan; tidak ada profil demo setengah jadi.
- Pengguna mereset demo di workspace campuran → hanya data `demo` yang terhapus; data non-demo tetap.
- Pengguna mencoba mencampur demo dan nyata → sistem memisahkan/menolak dan menjelaskan alasannya.

## 6. Data dan kontrak

- Fixture berversi, mis. `demo_dataset_version = 1`, berisi definisi profil, snapshot, post, dan metrik dengan ID deterministik (mis. `demo:profile:youtube-growth`).
- Semua rekaman demo memiliki `source_type=demo`, `source_provider=profpulse_demo`, `access_scope=imported` (atau `public` hanya bila disetujui), `dataset=demo`, `quality_status=estimated`? — **Keputusan:** data demo adalah data sintetis, sehingga `quality_status=estimated` dan `is_estimated=true`; tidak pernah `verified_source`.
- Dokumentasi fixture (di artefak F-05 saat implementasi) mencantumkan nilai yang diharapkan untuk kalkulasi acuan.

Kontrak data mengikuti aturan kanonik di [PRD data & metrik §4–§6](../../01-prd/04-data-and-metric-requirements.md): nilai hilang atau tidak didukung disimpan sebagai `NULL` dengan status/alasan, nol terukur disimpan sebagai `0`, setiap rekaman membawa provenance, dan data demo tidak dicampur dengan data nyata. Implementasi wajib menetapkan skema, tipe, indeks, dan constraint yang mewujudkan aturan ini sebelum endpoint atau UI dianggap selesai.

## 7. Aturan bisnis dan formula

- Demo adalah data sintetis: `source_type=demo`, `is_estimated=true`, `quality_status=estimated`; tidak boleh diklaim sebagai observasi nyata.
- Semua agregat yang memuat demo harus membawa penanda demo dan tidak boleh digabung dengan non-demo.
- Tanggal fixture relatif terhadap tanggal acuan yang tetap (mis. minggu yang berakhir pada tanggal tertentu) agar tren dapat diverifikasi; bukan `now()` yang berubah setiap hari tanpa versi.
- Dataset demo tidak memakai nama merek/akun nyata atau data pribadi.
- Reset demo tidak menghapus audit event; ia mencatat event baru.

Setiap formula yang menghasilkan angka wajib menyimpan `formula_key`, versi, input, cakupan metrik, dan status hasil (`value`, `partial`, `not_available`). Pembulatan hanya dilakukan pada lapisan tampilan/ekspor; perhitungan memakai nilai penuh. Tidak ada `Infinity`, `NaN`, atau nilai pengganti untuk data yang hilang.

## 8. Keadaan UI, error, dan aksesibilitas

| Keadaan / aspek | Perilaku wajib |
|---|---|
| Loading | Pembuatan demo menampilkan progres dan tidak menampilkan data setengah jadi. |
| Kosong | Bila dataset demo belum ada, tampilkan penjelasan isi demo dan tombol `Coba Demo`. |
| Banner demo | Banner persisten di atas halaman analitik yang memuat data demo; ikut tercetak di ekspor. |
| Campuran | Saat workspace berisi demo dan nyata, pemilih data memisahkan kelompok `Data Demo` dan `Data Saya`. |
| Aksesibilitas | Banner dan label tidak hanya bergantung pada warna; teks “Data Demo” terbaca screen reader. |

Keadaan tanpa izin memakai pesan penolakan yang tidak membocorkan data. Semua status penting disampaikan dengan teks atau ikon, bukan warna saja.

## 9. Keamanan, privasi, dan kepatuhan

- Endpoint pembuatan/reset demo memerlukan role Analyst ke atas dan workspace aktif.
- ID deterministik demo tidak boleh dipakai untuk menebak atau mengakses workspace lain; kunci selalu `(workspace_id, id)`.
- Tidak ada data pribadi atau merek nyata di fixture.

Kontrol wajib mengikuti [protokol keamanan, privasi, dan kepatuhan](../../02-protocol/06-security-privacy-compliance-protocol.md), termasuk pemeriksaan otorisasi di server, isolasi workspace/dataset, dan larangan mencatat token atau data sensitif di log.

## 10. Observabilitas dan audit

- Audit event: `demo.dataset_created`, `demo.dataset_reset`, `demo.dataset_reused`, dengan versi dataset.
- Log pembuatan demo mencatat versi, jumlah entitas, durasi, dan hasil.

Log dan audit event tidak boleh memuat token, payload mentah yang sensitif, atau data pribadi yang tidak diperlukan. ID korelasi (workspace, profil, pekerjaan, atau perhitungan) dipakai agar kejadian dapat ditelusuri.

## 11. Dependensi dan asumsi

- **Dependensi:** F-02, F-06.
- **Dibutuhkan oleh:** F-07–F-14, F-17–F-19.
- **Urutan bangun:** 5 dari 21. Fitur ini tidak boleh dimulai sebelum dependensi yang relevan berstatus `Selesai` dan pengguna memberi persetujuan eksplisit.
- **Asumsi dan keputusan terkait:**
  - Jumlah minimum 4 profil dan 8 snapshot/6 post per profil adalah baseline yang dapat ditambah tanpa mengubah acceptance selama kasus batas wajib ada.
  - Platform demo dipilih yang tidak memerlukan izin merek: YouTube, Instagram, TikTok, Bluesky sebagai nama platform; handle fiktif jelas (mis. `demo.pp.growth`).
  - Kolom `access_scope` untuk demo tidak boleh dibaca sebagai izin nyata; UI wajib menampilkan sumber `demo`.

## 12. Acceptance criteria

| ID | Given / When / Then | FR | Jenis | Rencana bukti |
|---|---|---|---|---|
| AC-05-01 | **Given** pengguna baru memilih `Coba Demo`, **when** proses selesai, **then** workspace/dataset demo terbentuk, semua entitas berlabel `demo`, dan banner “Data Demo” tampil di setiap halaman analitik. | FR-05-01 | Fungsional | E2E-05-01, AT-05-01 |
| AC-05-02 | **Given** dataset demo terpasang, **when** daftar profil dibuka, **then** terdapat minimal 4 profil dengan platform berbeda, total snapshot dan post memenuhi jumlah minimum, dan setiap post memiliki status metrik yang dapat diperiksa. | FR-05-02 | Data | E2E-05-01, AT-05-02 |
| AC-05-03 | **Given** dua instalasi bersih memakai versi dataset demo yang sama, **when** kalkulasi ER profil demo pertama dijalankan dengan filter default, **then** kedua instalasi menghasilkan angka identik yang tercatat di fixture acuan. | FR-05-03 | Data | AT-05-03 |
| AC-05-04 | **Given** dataset demo, **when** penguji memeriksa daftar kasus batas di dokumentasi dataset, **then** setiap kasus dapat ditemukan di data dan menghasilkan perilaku N/A/parsial/outlier yang diharapkan pada F-07–F-11. | FR-05-04 | Data | E2E-05-02, AT-05-04 |
| AC-05-05 | **Given** workspace berisi satu profil impor dan satu profil demo, **when** pengguna mencoba membuat perbandingan gabungan, **then** sistem menolak atau memisahkan kelompok dan tidak menampilkan satu angka total gabungan. | FR-05-05 | Data | E2E-05-03, AT-05-05 |
| AC-05-06 | **Given** workspace memiliki data demo dan satu profil impor, **when** pengguna mereset data demo, **then** semua entitas demo hilang, profil impor beserta metriknya tetap utuh, dan audit event mencatat reset. | FR-05-06 | Keamanan | E2E-05-04, AT-05-06 |
| AC-05-07 | **Given** profil demo, **when** pengguna membuka menu yang tersedia, **then** tidak ada opsi untuk mengubah `source_type`/dataset menjadi `official_api` atau `user_import`; API menolak perubahan tersebut. | FR-05-07 | Keamanan | E2E-05-05, AT-05-07 |
| AC-05-08 | **Given** pengguna membuka laporan/ekspor dari data demo, **when** file diperiksa, **then** setiap bagian yang memuat data demo memiliki label `demo`, dan laporan tidak menyiratkan data nyata. | FR-05-08 | UX | E2E-05-01, AT-05-08 |
| AC-05-09 | **Given** workspace sudah memiliki dataset demo v1, **when** pengguna memicu `Coba Demo` lagi, **then** tidak ada duplikat; sistem menawarkan untuk memakai dataset yang ada atau mereset ke versi saat ini. | FR-05-09 | Kegagalan | E2E-05-06, AT-05-09 |
| AC-05-10 | **Given** sesi Viewer, **when** memanggil endpoint pembuatan/reset demo, **then** ditolak 403; **given** pengguna workspace lain, **when** mengakses ID demo, **then** tidak ditemukan. | FR-05-10 | Keamanan | E2E-05-06, AT-05-10 |

Setiap `AC-05-nn` wajib memiliki uji otomatis `AT-05-nn` yang lulus saat implementasi dan, bila dirujuk, skenario E2E terkait. Kolom “Rencana bukti” adalah rencana verifikasi, bukan bukti yang sudah dijalankan.

## 13. Rencana uji end-to-end

| ID | Skenario | Data | Langkah | Hasil yang diharapkan | AC |
|---|---|---|---|---|---|
| E2E-05-01 | Coba demo dari keadaan kosong | Workspace baru | Klik Coba Demo → tunggu selesai → buka daftar profil → buka overview. | Minimal 4 profil demo dan data terkait ada; banner Data Demo tampil; tidak ada data nyata. | AC-05-01, AC-05-02, AC-05-08 |
| E2E-05-02 | Kasus batas demo | Fixture demo v1 | Buka kalkulator pada post yang ditandai tanpa saves, likes=0, dan tanpa interaksi. | Post pertama parsial dengan alasan unsupported; likes=0 menghasilkan ER 0% valid; post tanpa interaksi N/A dengan alasan. | AC-05-04 |
| E2E-05-03 | Campuran demo dan nyata | Satu profil impor + demo | Coba buat perbandingan gabungan. | Ditolak atau dipisah berlabel; tidak ada total gabungan. | AC-05-05 |
| E2E-05-04 | Reset demo | Workspace campuran | Reset data demo → periksa profil impor dan metriknya. | Data demo hilang; data impor utuh; audit event reset ada. | AC-05-06 |
| E2E-05-05 | Label demo tidak dapat diubah | Profil demo | Cari aksi UI/endpoint untuk mengubah dataset menjadi nyata. | Tidak ada aksi; endpoint menolak; data tetap demo. | AC-05-07 |
| E2E-05-06 | Idempotensi dan RBAC | Dataset demo sudah ada; sesi Viewer | Picu Coba Demo dua kali; Viewer memanggil endpoint reset. | Tidak ada duplikasi; reset oleh Viewer ditolak 403. | AC-05-09, AC-05-10 |

Selain skenario di atas, setiap `AC-05-nn` wajib memiliki uji otomatis `AT-05-nn` yang mencakup jalur normal dan minimal satu jalur negatif yang relevan. Level uji (unit/integrasi/kontrak/E2E) ditetapkan saat implementasi dan dicatat di artefak bersama hasil eksekusinya. Skenario belum dijalankan pada baseline dokumentasi.

## 14. Kasus batas dan negatif wajib

- Tanggal fixture demo harus tetap dan tidak bergeser mengikuti jam sistem, agar angka acuan stabil; tampilan umur data demo diberi label simulasi.
- Bila pengguna menghapus workspace demo, semua data demo ikut terhapus.
- Jika versi dataset demo dinaikkan, workspace dengan versi lama harus tetap dapat dibaca; reset menawarkan upgrade dengan konfirmasi.
- Pembuatan demo bersamaan dari dua tab tidak boleh menggandakan data.

Kasus tambahan yang wajib diuji untuk semua fitur: akses lintas workspace, peran tanpa izin, ID yang tidak ada, input kosong, payload melebihi batas, kegagalan dependensi, percobaan ulang, dan data demo yang tidak boleh bercampur dengan data nyata.

## 15. Risiko dan pertanyaan terbuka

**Risiko:**

- Pengguna dapat salah mengira data demo sebagai data nyata bila label kurang menonjol; label wajib ada di setiap permukaan termasuk ekspor.
- Angka demo yang terlalu sempurna dapat memberi harapan keliru; fixture harus memuat missing, parsial, dan outlier.
- Ukuran fixture menambah waktu pembuatan workspace; pembuatan harus atomik dan cukup cepat.

**Pertanyaan terbuka:**

- Keputusan akhir apakah jalur default adalah workspace demo terpisah atau dataset demo dalam workspace; baseline mendukung keduanya dan default UX memakai workspace/dataset terpisah.

Pertanyaan terbuka yang menghambat implementasi wajib diselesaikan atau dijadikan asumsi tertulis di decision log sebelum fitur dimulai. Lihat juga [daftar pertanyaan terbuka](../../00-governance/assumptions-and-open-questions.md).

## 16. Di luar lingkup / ditunda

- Generator skenario kustom, data audiens demo lanjutan, dan benchmark demo lintas nich.

## 17. Audit dokumen

Audit baseline ini hanya memeriksa dokumen, bukan perilaku aplikasi.

- [x] Metadata dan bagian 1–17 lengkap; tidak ada placeholder.
- [x] 10 FR, 10 AC, dan 6 E2E bernomor urut; setiap FR memiliki AC; setiap AC memiliki rencana bukti otomatis `AT-05-nn` dan/atau E2E; setiap rujukan AC pada E2E valid.
- [x] Aturan data kanonik, provenance, missing vs nol, keamanan, dan keadaan UI tercantum.
- [x] Status dokumen dan implementasi konsisten dengan [STATUS.md](../../STATUS.md); seluruh tautan relatif valid.
- [x] Tidak ada klaim bahwa fitur sudah diimplementasikan atau diuji.

**Hasil:** Lulus audit dokumen baseline — lihat [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md) dan [laporan baseline](../../reports/000-dokumentasi-baseline-report.md). Status ini tidak menyatakan fitur aplikasi lulus audit atau siap dipakai.

Kembali ke [katalog fitur](../README.md) · [artefak fitur](artifact.md) · [status](../../STATUS.md).
