# F-20 — Creator/KOL Discovery

| Field | Nilai |
|---|---|
| ID | F-20 |
| Fase | V3 |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Sumber PRD | §5.8, §10 (A17), §6.2, §7 (batasan ketentuan API) |
| Dependensi | F-02, F-06, F-08, F-12, F-18 (opsional), F-13, F-14 |
| Dibutuhkan oleh | Perluasan shortlist kampanye dan benchmark (V3) |
| Urutan bangun | 21 |
| Terakhir diperbarui | 2026-12-22 |

Dokumen terkait: [katalog fitur](../README.md) · [status](../../STATUS.md) · [PRD data & metrik](../../01-prd/04-data-and-metric-requirements.md) · [protokol provenance & metrik](../../02-protocol/05-data-provenance-and-metric-protocol.md) · [glosarium](../../00-governance/glossary.md) · [decision log](../../00-governance/decision-log.md) · [PRD sumber](../../../ProfPulse_Master_Feature_PRD.md).

## 1. Tujuan dan hasil pengguna

**Tujuan.** Memungkinkan pengguna mencari dan memfilter kreator dalam dataset ProfPulse yang diperoleh secara sah, menilai kecocokan berdasarkan metrik yang dapat dijelaskan, menyimpan kandidat ke shortlist kampanye, dan mengekspornya. Fitur ini tidak boleh lahir dari data API yang ketentuannya melarang penggunaan untuk discovery/ranking kreator. Setiap profil dalam dataset harus memiliki dasar hak penggunaan, sumber, tanggal pembaruan, dan batasan yang dapat diaudit.

**Hasil yang diharapkan:**

- Pengguna dapat menemukan kandidat berdasarkan platform, niche, rentang follower, engagement, negara, jenis konten, dan tag, dengan sumber data yang jelas.
- Kandidat dapat disimpan ke shortlist kampanye dan diekspor dengan provenance serta batasan.
- Data yang ketentuannya tidak mengizinkan discovery tidak pernah masuk indeks; permintaan penghapusan/takedown diproses.

## 2. Lingkup

**Termasuk:**

- Dataset discovery terkurasi dengan register sumber, dasar penggunaan, tanggal pembaruan, dan batasan.
- Pencarian dan filter: platform, niche, rentang follower, rentang ER/median interaksi, negara/region, jenis konten dominan, tag; urutan dan paginasi.
- Saran similar/lookalike dengan kriteria transparan (bukan model kotak hitam).
- Kartu kandidat dengan metrik, coverage, sumber, kesegaran, dan (opsional) ProfPulse Score berlabel internal.
- Simpan ke shortlist kampanye (F-13) dan ekspor shortlist melalui F-14.

**Tidak termasuk:**

- Mengindeks seluruh profil publik di internet atau membeli data tanpa dasar hak penggunaan.
- Memakai data dari OAuth workspace pengguna untuk mengisi dataset global tanpa izin eksplisit dan dasar penggunaan yang sah.
- Menghubungi kreator, negosiasi otomatis, atau pembayaran.
- Rekomendasi kecocokan merek yang tidak dapat dijelaskan kriterianya.

## 3. Aktor, izin, dan matriks akses

| Aksi | Owner | Admin | Analyst | Viewer | Catatan |
|---|---|---|---|---|---|
| Mencari dan melihat kandidat | Ya | Ya | Ya | Ya (bila workspace mengizinkan) | Dataset global read-only + shortlist workspace. |
| Menyimpan kandidat ke shortlist/kampanye | Ya | Ya | Ya | Tidak | Menambah ke F-13 atau daftar tersimpan. |
| Mengekspor shortlist | Ya | Ya | Ya | Tidak | Melalui F-14. |
| Mengkurasi/menghapus data dataset | Pengelola dataset (peran internal) | — | — | — | Bukan fungsi UI workspace biasa; wajib audit. |

Izin di atas adalah syarat produk; penolakan wajib terjadi di server, bukan hanya dengan menyembunyikan kontrol UI.

## 4. Kebutuhan fungsional

Semua kebutuhan di bawah ini berprioritas **Wajib** untuk fase yang dinyatakan, kecuali bila sebuah kebutuhan secara eksplisit menyebut ketergantungan pada fitur lain. ID kebutuhan tidak boleh dipakai ulang untuk hal yang berbeda.

| ID | Kebutuhan | Prioritas | Jenis | AC |
|---|---|---|---|---|
| FR-20-01 | Dataset discovery hanya memuat profil yang memiliki catatan dasar hak penggunaan yang sah untuk discovery/ranking: sumber data, dasar hukum/izin/ketentuan yang mengizinkan, tanggal perolehan, tanggal pembaruan, dan batasan. Profil tanpa catatan itu tidak dapat diindeks. | Wajib | Kepatuhan | AC-20-01 |
| FR-20-02 | Pengguna dapat mencari kandidat berdasarkan teks (nama/handle/niche) dan memfilter platform, niche, rentang followers, rentang ER atau median interaksi, negara/region, jenis konten dominan, dan tag; filter digabung AND dan hasil menampilkan jumlah serta metadata sumber/kesegaran. | Wajib | Fungsional | AC-20-02 |
| FR-20-03 | Setiap kartu kandidat menampilkan minimal: nama/handle, platform, niche, followers, median interaksi atau ER dengan formula/versi dan periode, coverage/kesegaran data, sumber dataset dan tanggal pembaruan, batasan, serta label bila sebagian data tidak tersedia. Tidak ada metrik yang ditampilkan tanpa periode dan sumber. | Wajib | Data | AC-20-03 |
| FR-20-04 | Urutan hasil dapat dipilih (relevansi, followers, median interaksi, ER, pertumbuhan) dan selalu menampilkan metrik pengurutan, periode, dan syarat data; kandidat tanpa metrik yang dipakai tidak dianggap nol dan ditempatkan di daftar tidak dapat diurutkan. | Wajib | Aturan bisnis | AC-20-04 |
| FR-20-05 | Saran similar/lookalike hanya didasarkan pada kriteria yang dapat ditampilkan dan diubah pengguna (mis. platform sama, niche sama, rentang followers dalam faktor 2, negara sama) dengan bobot yang dinyatakan; setiap saran menampilkan alasan kesamaan dan tidak memakai model kotak hitam atau data yang tidak tersedia. | Wajib | Formula | AC-20-05 |
| FR-20-06 | Pengguna Analyst ke atas dapat menyimpan kandidat ke shortlist atau langsung menambahkannya sebagai kandidat kampanye F-13 (status `New`) dengan catatan; kandidat yang sudah ada di shortlist/kampanye yang sama tidak digandakan. Tindakan ini menyalin data yang diperlukan ke workspace dengan referensi ke versi dataset. | Wajib | Fungsional | AC-20-06 |
| FR-20-07 | Shortlist dapat diekspor melalui F-14 ke CSV/XLSX dengan kolom metrik, formula/periode, sumber dataset, tanggal pembaruan, batasan, dan label bila memakai ProfPulse Score internal; ekspor tidak boleh menghilangkan provenance atau mengubah kandidat menjadi seolah data milik workspace. | Wajib | Data | AC-20-07 |
| FR-20-08 | Permintaan koreksi/penghapusan kandidat (mis. profil salah, data kedaluwarsa, permintaan pemilik) dapat ditindaklanjuti pengelola dataset: kandidat dinonaktifkan dari indeks dan pencarian dalam waktu yang wajar, sementara shortlist/kampanye yang sudah ada menampilkan status “data ditarik” tanpa menghapus riwayat secara diam-diam. | Wajib | Kepatuhan | AC-20-08 |
| FR-20-09 | Dataset demo, bila tersedia untuk discovery, dipisahkan dari dataset nyata dan diberi label; kandidat demo tidak dapat ditambahkan ke kampanye nyata tanpa penanda demo yang eksplisit. | Wajib | Data | AC-20-09 |
| FR-20-10 | Semua pengguna yang berwenang dalam workspace dapat mencari dataset; shortlist dan riwayat pencarian tersimpan dibatasi workspace. Viewer tidak dapat menyimpan/mengekspor shortlist. Halaman menampilkan keadaan dataset kosong, tidak ada hasil, error, dan aksesibilitas keyboard untuk filter/kartu. | Wajib | Keamanan | AC-20-10 |

## 5. Alur pengguna

### 5.1 Alur utama

1. Pengguna membuka Discovery → dataset yang sah dimuat dengan metadata sumber/tanggal.
2. Menerapkan filter dan urutan; kartu kandidat menampilkan metrik, coverage, sumber, dan batasan.
3. Pengguna membuka detail/saran similar dengan kriteria transparan.
4. Kandidat disimpan ke shortlist atau ditambahkan ke kampanye; shortlist diekspor melalui F-14.

### 5.2 Alur alternatif dan gagal

- Dataset kosong → penjelasan bahwa discovery membutuhkan dataset berizin; tidak ada data karangan.
- Tidak ada hasil → saran memperlebar filter; tidak ada error.
- Kandidat ditarik → hilang dari pencarian, shortlist lama berlabel ditarik.
- Dataset demo dipilih → semua kandidat berlabel demo.

## 6. Data dan kontrak

- `DiscoveryDataset`: `id`, `name`, `version`, `published_at`, `source_register_json`, `rights_basis_summary`, `limitations`, `status` (`active`/`archived`/`withdrawn`).
- `DiscoveryCandidate`: `id`, `dataset_id`, `platform`, `handle`, `display_name`, `niche`, `country_region`, `followers_snapshot`, `followers_captured_at`, `median_interactions`, `er_value`, `er_formula_key`, `er_formula_version`, `er_period_start`, `er_period_end`, `content_mix_json`, `tags[]`, `source_summary`, `coverage`, `freshness`, `rights_basis_ref`, `status` (`active`/`withdrawn`), `updated_at`.
- `Shortlist`: `id`, `workspace_id`, `name`, `dataset_id`, `created_by`, `created_at`; `ShortlistItem`: `shortlist_id`, `candidate_id`, `added_by`, `added_at`, `note`.
- Referensi dataset tidak menyalin data mentah API yang dilarang; hanya agregat yang diizinkan.

Kontrak data mengikuti aturan kanonik di [PRD data & metrik §4–§6](../../01-prd/04-data-and-metric-requirements.md): nilai hilang atau tidak didukung disimpan sebagai `NULL` dengan status/alasan, nol terukur disimpan sebagai `0`, setiap rekaman membawa provenance, dan data demo tidak dicampur dengan data nyata. Implementasi wajib menetapkan skema, tipe, indeks, dan constraint yang mewujudkan aturan ini sebelum endpoint atau UI dianggap selesai.

## 7. Aturan bisnis dan formula

- Tanpa `rights_basis_ref` yang sah → tidak diindeks; ini gate keras, bukan peringatan.
- Metrik kandidat membawa periode dan sumber; tidak ada ER tanpa formula/periode, tidak ada “skor kecocokan” tanpa kriteria yang dapat dihitung.
- Lookalike tidak memakai data workspace pengguna sebagai input tanpa izin dan tidak mengakses data di luar dataset.
- Urutan “relevansi” harus didefinisikan (mis. kecocokan teks/filter) dan tidak boleh menyembunyikan sponsor/afiliasi tanpa pengungkapan.
- Profil yang sudah ada di registry workspace tetap entitas terpisah; menambahkan kandidat ke kampanye tidak mengubah profil registry.

Setiap formula yang menghasilkan angka wajib menyimpan `formula_key`, versi, input, cakupan metrik, dan status hasil (`value`, `partial`, `not_available`). Pembulatan hanya dilakukan pada lapisan tampilan/ekspor; perhitungan memakai nilai penuh. Tidak ada `Infinity`, `NaN`, atau nilai pengganti untuk data yang hilang.

## 8. Keadaan UI, error, dan aksesibilitas

| Keadaan / aspek | Perilaku wajib |
|---|---|
| Dataset kosong / tidak tersedia | Penjelasan dan status; tanpa hasil palsu. |
| Hasil | Kartu dengan metrik, sumber, kesegaran, label demo bila ada; filter aktif terlihat. |
| Similar | Daftar kriteria kesamaan dan skor yang dapat dihitung. |
| Aksesibilitas | Filter berlabel, kartu dapat difokuskan, status tidak hanya warna; tabel alternatif bila hasil ditampilkan sebagai tabel. |

Keadaan tanpa izin memakai pesan penolakan yang tidak membocorkan data. Semua status penting disampaikan dengan teks atau ikon, bukan warna saja.

## 9. Keamanan, privasi, dan kepatuhan

- Dataset discovery bersifat global read-only; shortlist terisolasi per workspace.
- Pencarian tidak boleh membocorkan data workspace lain melalui facet/saran.
- Pengelola dataset memiliki audit trail untuk penambahan/penarikan kandidat.

Kontrol wajib mengikuti [protokol keamanan, privasi, dan kepatuhan](../../02-protocol/06-security-privacy-compliance-protocol.md), termasuk pemeriksaan otorisasi di server, isolasi workspace/dataset, dan larangan mencatat token atau data sensitif di log.

## 10. Observabilitas dan audit

- Audit event: `discovery.shortlist_created`, `discovery.candidate_added_to_campaign`, `discovery.exported`, `discovery.candidate_withdrawn`, `discovery.dataset_updated`.
- Log pencarian: filter (tanpa data pribadi), jumlah hasil, durasi.

Log dan audit event tidak boleh memuat token, payload mentah yang sensitif, atau data pribadi yang tidak diperlukan. ID korelasi (workspace, profil, pekerjaan, atau perhitungan) dipakai agar kejadian dapat ditelusuri.

## 11. Dependensi dan asumsi

- **Dependensi:** F-02, F-06, F-08, F-12, F-18 (opsional), F-13, F-14.
- **Dibutuhkan oleh:** Perluasan shortlist kampanye dan benchmark (V3).
- **Urutan bangun:** 21 dari 21. Fitur ini tidak boleh dimulai sebelum dependensi yang relevan berstatus `Selesai` dan pengguna memberi persetujuan eksplisit.
- **Asumsi dan keputusan terkait:**
  - Dataset discovery tidak tersedia sampai ada sumber data yang sah; fitur ini tidak boleh diaktifkan dengan data dari API yang melarang penggunaan tersebut.
  - Baseline V3 memakai dataset terkurasi statis berversi, bukan crawl real-time.
  - ProfPulse Score pada kartu kandidat bersifat opsional dan selalu berlabel internal.

## 12. Acceptance criteria

| ID | Given / When / Then | FR | Jenis | Rencana bukti |
|---|---|---|---|---|
| AC-20-01 | **Given** kandidat tanpa `rights_basis` atau dengan sumber API yang melarang discovery, **when** proses indeks dijalankan, **then** kandidat ditolak dan tidak muncul dalam pencarian; **given** catatan lengkap, **then** kandidat dapat diindeks dengan metadata sumbernya. | FR-20-01 | Kepatuhan | E2E-20-02, AT-20-01 |
| AC-20-02 | **Given** dataset berisi 50 kandidat, **when** pengguna memfilter platform YouTube, niche beauty, followers 10.000–100.000, dan negara ID, **then** hanya kandidat yang cocok tampil dengan jumlah benar dan sumber/tanggal pembaruan terlihat. | FR-20-02 | Fungsional | E2E-20-01, AT-20-02 |
| AC-20-03 | **Given** kandidat dengan ER tersedia dan views tidak tersedia, **when** kartu dibuka, **then** ER tampil dengan formula/periode/sumber, views berstatus N/A beralasan, dan tanggal pembaruan dataset terlihat. | FR-20-03 | Data | E2E-20-01, AT-20-03 |
| AC-20-04 | **Given** pengguna mengurutkan berdasarkan ER menurun, **when** kandidat tanpa ER ada dalam hasil, **then** kandidat itu tidak muncul sebagai 0 dan tercantum di bagian “tidak memiliki data ER untuk periode ini”. | FR-20-04 | Aturan bisnis | E2E-20-01, AT-20-04 |
| AC-20-05 | **Given** kandidat A, **when** pengguna meminta saran similar, **then** setiap saran menampilkan kriteria kesamaan yang terpenuhi (platform/niche/follower band/negara) dan skor kemiripan yang dapat dihitung ulang; **given** tidak ada kandidat yang memenuhi kriteria minimum, **then** tidak ada saran yang dipaksakan. | FR-20-05 | Formula | E2E-20-03, AT-20-05 |
| AC-20-06 | **Given** kandidat dicari, **when** ditambahkan ke kampanye dua kali, **then** hanya satu `CampaignProfile` yang dibuat; **then** data kandidat di kampanye menyimpan referensi sumber dan tanggal dataset yang dipakai. | FR-20-06 | Fungsional | E2E-20-04, AT-20-06 |
| AC-20-07 | **Given** shortlist 5 kandidat, **when** diekspor, **then** file memuat 5 baris dengan sumber/tanggal/batasan/metrik/periode; data tidak dilabeli `official_api` bila dataset bukan official_api. | FR-20-07 | Data | E2E-20-04, AT-20-07 |
| AC-20-08 | **Given** kandidat ditandai ditarik oleh pengelola, **when** pencarian dijalankan, **then** kandidat tidak muncul; **when** shortlist lama dibuka, **then** kandidat tampil dengan penanda ditarik dan tautan penjelasan. | FR-20-08 | Kepatuhan | E2E-20-05, AT-20-08 |
| AC-20-09 | **Given** kandidat demo, **when** pengguna mencoba menambahkannya ke kampanye non-demo, **then** sistem menolak atau meminta konfirmasi yang menandai data demo; tidak ada pencampuran diam-diam. | FR-20-09 | Data | E2E-20-05, AT-20-09 |
| AC-20-10 | **Given** sesi Viewer, **when** memanggil endpoint simpan/ekspor, **then** ditolak 403; **given** filter tanpa hasil, **then** pesan “tidak ada kandidat yang cocok” muncul tanpa error; navigasi keyboard mencapai semua filter. | FR-20-10 | Keamanan | E2E-20-05, AT-20-10 |

Setiap `AC-20-nn` wajib memiliki uji otomatis `AT-20-nn` yang lulus saat implementasi dan, bila dirujuk, skenario E2E terkait. Kolom “Rencana bukti” adalah rencana verifikasi, bukan bukti yang sudah dijalankan.

## 13. Rencana uji end-to-end

| ID | Skenario | Data | Langkah | Hasil yang diharapkan | AC |
|---|---|---|---|---|---|
| E2E-20-01 | Pencarian dan filter | Dataset discovery uji 50 kandidat sah | Filter platform, niche, followers, negara; urutkan ER. | Hasil sesuai filter, jumlah benar, metrik/sumber/tanggal tampil; kandidat tanpa ER tidak dianggap 0. | AC-20-02, AC-20-03, AC-20-04 |
| E2E-20-02 | Gate hak penggunaan | Kandidat tanpa rights_basis; kandidat dari API terlarang | Jalankan proses indeks. | Keduanya ditolak dan tidak muncul di pencarian; kandidat sah terindeks. | AC-20-01 |
| E2E-20-03 | Similar transparan | Kandidat A dengan niche/platform/negara sama | Minta saran similar. | Kriteria kesamaan dan skor yang dapat dihitung tampil; tidak ada kotak hitam. | AC-20-05 |
| E2E-20-04 | Shortlist, duplikat, ekspor | Kandidat B; kampanye F-13 | Tambah ke kampanye dua kali; tambah ke shortlist; ekspor. | Tidak ada duplikat; shortlist menyimpan referensi dataset; ekspor memuat provenance/batasan. | AC-20-06, AC-20-07 |
| E2E-20-05 | Penarikan dan demo | Kandidat ditarik; kandidat demo | Cari kandidat ditarik; buka shortlist lama; tambahkan kandidat demo ke kampanye nyata. | Kandidat ditarik tidak muncul di pencarian, shortlist lama berlabel ditarik; demo ditolak/ditandai. | AC-20-08, AC-20-09, AC-20-10 |

Selain skenario di atas, setiap `AC-20-nn` wajib memiliki uji otomatis `AT-20-nn` yang mencakup jalur normal dan minimal satu jalur negatif yang relevan. Level uji (unit/integrasi/kontrak/E2E) ditetapkan saat implementasi dan dicatat di artefak bersama hasil eksekusinya. Skenario belum dijalankan pada baseline dokumentasi.

## 14. Kasus batas dan negatif wajib

- Kandidat dengan follower sangat kecil/besar tetap diproses sesuai filter; tidak ada pembulatan yang mengubah rentang.
- Filter ER ketika formula kandidat berbeda-beda → hanya kandidat dengan formula/versi yang dipilih yang dapat diurutkan; lainnya dikecualikan dengan alasan.
- Dataset diperbarui saat pengguna sedang melihat halaman → hasil lama dapat ditandai versi dataset; tidak error.
- Penarikan kandidat saat sudah ada di kampanye → kampanye tetap menampilkan data historis dengan status ditarik; tidak dihapus diam-diam.
- Nama merek/handle yang mirip tidak boleh digabung otomatis.

Kasus tambahan yang wajib diuji untuk semua fitur: akses lintas workspace, peran tanpa izin, ID yang tidak ada, input kosong, payload melebihi batas, kegagalan dependensi, percobaan ulang, dan data demo yang tidak boleh bercampur dengan data nyata.

## 15. Risiko dan pertanyaan terbuka

**Risiko:**

- Risiko hukum/ketentuan adalah utama; tanpa dataset berizin fitur tidak boleh dibangun/diaktifkan.
- Kandidat dapat merasa dirugikan oleh data yang tidak akurat; mekanisme koreksi/takedown wajib.
- Skor kemiripan dapat disalahartikan sebagai rekomendasi; kriteria harus transparan dan tidak menjamin keberhasilan.

**Pertanyaan terbuka:**

- Sumber dataset yang sah, dasar hak penggunaan, kebijakan takedown, dan apakah kandidat dapat berasal dari data publik yang diimpor pengguna (dengan persetujuan).

Pertanyaan terbuka yang menghambat implementasi wajib diselesaikan atau dijadikan asumsi tertulis di decision log sebelum fitur dimulai. Lihat juga [daftar pertanyaan terbuka](../../00-governance/assumptions-and-open-questions.md).

## 16. Di luar lingkup / ditunda

- Crawling real-time, mesin rekomendasi ML, integrasi negosiasi, dan pembayaran kreato.

## 17. Audit dokumen

Audit baseline ini hanya memeriksa dokumen, bukan perilaku aplikasi.

- [x] Metadata dan bagian 1–17 lengkap; tidak ada placeholder.
- [x] 10 FR, 10 AC, dan 5 E2E bernomor urut; setiap FR memiliki AC; setiap AC memiliki rencana bukti otomatis `AT-20-nn` dan/atau E2E; setiap rujukan AC pada E2E valid.
- [x] Aturan data kanonik, provenance, missing vs nol, keamanan, dan keadaan UI tercantum.
- [x] Status dokumen dan implementasi konsisten dengan [STATUS.md](../../STATUS.md); seluruh tautan relatif valid.
- [x] Tidak ada klaim bahwa fitur sudah diimplementasikan atau diuji.

**Hasil:** Lulus audit dokumen baseline — lihat [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md) dan [laporan baseline](../../reports/000-dokumentasi-baseline-report.md). Status ini tidak menyatakan fitur aplikasi lulus audit atau siap dipakai.

Kembali ke [katalog fitur](../README.md) · [artefak fitur](artifact.md) · [status](../../STATUS.md).
