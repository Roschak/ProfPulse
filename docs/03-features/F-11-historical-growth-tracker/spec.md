# F-11 — Historical Growth Tracker

| Field | Nilai |
|---|---|
| ID | F-11 |
| Fase | MVP |
| Status dokumen | Lulus audit dokumen |
| Status implementasi | Belum dimulai |
| Sumber PRD | §5.6, §6.3, §2, §10 (A08) |
| Dependensi | F-06 (dan F-02) |
| Dibutuhkan oleh | F-10, F-12, F-14, F-16, F-18, F-19 |
| Urutan bangun | 9 |
| Terakhir diperbarui | 2026-12-22 |

Dokumen terkait: [katalog fitur](../README.md) · [status](../../STATUS.md) · [PRD data & metrik](../../01-prd/04-data-and-metric-requirements.md) · [protokol provenance & metrik](../../02-protocol/05-data-provenance-and-metric-protocol.md) · [glosarium](../../00-governance/glossary.md) · [decision log](../../00-governance/decision-log.md) · [PRD sumber](../../../ProfPulse_Master_Feature_PRD.md).

## 1. Tujuan dan hasil pengguna

**Tujuan.** Mencatat dan menampilkan perubahan followers/subscribers (dan metrik profil lain yang tersedia) dari waktu ke waktu berdasarkan snapshot bertanggal. Fitur ini menjawab pertanyaan “apakah tumbuh, seberapa cepat, dan apakah melambat” tanpa mengarang riwayat yang tidak pernah dikumpulkan. Semua histori berasal dari snapshot F-06 yang dibuat oleh impor, sinkronisasi, atau entri manual bertanggal. Pengguna dapat melihat titik data, sumbernya, dan keterbatasan sebelum menarik kesimpulan.

**Hasil yang diharapkan:**

- Pengguna dapat melihat daftar snapshot, menambah snapshot manual, dan menghitung growth absolut/persen dengan aman.
- Tren hanya menampilkan titik nyata; celah data terlihat sebagai celah, bukan garis yang dikarang.
- Perbandingan periode dan percepatan/kelambatan dinyatakan sebagai observasi dengan jumlah sampel.

## 2. Lingkup

**Termasuk:**

- Daftar snapshot profil dengan waktu, nilai, sumber, dataset, dan aksi tambah snapshot manual.
- Grafik tren harian/mingguan/bulanan berdasarkan bucket waktu yang dipilih, dengan tabel alternatif.
- Growth absolut dan persentase antar-snapshot, perbandingan dua periode, dan indikasi percepatan/kelambatan.
- Keadaan N/A untuk nilai sebelumnya nol/hilang dan penjelasan alasannya.

**Tidak termasuk:**

- Mengambil snapshot otomatis dari API (F-15/F-21) dan impor massal (F-04).
- Merekonstruksi data sebelum snapshot pertama atau menginterpolasi titik yang tidak ada.
- Peramalan (forecasting) pertumbuhan.
- Snapshot metrik post; fitur ini fokus pada metrik tingkat profil.

## 3. Aktor, izin, dan matriks akses

| Aksi | Owner | Admin | Analyst | Viewer | Catatan |
|---|---|---|---|---|---|
| Melihat histori dan grafik | Ya | Ya | Ya | Ya | Sesuai workspace/dataset. |
| Menambah snapshot manual | Ya | Ya | Ya | Tidak | Tercatat sebagai `user_import`. |
| Menghapus snapshot | Tidak tersedia lewat UI | Tidak | Tidak | Tidak | Koreksi lewat snapshot pengganti; penghapusan hanya bersama profil/workspace. |

Izin di atas adalah syarat produk; penolakan wajib terjadi di server, bukan hanya dengan menyembunyikan kontrol UI.

## 4. Kebutuhan fungsional

Semua kebutuhan di bawah ini berprioritas **Wajib** untuk fase yang dinyatakan, kecuali bila sebuah kebutuhan secara eksplisit menyebut ketergantungan pada fitur lain. ID kebutuhan tidak boleh dipakai ulang untuk hal yang berbeda.

| ID | Kebutuhan | Prioritas | Jenis | AC |
|---|---|---|---|---|
| FR-11-01 | Halaman histori menampilkan daftar snapshot followers/subscribers untuk profil dan dataset terpilih, terurut waktu, dengan nilai, `captured_at`, `collected_at`, sumber, kualitas, dan penanda bila berasal dari impor/manual; snapshot yang digantikan tetap terlihat atau dapat ditampilkan lewat opsi histori. | Wajib | Fungsional | AC-11-01 |
| FR-11-02 | Analyst ke atas dapat menambah snapshot manual dengan `collected_at` (tanggal/waktu yang dapat berupa masa lalu), nilai followers bulat ≥ 0, dan catatan sumber; data disimpan dengan `source_type=user_import`, `quality_status=imported_unverified`. Snapshot dengan nilai negatif, kosong, atau waktu tidak valid ditolak. | Wajib | Fungsional | AC-11-02 |
| FR-11-03 | Growth absolut = `nilai_sekarang − nilai_sebelumnya`; Growth (%) = `(nilai_sekarang − nilai_sebelumnya) / nilai_sebelumnya × 100`. Bila nilai sebelumnya nol atau hilang, persentase `N/A` dengan alasan; bila nilai sekarang hilang, keduanya `N/A`; tidak pernah ada penurunan palsu 100%. | Wajib | Formula | AC-11-03 |
| FR-11-04 | Grafik tren menyediakan pilihan bucket harian, mingguan, dan bulanan. Nilai per bucket adalah snapshot terakhir yang tersedia di bucket tersebut (atau aturan agregasi yang dinyatakan); bucket tanpa snapshot tidak diisi nilai karangan dan ditampilkan sebagai celah. Grafik selalu disertai tabel data dan jumlah titik. | Wajib | Data | AC-11-04 |
| FR-11-05 | Grafik tidak menampilkan titik sebelum snapshot pertama yang sah. Snapshot hasil impor historis diberi label impor, dan UI menyatakan bahwa riwayat sebelum titik pertama tidak diketahui, bukan nol. | Wajib | Data | AC-11-05 |
| FR-11-06 | Pengguna dapat membandingkan dua periode dengan panjang sama (mis. 30 hari terakhir vs 30 hari sebelumnya) untuk growth absolut dan persen; periode ditampilkan eksplisit, dan snapshot yang tersedia di tiap periode dilaporkan. Bila periode tidak sama panjang atau data tidak cukup, UI memberi peringatan dan tidak menyajikan perbandingan sebagai setara. | Wajib | Aturan bisnis | AC-11-06 |
| FR-11-07 | Indikasi percepatan/kelambatan hanya ditampilkan bila tersedia minimal tiga snapshot dan dua interval berjarak sama; sistem menghitung perubahan laju growth (poin persentase) antar-interval dan melabelinya sebagai observasi, bukan prediksi atau sebab. Bila syarat tidak terpenuhi, tampilkan “data belum cukup”. | Wajib | Formula | AC-11-07 |
| FR-11-08 | Halaman histori hanya memakai snapshot dalam workspace dan dataset terpilih; dataset demo dipisahkan dari data nyata dan tidak dihitung dalam satu tren gabungan. Viewer hanya membaca; Analyst ke atas dapat menambah snapshot manual. | Wajib | Keamanan | AC-11-08 |
| FR-11-09 | Halaman histori memiliki keadaan loading, kosong, satu titik, error, dan data demo; tabel dan grafik memiliki label sumbu/satuan, celah data dijelaskan, dan seluruh kontrol (bucket, periode, tabel) dapat dioperasikan keyboard. | Wajib | Aksesibilitas | AC-11-09 |

## 5. Alur pengguna

### 5.1 Alur utama

1. Pengguna membuka tab Histori pada profil; default bucket mingguan dan rentang 90 hari.
2. Sistem menampilkan daftar snapshot dan grafik titik nyata; pengguna dapat beralih ke tabel.
3. Pengguna membandingkan dua periode atau membuka indikasi percepatan/kelambatan.
4. Analyst menambah snapshot manual bila perlu; grafik dan growth dihitung ulang.

### 5.2 Alur alternatif dan gagal

- Belum ada snapshot → keadaan kosong dengan tautan impor/demo/tambah manual.
- Hanya satu snapshot → nilai/tanggal tampil; growth dan tren N/A dengan alasan.
- Nilai sebelumnya nol → growth absolut ada, persen N/A.
- Data stale → tetap tampil dengan label stale.

## 6. Data dan kontrak

- Membaca `ProfileMetricSnapshot` dari F-06 dengan `metric_key=followers_total` dan dataset terpilih; tidak ada tabel histori terpisah.
- `SnapshotCreateInput`: `profile_id`, `collected_at`, `followers_total`, `source_note`, `dataset` (`real`; demo tidak lewat input manual).
- Hasil growth tidak disimpan sebagai metrik resmi; bila disimpan untuk laporan, membawa input snapshot ID dan versi rumus `growth@1`.

Kontrak data mengikuti aturan kanonik di [PRD data & metrik §4–§6](../../01-prd/04-data-and-metric-requirements.md): nilai hilang atau tidak didukung disimpan sebagai `NULL` dengan status/alasan, nol terukur disimpan sebagai `0`, setiap rekaman membawa provenance, dan data demo tidak dicampur dengan data nyata. Implementasi wajib menetapkan skema, tipe, indeks, dan constraint yang mewujudkan aturan ini sebelum endpoint atau UI dianggap selesai.

## 7. Aturan bisnis dan formula

- Bucket mingguan mulai hari Senin 00:00 dan bulanan kalender dalam zona waktu workspace; label bucket menampilkan rentang tanggal lokal dan konversi ke UTC untuk query.
- “Nilai bucket = snapshot terakhir dalam bucket” dipilih agar tidak mengarang nilai yang tidak ada; bila beberapa snapshot dalam bucket, hanya yang terakhir yang menjadi titik grafik, tetapi semua tetap di daftar.
- Membandingkan growth lintas periode yang panjangnya berbeda dilarang untuk klaim setara; growth absolut tetap boleh ditampilkan dengan label panjang periode.
- Snapshot manual bertanggal masa depan ditolak; bertanggal masa lalu diterima sebagai data impor dan diberi label.

Setiap formula yang menghasilkan angka wajib menyimpan `formula_key`, versi, input, cakupan metrik, dan status hasil (`value`, `partial`, `not_available`). Pembulatan hanya dilakukan pada lapisan tampilan/ekspor; perhitungan memakai nilai penuh. Tidak ada `Infinity`, `NaN`, atau nilai pengganti untuk data yang hilang.

## 8. Keadaan UI, error, dan aksesibilitas

| Keadaan / aspek | Perilaku wajib |
|---|---|
| Loading | Skeleton grafik/tabel; ringkasan growth tidak menampilkan angka sementara. |
| Kosong | Panduan menambah snapshot lewat impor, sinkron (bila ada), atau entri manual. |
| Satu titik / celah | Titik nyata tetap tampil; garis tidak dibuat untuk bucket tanpa data; celah dijelaskan. |
| Error | Pesan error dan coba lagi; data snapshot yang sudah dimuat tetap tampil. |
| Aksesibilitas | Grafik punya tabel alternatif; bucket dan rentang berlabel; status growth tidak hanya warna. |

Keadaan tanpa izin memakai pesan penolakan yang tidak membocorkan data. Semua status penting disampaikan dengan teks atau ikon, bukan warna saja.

## 9. Keamanan, privasi, dan kepatuhan

- Hanya snapshot milik profil workspace dan dataset yang dipilih yang dibaca.
- Input manual memeriksa role Analyst+ dan kepemilikan profil.
- Tidak ada operasi hapus snapshot individual dari UI; koreksi membuat rekaman baru.

Kontrol wajib mengikuti [protokol keamanan, privasi, dan kepatuhan](../../02-protocol/06-security-privacy-compliance-protocol.md), termasuk pemeriksaan otorisasi di server, isolasi workspace/dataset, dan larangan mencatat token atau data sensitif di log.

## 10. Observabilitas dan audit

- Audit event: `snapshot.manual_created`, `growth.comparison_viewed` (opsional, tanpa data pribadi).
- Log error agregasi dengan ID profil dan jumlah titik, tanpa nilai mentah.

Log dan audit event tidak boleh memuat token, payload mentah yang sensitif, atau data pribadi yang tidak diperlukan. ID korelasi (workspace, profil, pekerjaan, atau perhitungan) dipakai agar kejadian dapat ditelusuri.

## 11. Dependensi dan asumsi

- **Dependensi:** F-06 (dan F-02).
- **Dibutuhkan oleh:** F-10, F-12, F-14, F-16, F-18, F-19.
- **Urutan bangun:** 9 dari 21. Fitur ini tidak boleh dimulai sebelum dependensi yang relevan berstatus `Selesai` dan pengguna memberi persetujuan eksplisit.
- **Asumsi dan keputusan terkait:**
  - Fitur ini fokus pada followers_total; dukungan metrik profil lain (mis. posts_total) mengikuti katalog F-06 dan dapat ditambahkan tanpa mengubah aturan growth.
  - Sinkronisasi otomatis belum ada di MVP; snapshot berasal dari impor, demo, atau entri manual.

## 12. Acceptance criteria

| ID | Given / When / Then | FR | Jenis | Rencana bukti |
|---|---|---|---|---|
| AC-11-01 | **Given** profil memiliki 8 snapshot dari impor dan sinkron, **when** halaman histori dibuka, **then** kedelapan snapshot tampil dengan waktu dan sumbernya; snapshot yang digantikan tidak hilang dari daftar. | FR-11-01 | Fungsional | E2E-11-02, AT-11-01 |
| AC-11-02 | **Given** Analyst mengisi snapshot `collected_at=2025-12-01T00:00:00Z`, followers 12500, sumber “catatan tim”, **when** disimpan, **then** snapshot muncul dengan label impor dan nilai 12500; **when** nilai -5 dikirim, **then** ditolak dengan pesan validasi. | FR-11-02 | Fungsional | E2E-11-01, AT-11-02 |
| AC-11-03 | **Given** snapshot sebelumnya 0 dan sekarang 100, **when** growth dihitung, **then** absolut 100, persen N/A dengan alasan `previous_value_zero`; **given** sebelumnya 100 dan sekarang hilang, **then** keduanya N/A dengan alasan `current_value_missing`. | FR-11-03 | Formula | E2E-11-01, AT-11-03 |
| AC-11-04 | **Given** snapshot hanya pada 1, 8, dan 29 Januari, **when** tren harian ditampilkan, **then** hanya tiga tanggal memiliki titik; tanggal lain bukan nol dan tidak diinterpolasi sebagai data; tabel menampilkan ketiga titik. | FR-11-04 | Data | E2E-11-02, AT-11-04 |
| AC-11-05 | **Given** snapshot pertama bertanggal 1 Maret hasil impor, **when** rentang grafik dimulai Januari, **then** tidak ada titik/garis untuk Januari–Februari dan catatan “tidak ada data sebelum 1 Maret” tampil. | FR-11-05 | Data | E2E-11-03, AT-11-05 |
| AC-11-06 | **Given** data 60 hari, **when** pengguna memilih 30 hari vs 30 hari sebelumnya, **then** kedua periode, nilai awal/akhir, growth, dan jumlah snapshot tampil; **when** memilih 45 vs 30 hari, **then** peringatan periode tidak sebanding muncul. | FR-11-06 | Aturan bisnis | E2E-11-04, AT-11-06 |
| AC-11-07 | **Given** tiga snapshot dengan growth 5% lalu 2% pada interval sama, **when** dianalisis, **then** UI menampilkan “melambat: laju turun 3 poin persentase” dengan label observasi; **given** hanya dua snapshot, **then** pesan data belum cukup. | FR-11-07 | Formula | E2E-11-04, AT-11-07 |
| AC-11-08 | **Given** workspace memiliki snapshot demo dan impor untuk profil berbeda, **when** tren diminta tanpa dataset, **then** data dipisah/ditolak sebagai satu tren; **given** sesi Viewer, **when** memanggil endpoint tambah snapshot, **then** ditolak 403. | FR-11-08 | Keamanan | E2E-11-05, AT-11-08 |
| AC-11-09 | **Given** satu snapshot, **when** halaman dibuka, **then** tidak ada garis tren dan pesan minimal dua snapshot tampil; **given** navigasi keyboard, **then** pemilih bucket/periode dan tabel data dapat difokuskan dan dibaca. | FR-11-09 | Aksesibilitas | AT-11-09 |

Setiap `AC-11-nn` wajib memiliki uji otomatis `AT-11-nn` yang lulus saat implementasi dan, bila dirujuk, skenario E2E terkait. Kolom “Rencana bukti” adalah rencana verifikasi, bukan bukti yang sudah dijalankan.

## 13. Rencana uji end-to-end

| ID | Skenario | Data | Langkah | Hasil yang diharapkan | AC |
|---|---|---|---|---|---|
| E2E-11-01 | Tambah snapshot manual dan growth aman | Snapshot 1000 lalu 1250; lalu 0 lalu 100 | Tambah snapshot via UI → buka growth. | Growth 250 (25%) untuk 1000→1250; untuk 0→100 persen N/A dengan alasan previous_value_zero; tidak ada Infinity. | AC-11-02, AC-11-03 |
| E2E-11-02 | Tren hanya titik nyata | Snapshot 1, 8, 29 Januari | Tampilkan tren harian dan tabel. | Hanya tiga titik/tanggal; bucket kosong bukan nol; tabel memuat tiga titik. | AC-11-01, AC-11-04 |
| E2E-11-03 | Data historis impor | Snapshot pertama 1 Maret, rentang grafik mulai 1 Januari | Buka tren 1 Jan–31 Mar. | Tidak ada titik Jan–Feb; label impor dan catatan tidak ada data sebelum 1 Maret tampil. | AC-11-05 |
| E2E-11-04 | Perbandingan periode dan akselerasi | Enam snapshot bulanan dengan growth bervariasi | Bandingkan 30 vs 30 hari; bandingkan 45 vs 30; buka indikasi percepatan. | Perbandingan setara tampil dengan periode eksplisit; yang tidak sebanding diberi peringatan; akselerasi butuh ≥3 snapshot dan diberi label observasi. | AC-11-06, AC-11-07 |
| E2E-11-05 | Isolasi dataset dan RBAC | Demo + impor; Viewer | Minta tren gabungan; Viewer memanggil endpoint tambah snapshot. | Tren gabungan ditolak/dipisah; Viewer ditolak 403. | AC-11-08 |

Selain skenario di atas, setiap `AC-11-nn` wajib memiliki uji otomatis `AT-11-nn` yang mencakup jalur normal dan minimal satu jalur negatif yang relevan. Level uji (unit/integrasi/kontrak/E2E) ditetapkan saat implementasi dan dicatat di artefak bersama hasil eksekusinya. Skenario belum dijalankan pada baseline dokumentasi.

## 14. Kasus batas dan negatif wajib

- Dua snapshot dengan `collected_at` sama tetapi sumber berbeda → keduanya tampil di daftar; titik grafik memilih aturan yang dinyatakan dan menandai konflik, bukan menjumlahkan.
- Snapshot bulan berjalan belum lengkap → tidak dibandingkan dengan bulan penuh tanpa label peringatan.
- Zona waktu workspace berubah → bucket dihitung ulang; label lama pada laporan tersimpan tidak berubah.
- Nilai 0 valid pada snapshot pertama → ditampilkan 0; growth ke nilai berikutnya punya persen N/A.
- Rentang tanggal tidak berisi snapshot → keadaan kosong untuk rentang itu, bukan N/A global.

Kasus tambahan yang wajib diuji untuk semua fitur: akses lintas workspace, peran tanpa izin, ID yang tidak ada, input kosong, payload melebihi batas, kegagalan dependensi, percobaan ulang, dan data demo yang tidak boleh bercampur dengan data nyata.

## 15. Risiko dan pertanyaan terbuka

**Risiko:**

- Pengguna dapat mengira garis antar-titik adalah data harian; grafik harus membedakan titik observasi dan menghindari interpolasi visual yang menyesatkan.
- Ambang tiga snapshot untuk akselerasi mungkin terlalu longgar untuk data berisik; label observasi wajib dan metode dapat dikembangkan.
- Data impor historis dengan tanggal tidak akurat akan memengaruhi tren; provenance impor harus menonjol.

**Pertanyaan terbuka:**

- Definisi resmi bucket mingguan (Senin vs Minggu) dikonfirmasi saat implementasi; baseline Senin.

Pertanyaan terbuka yang menghambat implementasi wajib diselesaikan atau dijadikan asumsi tertulis di decision log sebelum fitur dimulai. Lihat juga [daftar pertanyaan terbuka](../../00-governance/assumptions-and-open-questions.md).

## 16. Di luar lingkup / ditunda

- Forecasting, dekomposisi musiman, dan anotasi kampanye pada grafik pertumbuha.

## 17. Audit dokumen

Audit baseline ini hanya memeriksa dokumen, bukan perilaku aplikasi.

- [x] Metadata dan bagian 1–17 lengkap; tidak ada placeholder.
- [x] 9 FR, 9 AC, dan 5 E2E bernomor urut; setiap FR memiliki AC; setiap AC memiliki rencana bukti otomatis `AT-11-nn` dan/atau E2E; setiap rujukan AC pada E2E valid.
- [x] Aturan data kanonik, provenance, missing vs nol, keamanan, dan keadaan UI tercantum.
- [x] Status dokumen dan implementasi konsisten dengan [STATUS.md](../../STATUS.md); seluruh tautan relatif valid.
- [x] Tidak ada klaim bahwa fitur sudah diimplementasikan atau diuji.

**Hasil:** Lulus audit dokumen baseline — lihat [laporan audit baseline](../../audit/000-dokumentasi-baseline-audit.md) dan [laporan baseline](../../reports/000-dokumentasi-baseline-report.md). Status ini tidak menyatakan fitur aplikasi lulus audit atau siap dipakai.

Kembali ke [katalog fitur](../README.md) · [artefak fitur](artifact.md) · [status](../../STATUS.md).
