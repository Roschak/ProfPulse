# F-09 — Post & Content Analyzer

| Field | Nilai |
|---|---|
| ID | F-09 |
| Fase | MVP |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Sumber PRD | §5.5, §6.3, §10 (A09) |
| Dependensi | F-06, F-08 |
| Dibutuhkan oleh | F-10, F-12, F-13, F-14, F-19 |
| Urutan bangun | 8 |
| Terakhir diperbarui | 2026-12-22 |

Dokumen terkait: [katalog fitur](../README.md) · [status](../../STATUS.md) · [PRD data & metrik](../../01-prd/04-data-and-metric-requirements.md) · [protokol provenance & metrik](../../02-protocol/05-data-provenance-and-metric-protocol.md) · [glosarium](../../00-governance/glossary.md) · [decision log](../../00-governance/decision-log.md) · [PRD sumber](../../../ProfPulse_Master_Feature_PRD.md).

## 1. Tujuan dan hasil pengguna

**Tujuan.** Memberi pengguna tabel dan alat analisis tingkat konten: memfilter, mengurutkan, meranking post berdasarkan metrik atau ER, membandingkan jenis konten, menandai outlier, serta mengekspor hasil yang sama dengan konteks provenance. Fitur ini harus menahan godaan menyimpulkan sebab-akibat. Ia menunjukkan pola dan sampel; klaim tentang format atau waktu posting hanya boleh muncul bila data cukup, dan bahkan saat itu hanya sebagai observasi yang dapat ditinjau.

**Hasil yang diharapkan:**

- Pengguna dapat menemukan post berperforma tinggi/rendah untuk ditinjau lebih lanjut, dengan filter dan sampel yang jelas.
- Post tanpa metrik tidak hilang diam-diam dan tidak dianggap nol; alasan ketidakikutsertaan ranking terlihat.
- Ekspor tabel mempertahankan filter, urutan, nilai, status, dan provenance.

## 2. Lingkup

**Termasuk:**

- Tabel post: identitas, tanggal publish, caption bila tersedia, jenis konten, metrik, ER, sumber, waktu koleksi.
- Filter periode, profil, platform, jenis konten, kampanye/tag, sumber data, ketersediaan metrik; urutan; paginasi.
- Ranking top/bottom berdasarkan interaksi, ER, views, reach, atau metrik lain yang tersedia.
- Perbandingan jenis konten dan analisis hari/jam terbit bila sampel cukup.
- Outlier flag, daftar post dikecualikan, ekspor tabel terfilter.

**Tidak termasuk:**

- Mengambil data post dari API (F-21/F-15) atau mengimpor (F-04).
- Analisis sentimen caption, gambar, atau video; tidak ada AI di fitur ini.
- Rekomendasi “jam terbaik untuk posting” yang bersifat preskriptif.
- Mengubah atau menghapus post secara individual melalui tabel; koreksi lewat impor/snapshot.

## 3. Aktor, izin, dan matriks akses

| Aksi | Owner | Admin | Analyst | Viewer | Catatan |
|---|---|---|---|---|---|
| Melihat tabel, filter, ranking, analisis | Ya | Ya | Ya | Ya | Sesuai workspace/dataset. |
| Mengekspor tabel terfilter | Ya | Ya | Ya | Tidak | Analyst+; Viewer memakai laporan yang dibagikan. |
| Menyimpan tampilan/ranking | Ya | Ya | Ya | Tidak | Konfigurasi filter tersimpan. |

Izin di atas adalah syarat produk; penolakan wajib terjadi di server, bukan hanya dengan menyembunyikan kontrol UI.

## 4. Kebutuhan fungsional

Semua kebutuhan di bawah ini berprioritas **Wajib** untuk fase yang dinyatakan, kecuali bila sebuah kebutuhan secara eksplisit menyebut ketergantungan pada fitur lain. ID kebutuhan tidak boleh dipakai ulang untuk hal yang berbeda.

| ID | Kebutuhan | Prioritas | Jenis | AC |
|---|---|---|---|---|
| FR-09-01 | Tabel post menampilkan kolom: platform post ID/link, tanggal dan jam publish dalam zona waktu pengguna, caption/judul bila tersedia, jenis konten (`image`, `carousel`, `reel/short`, `video`, `text`, `live`, `other`), metrik yang tersedia (likes, comments, shares, saves, views, reach, impressions, watch time), ER bila tersedia, sumber data, dan `captured_at` terbaru. | Wajib | Fungsional | AC-09-01 |
| FR-09-02 | Pengguna dapat memfilter berdasarkan periode, profil, platform, jenis konten, tag kampanye, sumber data, dan ketersediaan metrik; filter digabung dengan AND dan ditampilkan sebagai chip aktif. Filter tersedia juga lewat query string yang dapat dibagikan di dalam workspace. | Wajib | Fungsional | AC-09-02 |
| FR-09-03 | Pengguna dapat mengurutkan tabel berdasarkan metrik atau ER secara naik/turun; nilai `N/A` selalu ditempatkan setelah nilai valid, bukan dianggap nol. Urutan seri ditentukan secara deterministik (mis. `published_at` terbaru lalu ID). | Wajib | Aturan bisnis | AC-09-03 |
| FR-09-04 | Ranking top/bottom dapat dibuat untuk metrik yang dipilih (interaksi, ER, views, reach, atau metrik tersedia lain dengan formula/versi yang ditampilkan) dan mempertahankan filter aktif. Setiap ranking menampilkan jumlah post yang dapat diranking, yang dikecualikan, dasar perhitungan, dan periode. | Wajib | Fungsional | AC-09-04 |
| FR-09-05 | Perbandingan jenis konten menampilkan untuk tiap jenis: jumlah post, jumlah post dengan metrik valid, rata-rata dan median interaksi/ER, serta cakupan metrik; jenis tanpa data tidak ditampilkan sebagai nol dan tidak diberi peringkat jika sampel tidak cukup. | Wajib | Data | AC-09-05 |
| FR-09-06 | Outlier ditandai dengan metode yang dinyatakan di UI (baseline: nilai di atas Q3 + 1,5×IQR atau di bawah Q1 − 1,5×IQR untuk metrik terpilih, minimal 8 post valid); daftar post outlier dapat dilihat, tetapi outlier tidak dihapus dari total, rata-rata, atau median. | Wajib | Data | AC-09-06 |
| FR-09-07 | Analisis hari/jam terbit hanya ditampilkan bila data timestamp lengkap untuk minimal 28 hari berbeda dan setiap bucket yang dibandingkan memiliki minimal 5 post; bila kurang, UI menyatakan data belum cukup dan tidak menampilkan “waktu terbaik”. Hasilnya berupa observasi pola dengan jumlah sampel, bukan klaim sebab-akibat. | Wajib | Aturan bisnis | AC-09-07 |
| FR-09-08 | Post tanpa metrik yang diminta tetap muncul di tabel dengan nilai N/A dan alasan, tetapi dikecualikan dari ranking metrik tersebut dan tercantum di daftar pengecualian. Post tanpa caption menampilkan `Tidak tersedia`, bukan string kosong tanpa penjelasan. | Wajib | Data | AC-09-08 |
| FR-09-09 | Analyst ke atas dapat mengekspor tabel terfilter sesuai urutan dan filter aktif ke CSV/XLSX melalui mesin ekspor F-14; file memuat kolom provenance, status nilai dan alasan, tanggal, versi formula ER, serta label demo bila data demo. Ekspor tidak boleh membuang filter atau mengubah urutan diam-diam. | Wajib | Fungsional | AC-09-09 |
| FR-09-10 | Semua tampilan dan ekspor dibatasi pada workspace dan dataset terpilih; Viewer tidak dapat mengekspor atau menyimpan tampilan; percobaan langsung ditolak di server. Data demo diberi label pada tabel, ranking, dan file ekspor. | Wajib | Keamanan | AC-09-10 |
| FR-09-11 | Tabel mendukung keadaan loading, kosong, error, dan data besar dengan paginasi/virtualisasi; header dapat dibaca screen reader, sort diumumkan, dan angka yang ditampilkan konsisten dengan F-08/F-10. | Wajib | Aksesibilitas | AC-09-11 |

## 5. Alur pengguna

### 5.1 Alur utama

1. Pengguna membuka Post Analyzer dari profil atau menu; filter default 30 hari untuk profil tersebut.
2. Menerapkan filter/urutan; tabel memuat baris dengan metrik, status, sumber, dan tautan detail post.
3. Pengguna membuka ranking atau perbandingan jenis konten; sistem menghitung melalui mesin F-06/F-08 dan menampilkan pengecualian.
4. Pengguna mengekspor tabel terfilter atau menyimpan tampilan untuk dipakai di laporan.

### 5.2 Alur alternatif dan gagal

- Tidak ada post dalam filter → keadaan kosong dengan saran memperluas periode/filter.
- Metrik ranking tidak tersedia untuk semua post → ranking tetap atas yang valid, pengecualian dilaporkan.
- Sampel waktu tidak cukup → pesan “data belum cukup”, tanpa rekomendasi.
- Ekspor gagal → tidak ada file sebagian; pengguna dapat mencoba lagi.

## 6. Data dan kontrak

- Read model `PostRow`: `post_id`, `profile_id`, `platform`, `platform_post_id`, `url`, `published_at`, `content_type`, `caption_available`/`caption`, `metrics` (nilai/status/alasan per metrik), `er_result` (dari F-08, termasuk versi/cakupan), `source_summary`, `latest_captured_at`, `quality_flags[]`, `dataset`.
- Tidak menyimpan salinan angka yang dapat menyimpang; `PostRow` dibentuk dari F-06 + F-08 saat dibaca/di-cache dengan invalidasi.

Kontrak data mengikuti aturan kanonik di [PRD data & metrik §4–§6](../../01-prd/04-data-and-metric-requirements.md): nilai hilang atau tidak didukung disimpan sebagai `NULL` dengan status/alasan, nol terukur disimpan sebagai `0`, setiap rekaman membawa provenance, dan data demo tidak dicampur dengan data nyata. Implementasi wajib menetapkan skema, tipe, indeks, dan constraint yang mewujudkan aturan ini sebelum endpoint atau UI dianggap selesai.

## 7. Aturan bisnis dan formula

- “Jumlah post” untuk filter periode dihitung berdasarkan `published_at` dalam periode `[start, end)` setelah konversi zona waktu.
- Ranking berdasarkan interaksi memakai aturan numerator F-08; post dengan interaksi parsial boleh diranking tetapi diberi tanda parsial dan cakupannya ditampilkan; ranking yang mencampur cakupan berbeda tanpa peringatan diblokir.
- Tidak boleh ada teks “post ini viral karena…”, “format terbaik adalah…”, atau “waktu terbaik adalah…” tanpa kualifikasi observasi dan kecukupan sampel.
- Ambang 28 hari dan 5 post per bucket adalah default MVP dan dapat dikonfigurasi; perubahan ambang tidak boleh dilakukan diam-diam.

Setiap formula yang menghasilkan angka wajib menyimpan `formula_key`, versi, input, cakupan metrik, dan status hasil (`value`, `partial`, `not_available`). Pembulatan hanya dilakukan pada lapisan tampilan/ekspor; perhitungan memakai nilai penuh. Tidak ada `Infinity`, `NaN`, atau nilai pengganti untuk data yang hilang.

## 8. Keadaan UI, error, dan aksesibilitas

| Keadaan / aspek | Perilaku wajib |
|---|---|
| Loading | Skeleton baris; header dan filter tetap terlihat. |
| Kosong | Tidak ada post yang cocok; tombol reset filter. |
| Parsial | Sel N/A dengan teks alasan; badge parsial pada ER; panel pengecualian ranking. |
| Error | Pesan error per bagian; filter tetap dipertahankan. |
| Aksesibilitas | Tabel semantik dengan caption/header, tombol sort berlabel, panel pengecualian dapat difokuskan; grafik/ringkasan punya teks alternatif. |

Keadaan tanpa izin memakai pesan penolakan yang tidak membocorkan data. Semua status penting disampaikan dengan teks atau ikon, bukan warna saja.

## 9. Keamanan, privasi, dan kepatuhan

- Pemeriksaan workspace dan dataset pada setiap query post dan ekspor.
- Caption ditampilkan sebagai teks yang di-escape; tautan keluar memakai rel yang aman.
- Ekspor memakai perlindungan formula injection dan tautan unduhan berizin.

Kontrol wajib mengikuti [protokol keamanan, privasi, dan kepatuhan](../../02-protocol/06-security-privacy-compliance-protocol.md), termasuk pemeriksaan otorisasi di server, isolasi workspace/dataset, dan larangan mencatat token atau data sensitif di log.

## 10. Observabilitas dan audit

- Log query lambat tanpa isi caption; audit event `posts.exported`, `posts.view_saved`, `ranking.blocked_for_incomparable_coverage`.

Log dan audit event tidak boleh memuat token, payload mentah yang sensitif, atau data pribadi yang tidak diperlukan. ID korelasi (workspace, profil, pekerjaan, atau perhitungan) dipakai agar kejadian dapat ditelusuri.

## 11. Dependensi dan asumsi

- **Dependensi:** F-06, F-08.
- **Dibutuhkan oleh:** F-10, F-12, F-13, F-14, F-19.
- **Urutan bangun:** 8 dari 21. Fitur ini tidak boleh dimulai sebelum dependensi yang relevan berstatus `Selesai` dan pengguna memberi persetujuan eksplisit.
- **Asumsi dan keputusan terkait:**
  - Caption hanya ditampilkan bila tersedia dari sumber yang diizinkan atau diimpor pengguna; ketiadaannya bukan error.
  - Metode outlier IQR dengan minimal 8 post valid adalah baseline; metode lain harus dinyatakan dan diuji.
  - Kampanye/tag filter memakai tag profil dari F-02 dan keanggotaan kampanye dari F-13 bila tersedia.

## 12. Acceptance criteria

| ID | Given / When / Then | FR | Jenis | Rencana bukti |
|---|---|---|---|---|
| AC-09-01 | **Given** post dengan metrik lengkap dan satu post tanpa saves, **when** tabel dibuka, **then** kolom yang diminta tampil; sel saves post kedua menampilkan `N/A — tidak didukung/tidak tersedia` dengan alasannya, bukan 0; waktu ditampilkan dengan zona waktu yang dinyatakan. | FR-09-01 | Fungsional | E2E-09-01, AT-09-01 |
| AC-09-02 | **Given** 50 post dari 2 profil dan 3 jenis konten, **when** pengguna memilih profil A, jenis `video`, periode 30 hari, dan sumber `user_import`, **then** hanya post yang cocok tampil, chip filter terlihat, dan memuat ulang URL mempertahankan filter yang sama. | FR-09-02 | Fungsional | E2E-09-01, AT-09-02 |
| AC-09-03 | **Given** tiga post dengan likes 50, `N/A`, dan 10, **when** diurutkan menurun berdasarkan likes, **then** urutannya 50, 10, N/A; **when** menaik, 10, 50, N/A; hasil sama pada permintaan berikutnya. | FR-09-03 | Aturan bisnis | E2E-09-02, AT-09-03 |
| AC-09-04 | **Given** 20 post terfilter dengan 4 post tanpa metrik interaksi, **when** ranking Top 5 berdasarkan interaksi dibuat, **then** 5 post teratas tampil, tertulis 16 dapat diranking/4 dikecualikan, dan daftar post dikecualikan dapat dibuka. | FR-09-04 | Fungsional | E2E-09-03, AT-09-04 |
| AC-09-05 | **Given** 10 video dan 2 image dengan interaksi valid, **when** perbandingan jenis konten dibuka, **then** kedua jenis tampil dengan n=10 dan n=2, median dan rata-rata masing-masing, dan peringatan sampel kecil untuk image. | FR-09-05 | Data | E2E-09-04, AT-09-05 |
| AC-09-06 | **Given** 12 post dengan satu nilai ekstrem, **when** analisis outlier dijalankan, **then** post ekstrem ditandai dengan metode dan ambang yang terlihat, total dan median tetap memasukkannya, dan pengguna dapat memfilter untuk menampilkan/menyembunyikan tanda. | FR-09-06 | Data | E2E-09-04, AT-09-06 |
| AC-09-07 | **Given** 10 post tersebar dalam 7 hari, **when** pengguna membuka analisis waktu, **then** sistem menampilkan pesan data belum cukup (bukan rekomendasi jam); **given** 40 post memenuhi ambang, **then** pola ditampilkan dengan n per bucket dan catatan “bukan bukti sebab-akibat”. | FR-09-07 | Aturan bisnis | E2E-09-04, AT-09-07 |
| AC-09-08 | **Given** 5 post tanpa likes, **when** pengguna membuat ranking berdasarkan likes, **then** kelima post tidak muncul di peringkat, tercantum di daftar dikecualikan dengan alasan, dan tetap dapat dicari di tabel. | FR-09-08 | Data | E2E-09-01, AT-09-08 |
| AC-09-09 | **Given** tabel terfilter dan terurut dengan 12 baris, **when** pengguna mengekspor, **then** file berisi 12 baris dalam urutan yang sama, kolom sumber/waktu/status/alasan/versi formula ada, dan sel teks berbahaya ter-escape. | FR-09-09 | Fungsional | E2E-09-05, AT-09-09 |
| AC-09-10 | **Given** sesi Viewer atau pengguna workspace lain, **when** mencoba ekspor/simpan atau mengakses post dengan ID workspace lain, **then** aksi ditolak tanpa data terkirim; **given** data demo, **then** label `demo` tampil di UI dan file. | FR-09-10 | Keamanan | E2E-09-05, AT-09-10 |
| AC-09-11 | **Given** 5.000 post dalam filter, **when** tabel dibuka dan diurutkan dengan keyboard, **then** hanya halaman yang diperlukan dimuat, fokus dan arah urutan terbaca, dan nilai ER pada baris yang sama identik dengan kalkulator untuk konfigurasi setara. | FR-09-11 | Aksesibilitas | AT-09-11 |

Setiap `AC-09-nn` wajib memiliki uji otomatis `AT-09-nn` yang lulus saat implementasi dan, bila dirujuk, skenario E2E terkait. Kolom “Rencana bukti” adalah rencana verifikasi, bukan bukti yang sudah dijalankan.

## 13. Rencana uji end-to-end

| ID | Skenario | Data | Langkah | Hasil yang diharapkan | AC |
|---|---|---|---|---|---|
| E2E-09-01 | Tabel, sel N/A, dan filter | Post lintas platform dengan saves missing dan caption kosong | Buka tabel → terapkan filter → periksa sel → muat ulang URL. | Filter bertahan; sel N/A beralasan; caption kosong bertuliskan Tidak tersedia; tidak ada 0 palsu. | AC-09-01, AC-09-02, AC-09-08 |
| E2E-09-02 | Sorting aman N/A | likes 50, N/A, 10 | Urutkan menurun lalu menaik. | N/A selalu di akhir; seri diurutkan deterministik. | AC-09-03 |
| E2E-09-03 | Ranking dan pengecualian | 20 post, 4 tanpa interaksi | Buat ranking Top 5 interaksi. | Top 5 valid, 16 dapat diranking/4 dikecualikan, daftar pengecualian tersedia. | AC-09-04 |
| E2E-09-04 | Jenis konten, outlier, waktu | 10 video, 2 image, satu outlier; 10 post 7 hari | Buka perbandingan jenis konten, outlier, dan analisis waktu. | n dan median/mean tampil; outlier ditandai tanpa dihapus; analisis waktu menyatakan data belum cukup. | AC-09-05, AC-09-06, AC-09-07 |
| E2E-09-05 | Ekspor terfilter | 12 baris terfilter dan terurut | Ekspor CSV/XLSX → buka file. | 12 baris dengan urutan/filter sama; provenance, status, alasan, versi formula, label demo ada; formula injection ter-escape. | AC-09-09, AC-09-10 |

Selain skenario di atas, setiap `AC-09-nn` wajib memiliki uji otomatis `AT-09-nn` yang mencakup jalur normal dan minimal satu jalur negatif yang relevan. Level uji (unit/integrasi/kontrak/E2E) ditetapkan saat implementasi dan dicatat di artefak bersama hasil eksekusinya. Skenario belum dijalankan pada baseline dokumentasi.

## 14. Kasus batas dan negatif wajib

- Post dengan `published_at` hilang tidak dapat masuk filter periode berbasis tanggal; harus dikecualikan dengan alasan, bukan diberi tanggal karangan.
- Satu post dengan semua metrik N/A tetap tampil di tabel, tetapi tidak masuk ranking metrik apa pun.
- Nilai metrik sangat besar atau nol harus diurutkan dan ditampilkan dengan benar tanpa overflow.
- Filter tag kampanye yang profilnya sudah dihapus tag-nya harus menghasilkan hasil kosong yang dapat dijelaskan.
- Outlier yang dihitung dari < 8 post valid tidak ditandai; UI menjelaskan minimal sampel.

Kasus tambahan yang wajib diuji untuk semua fitur: akses lintas workspace, peran tanpa izin, ID yang tidak ada, input kosong, payload melebihi batas, kegagalan dependensi, percobaan ulang, dan data demo yang tidak boleh bercampur dengan data nyata.

## 15. Risiko dan pertanyaan terbuka

**Risiko:**

- Ambang analisis waktu (28 hari/5 post per bucket) dapat menolak data yang oleh pengguna dianggap cukup; ambang dapat dikonfigurasi dan dijelaskan.
- Caption berpotensi memuat data pribadi atau tautan berbahaya; harus di-escape dan tidak dieksekusi.
- Filter kampanye bergantung F-13 yang belum ada di MVP; sebelum F-13, filter hanya menampilkan tag profil.

**Pertanyaan terbuka:**

- Definisi resmi jenis konten per platform (reel/short/video) dipetakan di F-21; untuk impor, enum kanonik dipakai.

Pertanyaan terbuka yang menghambat implementasi wajib diselesaikan atau dijadikan asumsi tertulis di decision log sebelum fitur dimulai. Lihat juga [daftar pertanyaan terbuka](../../00-governance/assumptions-and-open-questions.md).

## 16. Di luar lingkup / ditunda

- Analisis teks/gambar/video, rekomendasi format preskriptif, dan perbandingan jam lintas zona waktu lanjuta.

## 17. Audit dokumen

Audit baseline ini hanya memeriksa dokumen, bukan perilaku aplikasi.

- [x] Metadata dan bagian 1–17 lengkap; tidak ada placeholder.
- [x] 11 FR, 11 AC, dan 5 E2E bernomor urut; setiap FR memiliki AC; setiap AC memiliki rencana bukti otomatis `AT-09-nn` dan/atau E2E; setiap rujukan AC pada E2E valid.
- [x] Aturan data kanonik, provenance, missing vs nol, keamanan, dan keadaan UI tercantum.
- [x] Status dokumen dan implementasi konsisten dengan [STATUS.md](../../STATUS.md); seluruh tautan relatif valid.
- [x] Tidak ada klaim bahwa fitur sudah diimplementasikan atau diuji.

**Hasil:** Lulus audit dokumen baseline — lihat [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md) dan [laporan baseline](../../reports/000-dokumentasi-baseline-report.md). Status ini tidak menyatakan fitur aplikasi lulus audit atau siap dipakai.

Kembali ke [katalog fitur](../README.md) · [artefak fitur](artifact.md) · [status](../../STATUS.md).
