# Asumsi dan Pertanyaan Terbuka

Dokumen ini memisahkan asumsi kerja dari keputusan yang sudah diambil. Asumsi boleh dipakai untuk menyusun spesifikasi, tetapi wajib dikonfirmasi sebelum menjadi dependensi implementasi yang mahal untuk diubah.

## Asumsi kerja baseline

| ID | Asumsi | Alasan | Dampak bila salah | Kapan wajib dikonfirmasi |
|---|---|---|---|---|
| AS-01 | Produk adalah aplikasi web multi-tenant dengan isolasi data per workspace. | PRD memakai workspace, membership, role, dan client read-only. | Arsitektur data, auth, dan deployment berubah. | Sebelum F-01 dibangun |
| AS-02 | Bahasa antarmuka awal: Indonesia; istilah teknis dan nama metrik platform dapat tetap bahasa Inggris. | Pengguna dan dokumen berbahasa Indonesia. | Perlu lapisan i18n dan pengujian label. | Sebelum F-01 dibangun |
| AS-03 | Semua waktu disimpan dalam UTC dan ditampilkan dengan zona waktu pilihan pengguna/workspace. | Perbandingan periode dan penjadwalan butuh acuan tunggal. | Batas hari/rentang laporan dapat bergeser. | Sebelum F-06 |
| AS-04 | Angka desimal dihitung dengan presisi tinggi dan dibulatkan hanya saat tampil/ekspor; tidak ada pembulatan antara untuk total. | Menjaga konsistensi total dan rasio. | Selisih kecil antara kartu dan ekspor. | Sebelum F-08 |
| AS-05 | Nilai `0` yang dilaporkan sumber adalah valid; `NULL` berarti tidak ada nilai. | Prinsip inti PRD. | Risiko data hilang dianggap nol. | Sebelum F-06 |
| AS-06 | Tidak ada data nyata yang diambil dari scraping halaman login, bypass rate limit, atau pembelian dataset tanpa dasar hak penggunaan. | Batas kepatuhan PRD. | Risiko hukum dan penangguhan API. | Sebelum F-03/F-20 |
| AS-07 | Fitur AI tidak mengirim data ke penyedia eksternal tanpa persetujuan eksplisit workspace dan tanpa kebijakan retensi yang disetujui. | Data dapat berisi informasi bisnis sensitif. | Perlu opsi penyedia lokal/self-hosted atau fitur dinonaktifkan. | Sebelum F-19 |
| AS-08 | Demo dataset tidak boleh tercampur diam-diam dengan data nyata dalam satu total. | Mencegah laporan menyesatkan. | Perlu pemisahan workspace/dataset dan label tegas. | Sebelum F-05 |

## Pertanyaan terbuka

| ID | Pertanyaan | Pilihan / default sementara | Pemilik keputusan | Menghambat | Status |
|---|---|---|---|---|---|
| OQ-01 | Stack aplikasi apa yang dipakai? | Default diusulkan: TypeScript end-to-end (framework web + API), PostgreSQL, object storage untuk file ekspor/impor, queue untuk sinkronisasi. | Pengguna | F-01 | Terbuka |
| OQ-02 | Penyedia autentikasi dan model login apa? | Default: email/password dengan verifikasi + OAuth login opsional; sesi aman dan MFA untuk admin (dapat ditunda). | Pengguna | F-01 | Terbuka |
| OQ-03 | Di mana aplikasi dijalankan dan di region mana data disimpan? | Default: satu region yang disetujui pengguna; belum ditetapkan. | Pengguna | F-01 | Terbuka |
| OQ-04 | Berapa lama retensi data mentah, snapshot, log audit, dan file impor? | Default usulan: data analitik sampai dihapus pengguna; log audit 12 bulan; file impor sementara 30 hari; token sampai dicabut. | Pengguna | F-01, F-03, F-06 | Terbuka |
| OQ-05 | Format PDF apa yang dipakai dan apakah ekspor harus dapat diakses (tagged PDF)? | Default: PDF dengan teks yang dapat dicari, bukan gambar hasil tangkapan layar. | Pengguna | F-14 | Terbuka |
| OQ-06 | Apakah satu workspace boleh berisi lebih dari satu platform dan lebih dari satu mata uang kampanye? | Default: ya untuk platform; kampanye menyimpan mata uang eksplisit dan tidak menjumlahkan mata uang berbeda. | Pengguna | F-13 | Terbuka |
| OQ-07 | Apakah data demo berada di workspace terpisah atau workspace nyata dengan dataset demo terisolasi? | Default: dataset demo berlabel dan terisolasi; total campuran diblokir atau diberi peringatan keras. | Pengguna | F-05 | Terbuka |
| OQ-08 | Penyedia AI dan kebijakan retensi data apa yang diizinkan? | Default: penyedia yang tidak memakai data untuk pelatihan; persetujuan per workspace; hanya data agregat yang dikirim. | Pengguna | F-19 | Terbuka |
| OQ-09 | Apakah klien eksternal boleh mengakses link laporan read-only tanpa akun? | Default: ya, link acak kedaluwarsa dan dapat dicabut, hanya untuk Viewer/Client yang diizinkan. | Pengguna | F-14 (V2), F-01 | Terbuka |
| OQ-10 | Apakah benchmark berbasis niche/platform harus disediakan sebagai set bawaan? | Default: tidak ada ambang “bagus” universal; benchmark bawaan hanya dari dataset berizin dengan ukuran sampel dan tanggal. | Pengguna | F-12, F-20 | Terbuka |
| OQ-11 | Apakah notifikasi alert dikirim lewat email, in-app, atau webhook? | Default: in-app + email; webhook opsional. | Pengguna | F-16 | Terbuka |
| OQ-12 | Apakah akun platform untuk pengujian integrasi sudah tersedia? | Belum ada informasi. Tanpa akun uji, adapter hanya dapat diuji dengan mock/kontrak, bukan bukti live. | Pengguna | F-03, F-21 | Terbuka |
| OQ-13 | Apakah pengguna memiliki akses ke aplikasi developer Meta, Google, TikTok, LinkedIn, atau Pinterest untuk uji review? | Belum ada informasi. | Pengguna | F-21 | Terbuka |
| OQ-14 | Berapa target volume awal (workspace, profil, post, impor, sinkronisasi)? | Default perencanaan: 10 workspace, 1.000 profil, 100.000 post, impor 50.000 baris per job. | Pengguna | NFR performa | Terbuka |
| OQ-15 | Apakah diperlukan kepatuhan tertentu (mis. GDPR, UU PDP Indonesia, SOC 2)? | Belum ditetapkan; baseline memakai prinsip minimisasi, ekspor, penghapusan, dan audit. | Pengguna | F-01, F-06 | Terbuka |

## Cara menutup pertanyaan

1. Pengguna menjawab atau mendelegasikan default.
2. Jawaban dicatat di [decision log](decision-log.md) dengan tanggal dan dampaknya.
3. Dokumen yang terdampak diperbarui sebelum fitur yang menghambat masuk tahap implementasi.
4. Bila jawaban mengubah lingkup PRD sumber, buat change request sesuai protokol perubahan.
