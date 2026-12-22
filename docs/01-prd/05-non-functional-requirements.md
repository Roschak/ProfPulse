# 5. Non-Functional Requirements

Target kuantitatif di bawah adalah **baseline perencanaan** untuk diverifikasi saat F-01 dimulai bersama keputusan stack dan volume (OQ-01, OQ-03, OQ-14). Target yang belum diukur tidak boleh dilaporkan sebagai sudah tercapai.

## 5.1 Keamanan

| ID | Kebutuhan | Kriteria verifikasi |
|---|---|---|
| NFR-SEC-01 | Semua halaman dan endpoint terautentikasi wajib memeriksa sesi dan keanggotaan workspace. | Uji akses lintas workspace dan IDOR untuk setiap resource. |
| NFR-SEC-02 | Otorisasi berbasis role diterapkan di server, bukan hanya menyembunyikan tombol. | Uji Viewer/Analyst mencoba aksi terlarang lewat UI dan pemanggilan langsung. |
| NFR-SEC-03 | Token OAuth disimpan terenkripsi (envelope encryption atau secret manager), tidak pernah di log, URL, HTML, ekspor, atau pesan error. | Pemeriksaan kode, log, dan tangkapan jaringan; rotasi kunci teruji. |
| NFR-SEC-04 | Secret dan kredensial tidak di-hardcode; konfigurasi sensitif berasal dari secret store/env terkelola. | Pemeriksaan repositori dan pipeline. |
| NFR-SEC-05 | Input divalidasi di batas kepercayaan; unggahan dibatasi tipe, ukuran, dan dipindai bila layanan tersedia; formula/ekspresi tidak dieksekusi sebagai kode pengguna. | Uji unggahan berbahaya, formula injection, CSV injection pada ekspor. |
| NFR-SEC-06 | Session dan tautan share memakai token acak berentropi tinggi, kedaluwarsa, dapat dicabut, dan tidak dapat diprediksi. | Uji pencabutan, kedaluwarsa, dan akses setelah revoke. |
| NFR-SEC-07 | Audit event untuk aksi penting tidak dapat diubah pengguna biasa. | Uji bahwa Analyst/Viewer tidak dapat menghapus/mengubah audit log. |
| NFR-SEC-08 | Dependensi dan image diperiksa kerentanannya sebelum rilis; temuan kritis ditangani sebelum gate. | Laporan scan tanpa temuan kritis terbuka. |

## 5.2 Privasi dan perlindungan data

| ID | Kebutuhan | Kriteria verifikasi |
|---|---|---|
| NFR-PRV-01 | Minimisasi data: hanya field yang diperlukan untuk analitik yang dikumpulkan dan ditampilkan. | Data mapping per adapter ditinjau; tidak ada field PII tak terpakai di payload tersimpan. |
| NFR-PRV-02 | Pengguna dapat mengekspor dan menghapus data workspace/profil; pencabutan koneksi tersedia. | Uji E2E ekspor, hapus, revoke. |
| NFR-PRV-03 | Log tidak memuat token, caption pribadi yang tidak perlu, email di URL, atau payload API mentah. | Pemeriksaan log dan uji negatif. |
| NFR-PRV-04 | Data demo, impor, dan API memiliki penanda yang tidak dapat hilang saat agregasi. | Uji campuran sumber di laporan. |
| NFR-PRV-05 | Pengiriman data ke pihak ketiga (termasuk penyedia AI) memerlukan kebijakan yang disetujui dan minimisasi data. | Uji bahwa fitur AI tidak aktif tanpa persetujuan; payload hanya data yang diizinkan. |

## 5.3 Performa dan skalabilitas

| ID | Kebutuhan | Target baseline |
|---|---|---|
| NFR-PERF-01 | Waktu muat halaman data utama (overview, post table, dashboard) untuk volume acuan 100.000 post per workspace. | p95 ≤ 2,5 detik untuk permintaan yang dilayani cache/indeks; operasi berat memakai job async. |
| NFR-PERF-02 | Kalkulasi ulang untuk 10.000 post pada filter yang sama. | Selesai ≤ 10 detik atau ditampilkan sebagai job dengan progres; tidak memblokir UI tanpa umpan balik. |
| NFR-PERF-03 | Impor 50.000 baris. | Validasi dan preview selesai ≤ 60 detik untuk file 50.000 baris; commit tidak menggandakan data saat diulang. |
| NFR-PERF-04 | Halaman error/tidak ditemukan tidak membocorkan detail internal. | Pemeriksaan respons. |
| NFR-PERF-05 | Operasi sinkronisasi tidak melampaui kuota platform. | Rate limiter dan backoff teruji dengan simulator error 429. |

## 5.4 Ketersediaan, keandalan, dan pemulihan

| ID | Kebutuhan | Kriteria verifikasi |
|---|---|---|
| NFR-REL-01 | Kegagalan sinkronisasi/impor tidak menimpa atau menghapus data valid. | Uji injeksi error pada setiap tahap; data sebelumnya tetap utuh. |
| NFR-REL-02 | Operasi tulis multi-langkah bersifat atomik atau idempoten. | Uji retry dan kegagalan di tengah commit impor. |
| NFR-REL-03 | Backup data dan prosedur restore diuji sebelum rilis produksi. | Bukti restore dari backup ke lingkungan uji. |
| NFR-REL-04 | Job yang gagal dapat dijalankan ulang tanpa duplikasi snapshot/post. | Uji idempotensi dengan kunci unik. |

## 5.5 Aksesibilitas dan kegunaan

| ID | Kebutuhan | Kriteria verifikasi |
|---|---|---|
| NFR-A11Y-01 | Target WCAG 2.2 AA untuk alur inti: keyboard, fokus terlihat, label, kontras, error Identification. | Audit otomatis + pemeriksaan manual keyboard pada alur E2E utama. |
| NFR-A11Y-02 | Status penting (parsial, stale, error, hilang) tidak disampaikan hanya dengan warna; ada teks/ikon berlabel. | Pemeriksaan komponen dan tangkapan layar. |
| NFR-A11Y-03 | Grafik memiliki alternatif berupa tabel data atau ringkasan teks yang dapat diakses. | Uji screen reader/struktur DOM. |
| NFR-A11Y-04 | Format angka/tanggal mengikuti locale yang ditampilkan dan tidak mengubah nilai yang disalin/diekspor. | Uji nilai kecil, ribuan, desimal, persen. |
| NFR-UX-01 | Setiap angka kunci memiliki jalur ke definisi, sumber, dan waktu data. | Uji klik/tooltip/detail pada kartu dan tabel. |
| NFR-UX-02 | Bahasa pesan konsisten: “tidak tersedia”, “tidak didukung”, “N/A”, “parsial”, “estimasi” sesuai glosarium. | Pemeriksaan konten UI. |

## 5.6 Observabilitas dan audit

| ID | Kebutuhan | Kriteria verifikasi |
|---|---|---|
| NFR-OBS-01 | Setiap job (impor, sinkron, ekspor, evaluasi alert) memiliki ID, status, waktu mulai/selesai, dan alasan gagal yang dapat ditelusuri. | Uji kegagalan dan lihat log terstruktur. |
| NFR-OBS-02 | Metrik operasional dasar tersedia: error rate, latensi, jumlah job gagal, umur data. | Dashboard/log operasional minimum. |
| NFR-OBS-03 | Audit event memuat aktor, aksi, target, waktu, workspace, dan metadata yang sudah diredaksi. | Uji aksi penting. |
| NFR-OBS-04 | Log dan pesan error tidak memuat rahasia. | Pemeriksaan otomatis pola token/secret. |

## 5.7 Portabilitas, pemeliharaan, dan pengujian

| ID | Kebutuhan | Kriteria verifikasi |
|---|---|---|
| NFR-MNT-01 | Adapter platform terisolasi di balik kontrak yang sama sehingga perubahan kebijakan satu platform tidak merusak fitur inti. | Contract test per adapter; fitur inti berjalan tanpa adapter. |
| NFR-MNT-02 | Rumus dan enum kanonik didefinisikan satu sumber; UI dan ekspor tidak menduplikasi logika. | Pemeriksaan kode dan uji konsistensi angka. |
| NFR-MNT-03 | Perubahan skema data memiliki migrasi yang dapat dijalankan ulang dan diuji. | Uji migrasi dari versi sebelumnya. |
| NFR-MNT-04 | Ekspor data memakai format terdokumentasi dan dapat diparse ulang. | Uji round-trip ekspor/impor untuk format yang didukung. |
| NFR-TEST-01 | Setiap `FR` memiliki bukti uji; jalur kritis memiliki uji otomatis dan E2E. | Matriks ketertelusuran uji pada artefak fitur. |
| NFR-TEST-02 | Hasil uji mencatat lingkungan, versi, perintah, dan hasil; kegagalan yang diketahui tidak disembunyikan. | Audit artefak. |

## 5.8 Kepatuhan

| ID | Kebutuhan | Kriteria verifikasi |
|---|---|---|
| NFR-COMP-01 | Integrasi hanya memakai scope dan endpoint yang diizinkan; tidak ada scraping terautentikasi atau bypass rate limit. | Tinjauan desain adapter dan bukti izin aplikasi. |
| NFR-COMP-02 | Data dari pihak ketiga hanya dipakai bila ketentuannya mengizinkan analitik, benchmarking, dan (bila relevan) discovery. | Catatan kepatuhan per penyedia sebelum adapter diaktifkan. |
| NFR-COMP-03 | Klaim produk tidak menjanjikan analitik lengkap gratis untuk semua profil. | Pemeriksaan teks pemasaran/onboarding/help. |
