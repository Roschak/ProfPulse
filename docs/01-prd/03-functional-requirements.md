# 3. Kebutuhan Fungsional

Dokumen ini adalah peta kapabilitas. Kebutuhan rinci yang mengikat ada di `FR-xx-nn` pada `spec.md` setiap fitur.

## 3.1 Katalog kapabilitas

| Fitur | Kapabilitas inti | Sumber | Rilis | Dependensi utama |
|---|---|---|---|---|
| [F-01](../03-features/F-01-workspace-onboarding-roles/spec.md) | Workspace, onboarding, membership, role, audit dasar, ekspor/hapus workspace | §5.15, §6.1 | MVP | — |
| [F-02](../03-features/F-02-profile-registry/spec.md) | CRUD profil, identitas platform, tag, status, catatan, pencarian | §5.1 | MVP | F-01 |
| [F-06](../03-features/F-06-canonical-metric-store-provenance/spec.md) | Model metrik kanonik, snapshot, provenance, kualitas, riwayat, retensi | §8, §2 | MVP | F-01, F-02 |
| [F-04](../03-features/F-04-csv-xlsx-import/spec.md) | Template, unggah, validasi, preview, commit atomik, error report | §6.7, §5.1 | MVP | F-02, F-06 |
| [F-05](../03-features/F-05-demo-dataset/spec.md) | Dataset demo realistis berlabel, sekali klik, isolasi dari data nyata | §9, §6.1 | MVP | F-02, F-06 |
| [F-07](../03-features/F-07-profile-overview-snapshot/spec.md) | Kartu ringkasan profil, sumber, coverage, kesegaran, penjelasan N/A | §5.2 | MVP | F-06 |
| [F-08](../03-features/F-08-engagement-rate-calculator/spec.md) | Mesin formula ER, kalkulator, rincian numerator/denominator, versi formula | §5.3 | MVP | F-06 |
| [F-09](../03-features/F-09-post-content-analyzer/spec.md) | Tabel post, filter, ranking, outlier, analisis konten, ekspor | §5.5 | MVP | F-06, F-08 |
| [F-11](../03-features/F-11-historical-growth-tracker/spec.md) | Snapshot berkala, growth absolut/persen, tren, percepatan, perbandingan periode | §5.6 | MVP | F-06 |
| [F-10](../03-features/F-10-performance-dashboard/spec.md) | Dashboard dengan filter, KPI, tren, post terbaik/terburuk, freshness | §5.4 | MVP | F-07–F-09, F-11 |
| [F-12](../03-features/F-12-comparison-benchmarking/spec.md) | Perbandingan multi-profil, cek komparabilitas, median, benchmark | §5.7 | MVP | F-06, F-08, F-11 |
| [F-14](../03-features/F-14-reports-export/spec.md) | Laporan PDF, CSV/XLSX, formula, provenance, share link V2 | §5.13, §6.8 | MVP | F-07–F-12 |
| [F-03](../03-features/F-03-platform-connections-oauth/spec.md) | Koneksi platform, OAuth, enkripsi token, scope, revoke, disconnect | §6.2, §8, §10 | V1 | F-01, F-02, F-06 |
| [F-21](../03-features/F-21-platform-integration-packs/spec.md) | Adapter platform modular, capability catalog, mapping metrik, kuota | §7, §6.2 | V1 | F-03 |
| [F-15](../03-features/F-15-scheduled-sync-freshness/spec.md) | Sinkronisasi terjadwal, retry, idempotensi, freshness, sync log | §6.6 | V1 | F-03, F-21, F-06 |
| [F-16](../03-features/F-16-alerts/spec.md) | Aturan alert, evaluasi threshold, notifikasi, deduplikasi | §5.14 | V1 | F-11, F-15, F-08 |
| [F-13](../03-features/F-13-campaign-workspace/spec.md) | Kampanye, kandidat, status, deliverable, post, CPE/CPV, laporan | §5.11, §6.5 | V1 | F-02, F-06–F-09, F-14 |
| [F-17](../03-features/F-17-audience-insights-quality-signals/spec.md) | Demografi/aktivitas audiens resmi, flag kualitas, penjelasan keterbatasan | §5.9 | V2 | F-03, F-21, F-06 |
| [F-18](../03-features/F-18-prof-pulse-score/spec.md) | Skor internal dapat dikonfigurasi, bobot, confidence, penjelasan | §5.10 | V2 | F-06, F-08, F-09, F-11 |
| [F-19](../03-features/F-19-ai-insights/spec.md) | Ringkasan AI bersitasi, pemisahan observasi/hipotesis, hemat data | §5.12 | V2 | F-07–F-14 |
| [F-20](../03-features/F-20-creator-kol-discovery/spec.md) | Pencarian dataset berizin, filter, lookalike transparan, shortlist, ekspor | §5.8 | V3 | F-02, F-06, F-12, F-18, F-13 |

## 3.2 Kebutuhan lintas fitur

Kebutuhan berikut wajib dipenuhi oleh setiap fitur yang relevan. Pelanggaran terhadap `XR` adalah temuan audit meskipun `FR` fitur terpenuhi.

| ID | Kebutuhan lintas fitur | Berlaku untuk |
|---|---|---|
| XR-01 | **Isolasi workspace:** setiap baca/tulis resource memeriksa workspace aktif dan kepemilikan; ID dari workspace lain diperlakukan sebagai tidak ditemukan. | Semua fitur berdata |
| XR-02 | **Otorisasi role:** Viewer tidak dapat mengubah data; hanya Owner/Admin yang dapat mengelola anggota, koneksi, dan penghapusan. | Semua fitur |
| XR-03 | **Provenance:** setiap nilai metrik yang ditampilkan dapat ditelusuri ke sumber, waktu koleksi, cakupan akses, dan status kualitas. | F-04–F-21 |
| XR-04 | **Tiga keadaan nilai:** `0`, `missing`, dan `unsupported` tidak boleh digabung di data, agregasi, UI, atau ekspor. | F-06–F-14, F-17–F-20 |
| XR-05 | **Aman dari nol:** pembagian dengan nol atau denominator hilang menghasilkan `N/A` beserta alasan; tidak pernah `Infinity`, `NaN`, atau string kosong tanpa penjelasan. | F-08, F-11, F-12, F-13, F-18 |
| XR-06 | **Tanggal dan zona waktu:** waktu disimpan UTC; filter periode dan tampilan mengikuti zona waktu yang ditunjukkan ke pengguna. | F-06–F-16 |
| XR-07 | **Keadaan UI lengkap:** setiap tampilan data mendefinisikan loading, kosong, sebagian, error, dan tanpa izin. | Semua fitur UI |
| XR-08 | **Aksesibilitas:** kontrol dapat dioperasikan keyboard, fokus terlihat, label/alt bermakna, status tidak disampaikan hanya lewat warna. | Semua fitur UI |
| XR-09 | **Operasi gagal tidak merusak data valid:** error API, impor, atau sinkron tidak menimpa, menghapus, atau mengosongkan data valid sebelumnya. | F-03–F-06, F-15, F-21 |
| XR-10 | **Auditabilitas aksi penting:** pembuatan/penghapusan workspace, perubahan role, koneksi/revoke, impor, sinkronisasi, perubahan ambang alert, dan ekspor laporan dicatat. | F-01, F-03, F-04, F-14–F-16 |
| XR-11 | **Ekspor membawa konteks:** ekspor menyertakan label sumber, tanggal, versi formula, dan catatan data hilang/parsial. | F-09, F-10, F-12, F-13, F-14, F-20 |
| XR-12 | **Tanpa klaim kausal atau tuduhan:** UI/teks/AI tidak menyatakan sebab-akibat, fake follower, atau jaminan kampanye tanpa bukti yang disyaratkan. | F-09–F-12, F-16–F-20 |
| XR-13 | **Kompatibilitas sebelum ranking:** perbandingan atau ranking yang mencampur definisi tidak kompatibel harus diblokir atau diberi peringatan yang tidak dapat diabaikan. | F-09, F-10, F-12, F-14, F-20 |
| XR-14 | **Penghapusan dan pencabutan:** data workspace/profil dapat dihapus; token dapat dicabut; penghapusan tidak menyisakan salinan yang tidak dijelaskan di kebijakan retensi. | F-01–F-03, F-06 |
| XR-15 | **Determinisme:** input, filter, formula, dan snapshot yang sama menghasilkan angka yang sama di UI, chart, dan ekspor. | F-07–F-14 |

## 3.3 Perilaku sistem bersama

### 3.3.1 Sumber data dan prioritas tampilan

Satu metrik dapat memiliki beberapa rekaman dari sumber berbeda. Sistem tidak boleh diam-diam memilih sumber yang menguntungkan. Aturan pemilihan:

1. Pengguna dapat memfilter `source_type` dan `access_scope`.
2. Bila beberapa rekaman valid ada untuk metrik, cakupan, dan periode yang sama, sistem menampilkan rekaman terbaru sebagai default dan menandai adanya konflik; rekaman lain tetap dapat dilihat.
3. Konflik antar-sumber tidak diselesaikan dengan rata-rata.
4. Data `demo` tidak diikutkan dalam total bersama data non-demo. Bila pengguna mencoba membandingkan, tampilkan peringatan dan blokir ranking gabungan.

### 3.3.2 Kesegaran data

Kesegaran adalah penilaian relatif terhadap konteks, bukan status permanen. Ambang default dapat dikonfigurasi per workspace:

| Konteks | Segar | Perlu perhatian | Stale |
|---|---|---|---|
| Snapshot followers | ≤ 24 jam | > 24 jam s.d. 7 hari | > 7 hari |
| Post metrics | ≤ 48 jam | > 48 jam s.d. 14 hari | > 14 hari |
| Data impor | Ditampilkan berdasarkan `collected_at` dan tanggal impor | — | Mengikuti ambang yang sama; tidak berpura-pura real-time |

Ambang awal ini adalah default produk dan wajib dikonfirmasi saat F-06/F-15 dimulai. Kesegaran tidak mengubah nilai, hanya label dan peringatan.

### 3.3.3 Formula dan perhitungan

- Semua formula memakai mesin perhitungan kanonik yang sama untuk UI, chart, perbandingan, laporan, dan ekspor.
- Pembulatan hanya dilakukan saat presentasi. Nilai yang ditampilkan harus konsisten di semua permukaan untuk konfigurasi yang sama.
- Versi formula dicatat. Mengubah definisi, daftar metrik, atau aturan cakupan membuat versi baru.
- Nilai parsial tetap diberi label parsial walaupun angkanya dapat dihitung.

### 3.3.4 Error dan pemulihan

- Error yang terlihat pengguna memuat pesan yang menjelaskan apa yang gagal, apa yang tetap aman, dan langkah berikutnya.
- Detail internal (stack trace, token, payload sensitif) tidak pernah dikirim ke UI atau log klien.
- Operasi tulis yang gagal di tengah jalan harus atomik atau dapat dilanjutkan tanpa duplikasi; commit impor dan verifikasi email adalah contoh yang wajib atomik.
