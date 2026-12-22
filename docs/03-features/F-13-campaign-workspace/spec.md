# F-13 — Campaign Workspace

| Field | Nilai |
|---|---|
| ID | F-13 |
| Fase | V1 |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Sumber PRD | §5.11, §6.5, §10 (A10) |
| Dependensi | F-02, F-06, F-07, F-08, F-09, F-14 (untuk laporan kampanye) |
| Dibutuhkan oleh | F-14 (perluasan laporan kampanye), F-20, ROI lanjutan |
| Urutan bangun | 17 |
| Terakhir diperbarui | 2026-12-22 |

Dokumen terkait: [katalog fitur](../README.md) · [status](../../STATUS.md) · [PRD data & metrik](../../01-prd/04-data-and-metric-requirements.md) · [protokol provenance & metrik](../../02-protocol/05-data-provenance-and-metric-protocol.md) · [glosarium](../../00-governance/glossary.md) · [decision log](../../00-governance/decision-log.md) · [PRD sumber](../../../ProfPulse_Master_Feature_PRD.md).

## 1. Tujuan dan hasil pengguna

**Tujuan.** Mengelola kampanye dari kandidat sampai hasil: tujuan, kandidat dan status outreach, deliverable, post aktual, total metrik, biaya per hasil (CPE/CPV), serta perbandingan ekspektasi vs aktual. Semua angka berasal dari metrik kanonik dan aturan aman untuk nilai hilang/nol. Fitur ini menjembatani analisis menjadi keputusan komersial tanpa mengarang hasil: bila biaya atau denominator tidak ada, biaya per hasil adalah N/A dengan alasan.

**Hasil yang diharapkan:**

- Pengguna dapat melacak kandidat dan deliverable dalam satu tempat serta menautkan post aktual ke data metrik kanonik.
- Total kampanye, CPE, dan CPV dihitung aman; ekspektasi vs aktual tidak menyesatkan saat data tidak lengkap.
- Laporan kampanye dapat dihasilkan melalui F-14 dengan sumber dan batasan yang jelas.

## 2. Lingkup

**Termasuk:**

- CRUD kampanye: nama, tujuan, tanggal mulai/selesai, anggaran opsional, mata uang, niche/audiens target, status.
- Kandidat kampanye dari registry, status outreach, catatan, ekspektasi metrik.
- Deliverable per kandidat (jenis konten, jumlah, tanggal jatuh tempo, status).
- Post kampanye dan tautan ke metrik kanonik; perbandingan ekspektasi vs aktual.
- Perhitungan total, CPE, CPV, dan ringkasan kampanye; ekspor/laporan melalui F-14.

**Tidak termasuk:**

- Kontrak, invoice, pembayaran, dan pajak.
- Discovery kandidat (F-20) dan optimasi anggaran otomatis.
- Multi-mata uang dalam satu kampanye (baseline satu mata uang per kampanye).
- Atribusi penjualan/konversi di luar metrik platform.

## 3. Aktor, izin, dan matriks akses

| Aksi | Owner | Admin | Analyst | Viewer | Catatan |
|---|---|---|---|---|---|
| Melihat kampanye | Ya | Ya | Ya | Ya | Viewer read-only. |
| Membuat/mengubah kampanye, kandidat, deliverable, post | Ya | Ya | Ya | Tidak | Semua perubahan dicatat. |
| Menghapus kampanye | Ya | Ya | Tidak | Tidak | Perlu konfirmasi; data metrik kanonik tidak ikut terhapus. |
| Mengekspor laporan kampanye | Ya | Ya | Ya | Tidak | Melalui F-14. |

Izin di atas adalah syarat produk; penolakan wajib terjadi di server, bukan hanya dengan menyembunyikan kontrol UI.

## 4. Kebutuhan fungsional

Semua kebutuhan di bawah ini berprioritas **Wajib** untuk fase yang dinyatakan, kecuali bila sebuah kebutuhan secara eksplisit menyebut ketergantungan pada fitur lain. ID kebutuhan tidak boleh dipakai ulang untuk hal yang berbeda.

| ID | Kebutuhan | Prioritas | Jenis | AC |
|---|---|---|---|---|
| FR-13-01 | Analyst ke atas dapat membuat kampanye dengan nama, tujuan, tanggal mulai dan selesai (`mulai ≤ selesai`), anggaran opsional ≥ 0, mata uang ISO 4217, niche/audiens target, dan status; kampanye disimpan dalam status `draft` atau `active` sesuai pilihan. | Wajib | Fungsional | AC-13-01 |
| FR-13-02 | Pengguna dapat menambahkan kandidat dari registry workspace yang sama ke kampanye, dengan status `New`, `Shortlisted`, `Contacted`, `Negotiating`, `Confirmed`, `Published`, `Completed`, atau `Rejected`, catatan, dan ekspektasi metrik per kandidat; satu profil hanya muncul sekali per kampanye. | Wajib | Fungsional | AC-13-02 |
| FR-13-03 | Setiap kandidat dapat memiliki satu atau lebih deliverable (jenis konten, jumlah, satuan, tanggal jatuh tempo, status); deliverable tidak boleh dihitung sebagai post aktual dan sebaliknya. Ringkasan kampanye memisahkan jumlah deliverable yang dijanjikan dari post yang benar-benar tertaut. | Wajib | Aturan bisnis | AC-13-03 |
| FR-13-04 | Pengguna dapat menautkan post kampanye melalui URL/platform post ID; post harus dapat ditemukan di workspace atau dibuat sebagai post baru yang sah melalui impor/entri yang tercatat, lalu metriknya berasal dari F-06. URL post yang tidak valid atau milik workspace lain ditolak. Post tanpa metrik tetap tercatat dengan status `menunggu data`. | Wajib | Data | AC-13-04 |
| FR-13-05 | Total kampanye menghitung `spend` (anggaran aktual yang diisi pengguna, default = anggaran bila pengguna mengonfirmasi), total measured engagements, dan total measured views hanya dari post kampanye yang memiliki metrik valid; post tanpa metrik dikecualikan dan jumlahnya ditampilkan. Bila tidak ada metrik valid, total interaksi/views = N/A, bukan 0. | Wajib | Formula | AC-13-05 |
| FR-13-06 | CPE = `spend / total measured engagements`; CPV = `spend / total measured views`. Bila spend nol/hilang/negatif, mata uang kampanye tidak konsisten, atau denominator nol/hilang, hasilnya `N/A` dengan alasan spesifik; tidak pernah Infinity/NaN atau 0 karangan. | Wajib | Formula | AC-13-06 |
| FR-13-07 | Perbandingan ekspektasi vs aktual menampilkan ekspektasi pengguna per kandidat dan hasil aktual dari metrik kanonik, memakai metrik yang sama dan periode kampanye; bila ekspektasi kosong atau aktual belum tersedia, sel N/A dengan alasan dan tidak ada label “gagal/berhasil” otomatis. Perbandingan tidak menyimpulkan sebab-akibat. | Wajib | Data | AC-13-07 |
| FR-13-08 | Satu kampanye hanya memiliki satu mata uang; biaya/spend dalam mata uang lain ditolak atau harus dikonversi pengguna sebelum dimasukkan dengan catatan kurs. Sistem tidak menjumlahkan mata uang berbeda dan tidak mengambil kurs otomatis. | Wajib | Aturan bisnis | AC-13-08 |
| FR-13-09 | Status kandidat dan kampanye hanya berpindah sesuai enum; menyelesaikan kampanye (`Completed`) diperbolehkan walau ada post tanpa metrik, tetapi UI menampilkan peringatan berapa post belum terukur dan laporan mencantumkannya. Transisi tidak menghapus data. | Wajib | Aturan bisnis | AC-13-09 |
| FR-13-10 | Pengguna dapat melihat ringkasan kampanye (kandidat per status, deliverable, post, total, CPE/CPV, perbandingan ekspektasi) dan mengekspornya sebagai laporan kampanye melalui F-14; semua angka membawa sumber, waktu data, mata uang, dan batasan. | Wajib | Fungsional | AC-13-10 |
| FR-13-11 | Semua operasi kampanye dibatasi workspace dan dataset; kandidat/post dari workspace lain ditolak; Viewer hanya membaca; Analyst ke atas dapat mengubah; perubahan status dan penghapusan kampanye dicatat di audit log. | Wajib | Keamanan | AC-13-11 |

## 5. Alur pengguna

### 5.1 Alur utama

1. Analyst membuat kampanye dengan tujuan, tanggal, anggaran, mata uang, dan niche.
2. Menambahkan kandidat dari registry dan mengatur status outreach, catatan, ekspektasi, serta deliverable.
3. Setelah publikasi, menautkan post aktual dan mengisi/menghubungkan metrik kanonik.
4. Membuka ringkasan kampanye: total, CPE/CPV, ekspektasi vs aktual; mengekspor laporan kampanye melalui F-14.

### 5.2 Alur alternatif dan gagal

- Tidak ada post terukur → total interaksi/views, CPE, CPV N/A dengan alasan.
- Spend kosong → CPE/CPV N/A; total interaksi tetap tampil.
- Post URL tidak ditemukan → pengguna diberi pilihan menambah post via impor atau membatalkan; tidak ada post karangan dengan metrik nol.
- Kandidat ditolak → status Rejected; tetap tercatat untuk riwayat kampanye.

## 6. Data dan kontrak

- `Campaign`: `id`, `workspace_id`, `name`, `objective`, `start_date`, `end_date`, `budget_amount` (nullable), `currency`, `actual_spend_amount` (nullable), `target_niche`, `status` (`draft`/`active`/`completed`/`archived`), `created_by`, `created_at`.
- `CampaignProfile`: `id`, `campaign_id`, `profile_id`, `status` (enum 8 status), `notes`, `expected_metrics_json`, `created_at`, `updated_at`; unik `(campaign_id, profile_id)`.
- `CampaignDeliverable`: `id`, `campaign_profile_id`, `content_type`, `quantity`, `unit`, `due_date`, `status`.
- `CampaignPost`: `id`, `campaign_id`, `campaign_profile_id`, `post_id`, `linked_at`, `linked_by`; unik `(campaign_id, post_id)`.
- `CampaignCostSummary`: dihitung saat baca dari spend dan metrik post; tidak disimpan sebagai angka resmi. Bila disimpan untuk laporan, menyimpan input, formula, dan waktu.

Kontrak data mengikuti aturan kanonik di [PRD data & metrik §4–§6](../../01-prd/04-data-and-metric-requirements.md): nilai hilang atau tidak didukung disimpan sebagai `NULL` dengan status/alasan, nol terukur disimpan sebagai `0`, setiap rekaman membawa provenance, dan data demo tidak dicampur dengan data nyata. Implementasi wajib menetapkan skema, tipe, indeks, dan constraint yang mewujudkan aturan ini sebelum endpoint atau UI dianggap selesai.

## 7. Aturan bisnis dan formula

- Spend aktual: bila `actual_spend_amount` diisi, gunakan itu; bila kosong dan pengguna mengonfirmasi memakai anggaran, gunakan `budget_amount` dengan label “berdasarkan anggaran”; selain itu N/A.
- Total measured engagements = jumlah interaksi post kampanye yang dihitung dengan himpunan metrik kanonik yang sama (default likes+comments+shares+saves yang tersedia); cakupan dan post parsial dilaporkan.
- Mata uang tidak dikonversi otomatis; format uang mengikuti locale tampilan tetapi nilai disimpan dalam satuan minor/desimal aman.
- Semua persentase ekspektasi vs aktual memakai aturan denominator aman: ekspektasi 0/hilang → N/A.
- Menghapus kampanye tidak menghapus profil, post, atau metrik; hanya memutus tautan kampanye.

Setiap formula yang menghasilkan angka wajib menyimpan `formula_key`, versi, input, cakupan metrik, dan status hasil (`value`, `partial`, `not_available`). Pembulatan hanya dilakukan pada lapisan tampilan/ekspor; perhitungan memakai nilai penuh. Tidak ada `Infinity`, `NaN`, atau nilai pengganti untuk data yang hilang.

## 8. Keadaan UI, error, dan aksesibilitas

| Keadaan / aspek | Perilaku wajib |
|---|---|
| Loading | Skeleton daftar kandidat dan ringkasan. |
| Kosong | Kampanye tanpa kandidat: ajakan menambah kandidat dari registry; tanpa metrik: N/A dan panduan menautkan post. |
| Parsial | Badge post belum terukur, N/A beralasan, peringatan Post tanpa metrik saat menyelesaikan kampanye. |
| Error | Error saat menautkan post tidak mengubah data kampanye lain. |
| Aksesibilitas | Tabel kandidat/post berheader; status dan N/A disampaikan dengan teks; dialog konfirmasi dapat dioperasikan keyboard. |

Keadaan tanpa izin memakai pesan penolakan yang tidak membocorkan data. Semua status penting disampaikan dengan teks atau ikon, bukan warna saja.

## 9. Keamanan, privasi, dan kepatuhan

- Semua kandidat harus profil workspace yang sama; post harus berada di workspace dan (idealnya) profil kandidat yang ditautkan.
- Nilai anggaran dan catatan kampanye dianggap data bisnis sensitif: hanya anggota workspace yang dapat membacanya; tidak masuk log mentah.
- Ekspor laporan kampanye mengikuti otorisasi F-14.

Kontrol wajib mengikuti [protokol keamanan, privasi, dan kepatuhan](../../02-protocol/06-security-privacy-compliance-protocol.md), termasuk pemeriksaan otorisasi di server, isolasi workspace/dataset, dan larangan mencatat token atau data sensitif di log.

## 10. Observabilitas dan audit

- Audit event: `campaign.created`, `campaign.updated`, `campaign.status_changed`, `campaign.deleted`, `candidate.added`, `candidate.status_changed`, `campaign_post.linked`, `campaign_post.unlinked`.
- Log perhitungan kampanye: ID kampanye, jumlah post dihitung/dikecualikan, status CPE/CPV; tanpa nominal mentah di log publik.

Log dan audit event tidak boleh memuat token, payload mentah yang sensitif, atau data pribadi yang tidak diperlukan. ID korelasi (workspace, profil, pekerjaan, atau perhitungan) dipakai agar kejadian dapat ditelusuri.

## 11. Dependensi dan asumsi

- **Dependensi:** F-02, F-06, F-07, F-08, F-09, F-14 (untuk laporan kampanye).
- **Dibutuhkan oleh:** F-14 (perluasan laporan kampanye), F-20, ROI lanjutan.
- **Urutan bangun:** 17 dari 21. Fitur ini tidak boleh dimulai sebelum dependensi yang relevan berstatus `Selesai` dan pengguna memberi persetujuan eksplisit.
- **Asumsi dan keputusan terkait:**
  - Satu kampanye satu mata uang sudah cukup untuk baseline; multi-mata uang dapat menjadi perluasan dengan kurs eksplisit.
  - Metrik aktual kampanye berasal dari F-06 melalui impor/sinkron; fitur ini tidak mengambil metrik langsung dari API.
  - Laporan kampanye di F-14 ditambahkan setelah F-13 selesai; sebelum itu ringkasan dapat dilihat di UI.

## 12. Acceptance criteria

| ID | Given / When / Then | FR | Jenis | Rencana bukti |
|---|---|---|---|---|
| AC-13-01 | **Given** Analyst mengisi kampanye dengan tanggal selesai sebelum tanggal mulai, **when** menyimpan, **then** validasi menolak dengan pesan jelas; **when** valid, **then** kampanye tersimpan dengan mata uang dan tanggal yang benar. | FR-13-01 | Fungsional | E2E-13-01, AT-13-01 |
| AC-13-02 | **Given** profil workspace yang sama, **when** ditambahkan dua kali ke kampanye yang sama, **then** duplikat ditolak; **when** status diubah ke `Shortlisted`, **then** perubahan tersimpan dengan riwayat waktu dan aktor. | FR-13-02 | Fungsional | E2E-13-02, AT-13-02 |
| AC-13-03 | **Given** kandidat dengan deliverable 2 video dan 1 post aktual tertaut, **when** ringkasan kampanye dibuka, **then** tertulis 2 deliverable dijanjikan dan 1 post aktual, bukan disamakan. | FR-13-03 | Aturan bisnis | E2E-13-03, AT-13-03 |
| AC-13-04 | **Given** URL post milik workspace lain, **when** ditautkan, **then** ditolak tanpa membocorkan data; **given** post valid tanpa metrik, **then** tampil sebagai menunggu data dan tidak dihitung sebagai nol dalam total. | FR-13-04 | Data | E2E-13-03, AT-13-04 |
| AC-13-05 | **Given** dua post kampanye: satu dengan 100 interaksi dan satu tanpa metrik, **when** total dihitung, **then** total interaksi 100 dengan keterangan 1 post dihitung/1 dikecualikan; **given** tidak ada metrik valid, **then** total N/A. | FR-13-05 | Formula | E2E-13-04, AT-13-05 |
| AC-13-06 | **Given** spend 1.000.000 IDR dan total measured engagements 500, **when** CPE dihitung, **then** hasil 2.000 IDR per engagement; **given** total engagements 0 atau hilang, **then** CPE N/A dengan alasan; **given** spend kosong, **then** N/A. | FR-13-06 | Formula | E2E-13-04, AT-13-06 |
| AC-13-07 | **Given** ekspektasi 500 interaksi dan aktual 300 dari 2 post terukur, **when** perbandingan dibuka, **then** tertulis 300 vs 500 (−40%) dengan sumber aktual dan tanggal; **given** aktual belum ada, **then** N/A “data aktual belum tersedia”, bukan 0. | FR-13-07 | Data | E2E-13-05, AT-13-07 |
| AC-13-08 | **Given** kampanye IDR, **when** pengguna memasukkan spend USD, **then** validasi menolak dan menjelaskan bahwa kampanye hanya menerima IDR. | FR-13-08 | Aturan bisnis | E2E-13-06, AT-13-08 |
| AC-13-09 | **Given** kampanye dengan 2 post belum terukur, **when** pengguna menandai `Completed`, **then** konfirmasi menampilkan peringatan 2 post belum terukur; setelah dikonfirmasi status selesai dan laporan mencantumkan keterbatasan itu. | FR-13-09 | Aturan bisnis | E2E-13-05, AT-13-09 |
| AC-13-10 | **Given** kampanye dengan data lengkap sebagian, **when** laporan kampanye dibuat, **then** laporan memuat ringkasan, N/A beralasan, sumber/kesegaran, dan CPE/CPV sesuai definisi. | FR-13-10 | Fungsional | E2E-13-06, AT-13-10 |
| AC-13-11 | **Given** sesi Viewer, **when** mencoba menutup kampanye atau menghapusnya, **then** ditolak 403; **given** Analyst mengubah status kandidat, **then** audit event mencatat aktor, kampanye, kandidat, status lama/baru, dan waktu. | FR-13-11 | Keamanan | E2E-13-06, AT-13-11 |

Setiap `AC-13-nn` wajib memiliki uji otomatis `AT-13-nn` yang lulus saat implementasi dan, bila dirujuk, skenario E2E terkait. Kolom “Rencana bukti” adalah rencana verifikasi, bukan bukti yang sudah dijalankan.

## 13. Rencana uji end-to-end

| ID | Skenario | Data | Langkah | Hasil yang diharapkan | AC |
|---|---|---|---|---|---|
| E2E-13-01 | Buat kampanye dan validasi tanggal | Tanggal selesai < mulai; lalu valid | Isi formulir kampanye → simpan. | Input invalid ditolak; input valid tersimpan; mata uang tersimpan. | AC-13-01 |
| E2E-13-02 | Kandidat, status, duplikat | Dua profil registry | Tambah profil A dua kali; ubah status ke Shortlisted lalu Contacted. | Duplikat ditolak; status berubah dan tercatat; ringkasan kandidat per status benar. | AC-13-02 |
| E2E-13-03 | Deliverable dan post aktual | 2 deliverable, 1 post tertaut | Tambah deliverable; tautkan post dari registry; buka ringkasan. | Ringkasan memisahkan 2 deliverable dan 1 post aktual. | AC-13-03, AC-13-04 |
| E2E-13-04 | Total dan CPE/CPV aman | Spend 1.000.000; post 100 interaksi + 1 post tanpa metrik; total views 0 | Buka ringkasan kampanye. | Total interaksi 100 (1 dihitung/1 dikecualikan); CPE 10.000; CPV N/A karena views nol; spend kosong → CPE/CPV N/A. | AC-13-05, AC-13-06 |
| E2E-13-05 | Ekspektasi vs aktual dan penyelesaian | Ekspektasi 500, aktual 300; 1 post belum terukur | Buka perbandingan; tandai kampanye Completed. | Perbandingan −40% dengan sumber; peringatan 1 post belum terukur saat menyelesaikan; setelah selesai laporan mencantumkan keterbatasan. | AC-13-07, AC-13-09 |
| E2E-13-06 | Mata uang, laporan, RBAC | Kampanye IDR; Viewer | Coba masukkan spend USD; buat laporan kampanye; Viewer mencoba mengubah. | USD ditolak; laporan memuat definisi dan N/A; Viewer ditolak 403. | AC-13-08, AC-13-10, AC-13-11 |

Selain skenario di atas, setiap `AC-13-nn` wajib memiliki uji otomatis `AT-13-nn` yang mencakup jalur normal dan minimal satu jalur negatif yang relevan. Level uji (unit/integrasi/kontrak/E2E) ditetapkan saat implementasi dan dicatat di artefak bersama hasil eksekusinya. Skenario belum dijalankan pada baseline dokumentasi.

## 14. Kasus batas dan negatif wajib

- Kampanye tanpa anggaran dan tanpa spend → CPE/CPV N/A; pengguna tidak boleh dipaksa mengisi angka.
- Post kampanye memiliki metrik parsial → total memakai yang tersedia dengan label parsial dan cakupan.
- Post yang sama ditautkan ke dua kampanye diperbolehkan (kampanye berbeda), tetapi hanya sekali per kampanye.
- Profil kandidat diarsipkan/dihapus setelah ditautkan → kampanye tetap menampilkan riwayat dengan penanda profil tidak aktif/dihapus; data historis tidak berubah.
- Kampanye dengan tanggal di masa depan dan belum ada post → total N/A, bukan 0.

Kasus tambahan yang wajib diuji untuk semua fitur: akses lintas workspace, peran tanpa izin, ID yang tidak ada, input kosong, payload melebihi batas, kegagalan dependensi, percobaan ulang, dan data demo yang tidak boleh bercampur dengan data nyata.

## 15. Risiko dan pertanyaan terbuka

**Risiko:**

- Pengguna dapat menganggap CPE/CPV sebagai ROI; UI harus menjelaskan definisi dan bahwa biaya non-media yang tidak dimasukkan tidak tercakup.
- Ekspektasi pengguna bersifat subjektif dan tidak seragam metriknya; perlu validasi ekspektasi per metrik.
- Tanpa integrasi F-21, metrik post kampanye bergantung impor; alur impor harus mudah diakses dari kampanye.

**Pertanyaan terbuka:**

- Apakah spend aktual multi-baris (beberapa pengeluaran) diperlukan; baseline satu angka aktual per kampanye.

Pertanyaan terbuka yang menghambat implementasi wajib diselesaikan atau dijadikan asumsi tertulis di decision log sebelum fitur dimulai. Lihat juga [daftar pertanyaan terbuka](../../00-governance/assumptions-and-open-questions.md).

## 16. Di luar lingkup / ditunda

- Multi-mata uang dengan kurs, invoice/pembayaran, ROI konversi, dan shortlist dari discovery (F-20.

## 17. Audit dokumen

Audit baseline ini hanya memeriksa dokumen, bukan perilaku aplikasi.

- [x] Metadata dan bagian 1–17 lengkap; tidak ada placeholder.
- [x] 11 FR, 11 AC, dan 6 E2E bernomor urut; setiap FR memiliki AC; setiap AC memiliki rencana bukti otomatis `AT-13-nn` dan/atau E2E; setiap rujukan AC pada E2E valid.
- [x] Aturan data kanonik, provenance, missing vs nol, keamanan, dan keadaan UI tercantum.
- [x] Status dokumen dan implementasi konsisten dengan [STATUS.md](../../STATUS.md); seluruh tautan relatif valid.
- [x] Tidak ada klaim bahwa fitur sudah diimplementasikan atau diuji.

**Hasil:** Lulus audit dokumen baseline — lihat [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md) dan [laporan baseline](../../reports/000-dokumentasi-baseline-report.md). Status ini tidak menyatakan fitur aplikasi lulus audit atau siap dipakai.

Kembali ke [katalog fitur](../README.md) · [artefak fitur](artifact.md) · [status](../../STATUS.md).
