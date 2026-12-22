# 1. Konteks Produk

## 1.1 Masalah

Tim kreator, agensi, merek, dan pengelola kampanye sering menilai sebuah profil dari angka follower dan tangkapan layar yang tidak konsisten. Masalah yang muncul:

- Engagement dihitung dengan formula berbeda di setiap spreadsheet, sehingga angka tidak dapat dibandingkan.
- Reach, views, impressions, dan followers dicampur seolah satuan yang sama.
- Data hilang diisi nol atau dikira nol, membuat profil tampak lebih buruk dari kenyataan.
- Nilai viral yang ekstrem mendistorsi rata-rata dan menyimpulkan “format terbaik” tanpa bukti.
- Asal data, waktu pengambilan, dan batas izin tidak tercatat, sehingga hasil sulit diaudit.
- Rekomendasi kampanye didasarkan pada klaim yang tidak dapat dibuktikan, termasuk tuduhan fake follower.

## 1.2 Definisi produk

> **ProfPulse adalah platform intelijen profil dan analitik engagement yang menggabungkan insight resmi yang diotorisasi, metrik publik yang tersedia, catatan impor pengguna, dan perhitungan transparan untuk membantu pengguna mengukur engagement, membandingkan performa, memantau pertumbuhan, dan melaporkan hasil kampanye.**

Produk tidak boleh menjanjikan analitik lengkap gratis untuk semua profil publik. Cakupan API bergantung pada platform, jenis akun, otorisasi, persetujuan aplikasi, kuota, dan ketentuan yang berlaku.

## 1.3 Tujuan produk

| ID | Tujuan | Hasil yang diharapkan |
|---|---|---|
| G-01 | Membuat analisis profil dapat diulang | Pengguna bisa melihat angka yang sama dari data, formula, dan rentang yang sama. |
| G-02 | Menjujung kejujuran data | Nilai hilang, tidak didukung, nol, estimasi, dan parsial dibedakan di semua tampilan dan ekspor. |
| G-03 | Menyederhanakan perhitungan ER | Pengguna dapat memilih formula bernama dan melihat numerator, denominator, cakupan metrik, serta versinya. |
| G-04 | Mendukung keputusan kampanye | Profil dapat dibandingkan secara adil, shortlist tersimpan, dan hasil kampanye dilaporkan terhadap tujuan. |
| G-05 | Menjaga kepatuhan dan keamanan | Hanya data yang sah yang dipakai; token aman; akses mengikuti role; data dapat diekspor dan dihapus. |
| G-06 | Tetap berguna tanpa API | Impor CSV/XLSX, entri manual, dan dataset demo mencukupi untuk menjalankan alur inti. |

## 1.4 Non-tujuan

Hal-hal berikut **bukan** tujuan produk pada rilis yang direncanakan:

- Menjamin akses gratis ke analitik semua profil di semua platform.
- Mengambil data dari area login, melakukan scraping yang melanggar ketentuan, atau melewati rate limit.
- Memberi persentase “fake follower” sebagai fakta atau menyatakan akun melakukan fraud tanpa bukti tervalidasi.
- Menetapkan ambang universal “ER bagus” yang berlaku untuk semua niche, platform, dan format.
- Menyatakan sebab-akibat (“post ini viral karena…”) hanya dari korelasi.
- Menjadi alat publikasi konten, penjadwal posting, atau CRM penjualan penuh.
- Menyimpan atau memproses data pribadi yang tidak diperlukan untuk analitik yang diminta.
- Menyediakan data private analytics untuk akun yang tidak memberi otorisasi.

## 1.5 Prinsip produk yang mengikat

| Prinsip | Aturan turunan yang dapat diuji |
|---|---|
| Tidak ada metrik karangan | Nilai hilang tetap `NULL`. Nilai `0` hanya sah bila sumber melaporkan nol. Kegagalan sinkronisasi tidak menimpa data valid. |
| Label sumber | Setiap metrik menyimpan `source_type`, penyedia, `access_scope`, `collected_at`, dan status kualitas. |
| Permission-first | Data akun pemilik diambil lewat OAuth/izin resmi; data publik hanya dari sumber yang diizinkan. |
| Publik ≠ privat | Reach, impressions, watch time, dan demografi audiens tidak diberi label metrik publik. |
| Tanpa presisi palsu | Estimasi dan skor internal diberi label eksplisit, tidak dinamai metrik platform. |
| Definisi spesifik platform | Views, reach, dan impressions tidak digabung tanpa definisi dan peringatan. |
| Formula dapat direproduksi | Setiap ER menyimpan formula, versi, numerator, denominator, cakupan metrik, jumlah post, dan post yang dikecualikan. |
| Review flag, bukan tuduhan | Sinyal kualitas audiens hanya untuk ditinjau manusia dan tidak menyimpulkan penyebab. |
| Privasi dan kepatuhan | Minimisasi data, enkripsi token, RBAC, audit log, ekspor, dan penghapusan tersedia. |
| Berhenti pada ketidakpastian | Bila data tidak cukup untuk menyimpulkan, tampilkan alasannya dan jangan mengisi celah dengan asumsi. |

## 1.6 Batasan yang diakui

- Ketersediaan metrik berubah mengikuti kebijakan platform; adapter harus modular.
- Sebagian besar API resmi hanya melayani akun milik pengguna atau halaman yang diotorisasi, bukan sembarang profil publik.
- Riwayat sebelum ProfPulse mulai mengumpulkan data tidak dapat direkonstruksi kecuali pengguna mengimpor catatan historis.
- Benchmark lintas platform hanya boleh dilakukan bila definisi dan cakupan metrik kompatibel; jika tidak, sistem wajib memperingatkan dan menonaktifkan ranking yang menyesatkan.
- Skor internal dan ringkasan AI tidak boleh dianggap sebagai fakta platform atau jaminan hasil kampanye.

## 1.7 Kualitas yang diharapkan

Baseline dokumen menuntut setiap fitur memiliki: kebutuhan bernomor, acceptance yang dapat diuji, jalur gagal dan kasus batas, aturan provenance, rencana E2E, dan artefak aktual. Detail kriteria lulus ada di [protokol audit](../02-protocol/03-audit-protocol.md).
