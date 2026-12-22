# F-04 — Import CSV/XLSX

| Field | Nilai |
|---|---|
| ID | F-04 |
| Fase | MVP |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Sumber PRD | §6.7, §5.1 butir impor, §10 (A02) |
| Dependensi | F-02, F-06 |
| Dibutuhkan oleh | F-07–F-14, F-17, F-20 |
| Urutan bangun | 4 |
| Terakhir diperbarui | 2026-12-22 |

Dokumen terkait: [katalog fitur](../README.md) · [status](../../STATUS.md) · [PRD data & metrik](../../01-prd/04-data-and-metric-requirements.md) · [protokol provenance & metrik](../../02-protocol/05-data-provenance-and-metric-protocol.md) · [glosarium](../../00-governance/glossary.md) · [decision log](../../00-governance/decision-log.md) · [PRD sumber](../../../ProfPulse_Master_Feature_PRD.md).

## 1. Tujuan dan hasil pengguna

**Tujuan.** Menjadi jalur data universal ketika API tidak tersedia atau pengguna sudah memiliki catatan sendiri. Pengguna mengunduh template, mengisi baris profil, snapshot, post, dan metrik beserta sumber/tanggal, mengunggah, melihat pratinjau, lalu mengonfirmasi impor. Impor harus dapat dipercaya: tidak ada baris invalid yang masuk diam-diam, tidak ada data tergandakan saat tombol diklik ulang, dan setiap nilai tersimpan dengan provenance `user_import` yang tidak dapat hilang.

**Hasil yang diharapkan:**

- File sesuai template dapat diimpor end-to-end dengan pratinjau yang jujur dan laporan error per baris/kolom.
- Baris invalid tidak mengubah data; pengguna dapat memperbaiki file dan mengunggah ulang tanpa duplikasi.
- Setiap baris yang masuk membawa `source_type=user_import`, `access_scope=imported`, waktu, dan kualitas `imported_unverified`.

## 2. Lingkup

**Termasuk:**

- Template CSV dan XLSX untuk Profil, Snapshot Profil, Post, dan Metrik Post.
- Unggah file, pemetaan kolom template, validasi kolom/tipe/tanggal/enum/duplikat/relasi.
- Pratinjau baris diterima dan ditolak sebelum commit.
- Commit atomik dan idempoten; laporan error yang dapat diunduh.
- Riwayat pekerjaan impor dengan status dan jumlah baris.

**Tidak termasuk:**

- Pemetaan kolom bebas dari file non-template (ailor column mapping) pada MVP; hanya template terdokumentasi.
- Impor data kampanye, pesan, atau demografi audiens.
- Sinkronisasi file dari cloud drive.
- Format `.xls` lama atau file dengan makro (`.xlsm`).

## 3. Aktor, izin, dan matriks akses

| Aksi | Owner | Admin | Analyst | Viewer | Catatan |
|---|---|---|---|---|---|
| Mengunduh template | Ya | Ya | Ya | Ya | Read-only. |
| Mengunggah dan mengimpor | Ya | Ya | Ya | Tidak | Setiap job mencatat pengunggah. |
| Melihat riwayat impor | Ya | Ya | Ya | Ya | Hanya workspace sendiri. |
| Menghapus job impor | Ya | Ya | Tidak | Tidak | Menghapus file sementara; data yang sudah dikomit tidak terhapus otomatis. |

Izin di atas adalah syarat produk; penolakan wajib terjadi di server, bukan hanya dengan menyembunyikan kontrol UI.

## 4. Kebutuhan fungsional

Semua kebutuhan di bawah ini berprioritas **Wajib** untuk fase yang dinyatakan, kecuali bila sebuah kebutuhan secara eksplisit menyebut ketergantungan pada fitur lain. ID kebutuhan tidak boleh dipakai ulang untuk hal yang berbeda.

| ID | Kebutuhan | Prioritas | Jenis | AC |
|---|---|---|---|---|
| FR-04-01 | Sistem menyediakan template CSV dan XLSX yang dapat diunduh untuk empat jenis data: `profiles`, `profile_snapshots`, `posts`, `post_metrics`, dengan nama kolom, contoh baris, petunjuk, dan versi template yang jelas. | Wajib | Fungsional | AC-04-01 |
| FR-04-02 | Endpoint unggah menerima CSV (UTF-8, delimiter koma atau titik koma yang terdeteksi) dan XLSX tanpa makro, dengan batas ukuran file dan jumlah baris yang dikonfigurasi; tipe file diperiksa dari isi, bukan hanya ekstensi; file rusak, `.xls`, `.xlsm`, atau melebihi batas ditolak dengan pesan yang jelas. | Wajib | Keamanan | AC-04-02 |
| FR-04-03 | Validator memeriksa header wajib/hilang, kolom tak dikenal, tipe data, format tanggal ISO 8601 dengan zona waktu, bilangan bulat non-negatif untuk metrik count, enum platform/tipe konten/unit, serta baris kosong; setiap kesalahan dilaporkan dengan nomor baris, kolom, nilai, dan kode alasan. | Wajib | Data | AC-04-03 |
| FR-04-04 | Relasi antar-baris dan terhadap database divalidasi: profil harus ada atau dibuat dalam file yang sama; ID post unik per profil/platform; snapshot merujuk profil yang ada; metrik post merujuk post yang ada. Duplikat di dalam file ditolak; duplikat terhadap data tersimpan ditangani sesuai mode yang dipilih (`append_only` menolak, `upsert_snapshot` membuat snapshot baru bila kunci waktu/sumber berbeda). | Wajib | Data | AC-04-04 |
| FR-04-05 | Setelah unggah, pengguna melihat pratinjau berisi ringkasan jumlah baris total/valid/invalid, daftar baris invalid yang dapat difilter, dan contoh nilai yang akan tersimpan; tidak ada data yang masuk sebelum pengguna menekan konfirmasi. | Wajib | Fungsional | AC-04-05 |
| FR-04-06 | Konfirmasi impor melakukan commit atomik: bila mode yang dipilih mengharuskan seluruh file valid, satu baris invalid menggagalkan commit seluruhnya; bila mode `import_valid_rows` disediakan, hanya baris valid yang masuk dan baris invalid dilaporkan eksplisit sebagai tidak diimpor. Mode default MVP adalah seluruh file harus valid. | Wajib | Kegagalan | AC-04-06 |
| FR-04-07 | Commit bersifat idempoten: mengirim ulang konfirmasi untuk job yang sama tidak menggandakan data; kunci idempotensi disimpan per job/baris dan mengembalikan hasil sebelumnya. Job yang sudah kedaluwarsa atau sudah dikomit tidak dapat dikomit ulang untuk membuat data baru. | Wajib | Kegagalan | AC-04-07 |
| FR-04-08 | Setiap baris yang diimpor disimpan dengan `source_type=user_import`, `access_scope=imported`, `quality_status=imported_unverified`, `captured_at` waktu commit, dan `collected_at` dari kolom tanggal yang diisi pengguna (bila kosong, gunakan waktu commit dan tandai cara pengisiannya); nama kolom asli disimpan untuk audit. | Wajib | Data | AC-04-08 |
| FR-04-09 | Tersedia riwayat `ImportJob` yang menampilkan nama file, jenis template, pengunggah, waktu, status (`uploaded`, `validated`, `committed`, `failed`, `expired`), jumlah baris, dan tautan laporan error; file sementara dihapus setelah masa retensi. | Wajib | Fungsional | AC-04-09 |
| FR-04-10 | Nilai kosong pada kolom metrik diperlakukan sebagai tidak ada nilai (`missing`) hanya bila kolom tersebut memang opsional; sel kosong tidak boleh diubah menjadi `0`. Angka `0` yang ditulis eksplisit disimpan sebagai nol valid. Satuan dan jenis metrik divalidasi terhadap katalog kanonik. | Wajib | Data | AC-04-10 |
| FR-04-11 | Impor hanya dapat dilakukan Analyst ke atas pada workspace aktif; job, file, dan laporan error terisolasi per workspace; Viewer ditolak di server. File yang diunggah tidak dapat diakses lewat URL publik dan dihapus sesuai retensi. | Wajib | Keamanan | AC-04-11 |
| FR-04-12 | Halaman impor memiliki keadaan kosong, unggah, validasi, pratinjau, sukses, gagal, dan kedaluwarsa yang jelas; tabel error dapat diakses keyboard dan diunduh sebagai CSV yang aman dari formula injection. | Wajib | Keamanan | AC-04-12 |

## 5. Alur pengguna

### 5.1 Alur utama

1. Analyst membuka Impor → memilih jenis data → mengunduh template → mengisi file.
2. Mengunggah file → sistem menyimpan sementara, memvalidasi header dan baris, menghasilkan ringkasan.
3. Pengguna meninjau pratinjau dan error → memperbaiki file bila perlu → mengonfirmasi impor.
4. Sistem melakukan commit atomik, menulis metrik dengan provenance, dan menampilkan ringkasan hasil beserta tautan ke profil/data terkait.

### 5.2 Alur alternatif dan gagal

- File invalid seluruhnya → tidak ada commit; pengguna dapat mengunduh error report dan mengunggah file baru.
- Job kedaluwarsa sebelum dikonfirmasi → pengguna diminta mengunggah ulang; tidak ada data masuk.
- Konfirmasi ganda/retry → idempoten; hasil yang sama dikembalikan.
- Profil tujuan belum ada → baris ditolak dengan kode `profile_not_found`, atau dibuat bila template profil disertakan dan valid sesuai aturan F-02.

## 6. Data dan kontrak

- Template `profiles`: `platform*`, `handle*`, `profile_url`, `display_name`, `profile_type`, `niche`, `country_region`, `creator_tier`, `tags` (dipisah `|`), `notes`.
- Template `profile_snapshots`: `platform*`, `handle*` atau `platform_profile_id`, `captured_at*` (ISO 8601 dengan zona waktu), `followers_total*`, `source_reference` (wajib diisi pengguna, mis. sumber data), `notes`.
- Template `posts`: `platform*`, `handle*`/`platform_profile_id*`, `platform_post_id*`, `post_url`, `published_at*`, `content_type*`, `caption`.
- Template `post_metrics`: `platform*`, `platform_post_id*`, `captured_at*`, `likes`, `comments`, `shares`, `saves`, `views`, `reach`, `impressions`, `watch_time_seconds`, `period_start`, `period_end`, `source_reference*`; sel kosong = missing; `0` = nol valid.
- `ImportJob`: `id`, `workspace_id`, `template_type`, `template_version`, `file_name`, `file_ref`, `uploaded_by`, `status`, `row_counts`, `validation_summary`, `error_report_ref`, `idempotency_key`, `expires_at`, `committed_at`.
- Batas awal yang dapat dikonfigurasi: ukuran file ≤ 20 MB, baris ≤ 50.000 per job (default perencanaan; dikonfirmasi saat implementasi).

Kontrak data mengikuti aturan kanonik di [PRD data & metrik §4–§6](../../01-prd/04-data-and-metric-requirements.md): nilai hilang atau tidak didukung disimpan sebagai `NULL` dengan status/alasan, nol terukur disimpan sebagai `0`, setiap rekaman membawa provenance, dan data demo tidak dicampur dengan data nyata. Implementasi wajib menetapkan skema, tipe, indeks, dan constraint yang mewujudkan aturan ini sebelum endpoint atau UI dianggap selesai.

## 7. Aturan bisnis dan formula

- Tanggal tanpa zona waktu ditolak; tanggal dengan zona waktu dikonversi ke UTC untuk disimpan.
- Nilai count harus bilangan bulat ≥ 0; views/reach/impressions juga non-negatif; `watch_time_seconds` boleh desimal ≥ 0; bila `period_start`/`period_end` diisi, `period_start ≤ period_end` wajib.
- Untuk `reach`/`impressions`, baris hanya sah bila scope data adalah milik/terotorisasi; impor manual tidak boleh mengklaim `owner_authorized`; scope selalu `imported`.
- File contoh tidak boleh diimpor tanpa diganti; template memuat penanda contoh dan validator menolak baris contoh yang masih ada.
- Setiap baris yang diterima mendapat referensi ke `ImportJob` untuk audit.

Setiap formula yang menghasilkan angka wajib menyimpan `formula_key`, versi, input, cakupan metrik, dan status hasil (`value`, `partial`, `not_available`). Pembulatan hanya dilakukan pada lapisan tampilan/ekspor; perhitungan memakai nilai penuh. Tidak ada `Infinity`, `NaN`, atau nilai pengganti untuk data yang hilang.

## 8. Keadaan UI, error, dan aksesibilitas

| Keadaan / aspek | Perilaku wajib |
|---|---|
| Loading | Tahap unggah/validasi menampilkan progres; tombol konfirmasi nonaktif selama validasi. |
| Kosong | Belum ada impor: tampilkan template yang tersedia dan petunjuk singkat. |
| Invalid | Ringkasan jumlah error per kode, tabel error yang dapat difilter, unduh error report. |
| Error | Kegagalan jaringan saat unggah tidak membuat job setengah jadi; pengguna dapat mencoba lagi. |
| Aksesibilitas | Dropzone dapat dioperasikan keyboard dengan tombol pilih file; status unggah diumumkan; tabel error berheader. |

Keadaan tanpa izin memakai pesan penolakan yang tidak membocorkan data. Semua status penting disampaikan dengan teks atau ikon, bukan warna saja.

## 9. Keamanan, privasi, dan kepatuhan

- Validasi tipe file berdasarkan magic bytes/konten; tolak makro dan file terenkripsi yang tidak dapat diparse.
- Parsing XLSX/CSV di lingkungan terisolasi dengan batas memori/waktu untuk mencegah zip bomb/DoS.
- Formula dalam sel tidak pernah dievaluasi; hanya nilai cached yang dibaca atau ditolak bila tidak aman.
- Nama file disanitasi; file disimpan dengan nama acak di storage privat; unduhan error report memakai otorisasi workspace.

Kontrol wajib mengikuti [protokol keamanan, privasi, dan kepatuhan](../../02-protocol/06-security-privacy-compliance-protocol.md), termasuk pemeriksaan otorisasi di server, isolasi workspace/dataset, dan larangan mencatat token atau data sensitif di log.

## 10. Observabilitas dan audit

- `ImportJob` mencatat status, jumlah baris per kategori, kode error teratas, durasi; audit event `import.uploaded`, `import.validated`, `import.committed`, `import.failed`, `import.error_report_downloaded`.
- Log tidak memuat isi baris atau nilai caption mentah.

Log dan audit event tidak boleh memuat token, payload mentah yang sensitif, atau data pribadi yang tidak diperlukan. ID korelasi (workspace, profil, pekerjaan, atau perhitungan) dipakai agar kejadian dapat ditelusuri.

## 11. Dependensi dan asumsi

- **Dependensi:** F-02, F-06.
- **Dibutuhkan oleh:** F-07–F-14, F-17, F-20.
- **Urutan bangun:** 4 dari 21. Fitur ini tidak boleh dimulai sebelum dependensi yang relevan berstatus `Selesai` dan pengguna memberi persetujuan eksplisit.
- **Asumsi dan keputusan terkait:**
  - Default MVP: seluruh file harus valid agar dapat dikomit; impor sebagian hanya jika fitur tersebut ditambahkan lewat change request.
  - Mode `upsert_snapshot` tidak menimpa snapshot lama; ia menambah snapshot baru dengan `captured_at` berbeda atau menolak jika kunci sama.
  - Data demografi audiens tidak diimpor pada MVP karena bukan bagian template; dapat ditambah di F-17.

## 12. Acceptance criteria

| ID | Given / When / Then | FR | Jenis | Rencana bukti |
|---|---|---|---|---|
| AC-04-01 | **Given** pengguna membuka halaman impor, **when** mengunduh template `post_metrics` CSV, **then** file berisi header sesuai skema, contoh yang diberi label contoh, dan nama versi template yang dapat dirujuk saat unggah. | FR-04-01 | Fungsional | E2E-04-01, AT-04-01 |
| AC-04-02 | **Given** file dengan ekstensi `.xlsx` yang isinya rusak atau bermakro, **when** diunggah, **then** ditolak sebelum parsing data, tidak ada job commit, dan pesan menyebut alasan penolakan. | FR-04-02 | Keamanan | E2E-04-05, AT-04-02 |
| AC-04-03 | **Given** file berisi `likes = -2`, `platform = myspace`, dan tanggal `31/02/2026`, **when** divalidasi, **then** pratinjau menandai ketiga baris/kolom dengan kode error masing-masing dan tidak ada yang dianggap valid. | FR-04-03 | Data | E2E-04-03, AT-04-03 |
| AC-04-04 | **Given** file `post_metrics` berisi dua baris dengan `(platform_post_id, captured_at)` sama, **when** divalidasi, **then** baris kedua ditandai duplikat dan tidak ada metrik ganda yang tersimpan setelah commit. | FR-04-04 | Data | AT-04-04 |
| AC-04-05 | **Given** file dengan 8 baris valid dan 2 invalid, **when** pengguna melihat pratinjau lalu menutup halaman tanpa konfirmasi, **then** database tidak berubah dan job tetap berstatus `validated`/kedaluwarsa, bukan `committed`. | FR-04-05 | Fungsional | E2E-04-01, E2E-04-02, AT-04-05 |
| AC-04-06 | **Given** mode default dan file berisi 1 baris invalid, **when** pengguna mengonfirmasi, **then** impor ditolak seluruhnya, tidak ada baris masuk, dan error report tersedia; tidak ada partial import diam-diam. | FR-04-06 | Kegagalan | E2E-04-03, AT-04-06 |
| AC-04-07 | **Given** job impor sudah berhasil, **when** pengguna menekan konfirmasi lagi atau jaringan mengulang permintaan, **then** respons menyatakan job sudah selesai dan jumlah snapshot/post tidak bertambah. | FR-04-07 | Kegagalan | E2E-04-04, AT-04-07 |
| AC-04-08 | **Given** baris snapshot dengan `collected_at=2026-01-15T00:00:00Z`, **when** impor selesai, **then** rekaman memiliki `source_type=user_import`, `access_scope=imported`, `quality_status=imported_unverified`, `collected_at` tersebut, dan `captured_at` waktu commit. | FR-04-08 | Data | E2E-04-01, AT-04-08 |
| AC-04-09 | **Given** pengguna menyelesaikan dua impor, **when** membuka riwayat, **then** kedua job tampil dengan status dan jumlah baris yang benar; job gagal memiliki alasan yang dapat dibaca dan bukan pesan internal mentah. | FR-04-09 | Fungsional | AT-04-09 |
| AC-04-10 | **Given** baris metrik dengan `saves` kosong dan `likes=0`, **when** diimpor, **then** `saves` tersimpan `NULL` berstatus `missing` dan `likes` tersimpan `0` berstatus `value`; keduanya dapat dibedakan saat dibaca. | FR-04-10 | Data | E2E-04-01, AT-04-10 |
| AC-04-11 | **Given** Viewer atau pengguna workspace lain, **when** mencoba mengunggah, mengonfirmasi, atau mengunduh laporan error job, **then** akses ditolak dan tidak ada data/file yang terkirim. | FR-04-11 | Keamanan | E2E-04-06, AT-04-11 |
| AC-04-12 | **Given** file invalid dengan nilai `=HYPERLINK(...)` di kolom teks, **when** pengguna mengunduh laporan error CSV dan membukanya, **then** sel berbahaya ter-escape sebagai teks dan tidak dieksekusi; navigasi tabel error dapat dilakukan dengan keyboard. | FR-04-12 | Keamanan | E2E-04-03, AT-04-12 |

Setiap `AC-04-nn` wajib memiliki uji otomatis `AT-04-nn` yang lulus saat implementasi dan, bila dirujuk, skenario E2E terkait. Kolom “Rencana bukti” adalah rencana verifikasi, bukan bukti yang sudah dijalankan.

## 13. Rencana uji end-to-end

| ID | Skenario | Data | Langkah | Hasil yang diharapkan | AC |
|---|---|---|---|---|---|
| E2E-04-01 | Impor profil, snapshot, post, metrik | Empat file template valid yang saling merujuk | Unggah template profiles → konfirmasi; unggah posts → konfirmasi; unggah post_metrics → konfirmasi; buka profil dan post. | Semua data tersimpan dengan provenance `user_import`; angka 0 dan sel kosong dibedakan; overview/post menampilkan data. | AC-04-01, AC-04-05, AC-04-08, AC-04-10 |
| E2E-04-02 | Pratinjau tidak mengubah data | File berisi 3 baris valid | Unggah → lihat pratinjau → tutup tanpa konfirmasi. | Jumlah snapshot/post di database tidak berubah; job tidak berstatus committed. | AC-04-05 |
| E2E-04-03 | File invalid ditolak seluruhnya | File 8 valid + 2 invalid (likes negatif, platform asing) | Unggah → lihat pratinjau → coba konfirmasi. | Kedua error ditandai dengan baris/kolom; commit ditolak; tidak ada data masuk; error report dapat diunduh dan aman. | AC-04-03, AC-04-06, AC-04-12 |
| E2E-04-04 | Retry dan konfirmasi ganda | Job valid yang sudah dikomit | Kirim ulang konfirmasi dua kali. | Tidak ada duplikat; respons menyatakan sudah selesai. | AC-04-07 |
| E2E-04-05 | File berbahaya/rusak | File `.xlsx` rusak, `.xlsm` bermakro, file > batas | Coba unggah masing-masing. | Ditolak sebelum parsing data; tidak ada job commit; pesan jelas. | AC-04-02 |
| E2E-04-06 | RBAC | Sesi Viewer dan pengguna workspace lain | Coba unggah dan unduh laporan error job workspace lain. | Ditolak 403/tidak ditemukan; tidak ada file/data yang terkirim. | AC-04-11 |

Selain skenario di atas, setiap `AC-04-nn` wajib memiliki uji otomatis `AT-04-nn` yang mencakup jalur normal dan minimal satu jalur negatif yang relevan. Level uji (unit/integrasi/kontrak/E2E) ditetapkan saat implementasi dan dicatat di artefak bersama hasil eksekusinya. Skenario belum dijalankan pada baseline dokumentasi.

## 14. Kasus batas dan negatif wajib

- CSV dengan BOM UTF-8, delimiter titik koma, atau baris baru di dalam caption harus diparse konsisten atau ditolak dengan pesan jelas.
- Nama platform dan header berbeda kapitalisasi/spasi harus dinormalisasi sesuai template atau ditolak, bukan ditebak.
- XLSX dengan beberapa sheet: hanya sheet yang didefinisikan template yang dibaca; sheet lain diabaikan dengan catatan.
- Tanggal `24:00` atau zona waktu tidak valid harus ditolak.
- File sangat besar tetapi barisnya sedikit (banyak sel kosong) tetap dibatasi ukuran file.
- Dua job impor bersamaan untuk profil/post yang sama tidak boleh saling menimpa snapshot; idempotensi per job dan constraint unik menangani.

Kasus tambahan yang wajib diuji untuk semua fitur: akses lintas workspace, peran tanpa izin, ID yang tidak ada, input kosong, payload melebihi batas, kegagalan dependensi, percobaan ulang, dan data demo yang tidak boleh bercampur dengan data nyata.

## 15. Risiko dan pertanyaan terbuka

**Risiko:**

- Kebingungan pengguna terhadap kolom `captured_at` vs `collected_at`; template harus menyediakan petunjuk dan contoh yang sangat jelas.
- Impor data historis dapat menciptakan grafik yang tampak seperti hasil pengamatan ProfPulse; label impor dan tanggal harus menonjol di F-11.
- Validasi ketat dapat menolak file nyata yang berantakan; error report harus membantu memperbaiki, dan pelonggaran aturan harus lewat change request.

**Pertanyaan terbuka:**

- Batas ukuran/baris final (OQ-14), retensi file impor (OQ-04), dan format laporan error.

Pertanyaan terbuka yang menghambat implementasi wajib diselesaikan atau dijadikan asumsi tertulis di decision log sebelum fitur dimulai. Lihat juga [daftar pertanyaan terbuka](../../00-governance/assumptions-and-open-questions.md).

## 16. Di luar lingkup / ditunda

- Pemetaan kolom bebas, impor demografi audiens, impor kampanye, dan impor dari cloud driv.

## 17. Audit dokumen

Audit baseline ini hanya memeriksa dokumen, bukan perilaku aplikasi.

- [x] Metadata dan bagian 1–17 lengkap; tidak ada placeholder.
- [x] 12 FR, 12 AC, dan 6 E2E bernomor urut; setiap FR memiliki AC; setiap AC memiliki rencana bukti otomatis `AT-04-nn` dan/atau E2E; setiap rujukan AC pada E2E valid.
- [x] Aturan data kanonik, provenance, missing vs nol, keamanan, dan keadaan UI tercantum.
- [x] Status dokumen dan implementasi konsisten dengan [STATUS.md](../../STATUS.md); seluruh tautan relatif valid.
- [x] Tidak ada klaim bahwa fitur sudah diimplementasikan atau diuji.

**Hasil:** Lulus audit dokumen baseline — lihat [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md) dan [laporan baseline](../../reports/000-dokumentasi-baseline-report.md). Status ini tidak menyatakan fitur aplikasi lulus audit atau siap dipakai.

Kembali ke [katalog fitur](../README.md) · [artefak fitur](artifact.md) · [status](../../STATUS.md).
