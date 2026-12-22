# 2. Pengguna, Jobs-to-be-Done, dan Lingkup

## 2.1 Persona

| Persona | Konteks | Kebutuhan utama | Rasa sakit | Ukuran keberhasilan |
|---|---|---|---|---|
| **Creator** | Membuat konten dan ingin memahami performa sendiri. | Menghubungkan akun resmi atau mengimpor data, melihat tren, memahami post terbaik. | Metrik platform tersebar; tidak tahu apakah engagement membaik. | Dapat membuat laporan periode sendiri tanpa spreadsheet manual. |
| **Influencer / Creator Manager** | Mengelola beberapa kreator. | Registry profil, perbandingan adil, histori, shortlist kampanye, laporan klien. | Data antar-kreator tidak sebanding; laporan memakan waktu. | Waktu menyusun laporan turun dan setiap angka punya sumber. |
| **Marketing / Social Media Team** | Mengelola merek dan kampanye. | Dashboard, alert, laporan kampanye, perbandingan sebelum/sesudah. | Sulit membuktikan hasil kampanye secara konsisten. | Dapat menunjukkan hasil aktual vs ekspektasi dengan biaya per hasil yang aman. |
| **Agency Analyst** | Menganalisis banyak profil untuk beberapa klien. | Workspace terpisah, impor massal, formula konsisten, ekspor. | Rentan salah hitung dan mencampur data klien. | Isolasi data jelas, audit trail lengkap, impor tervalidasi. |
| **Brand Researcher** | Mencari dan menilai kandidat KOL. | Filter berbasis data sah, perbandingan, catatan kelayakan kampanye. | Tidak bisa memercayai angka tanpa asal-usul. | Shortlist hanya memakai dataset berizin dan sumbernya terlihat. |
| **Viewer / Client** | Menerima laporan tanpa mengelola data. | Akses baca laporan dan perbandingan yang disetujui. | Laporan tersebar dan sulit dibaca. | Dapat membaca laporan tanpa risiko mengubah data. |
| **Demo User / Student** | Mencoba produk atau belajar analitik. | Dataset demo, kalkulator transparan, ekspor. | Tidak punya akun API atau data nyata. | Dapat menyelesaikan alur inti dengan data berlabel demo. |

## 2.2 Jobs-to-be-done utama

| ID | Ketika… | Saya ingin… | Agar… | Fitur utama |
|---|---|---|---|---|
| JTBD-01 | Saya mulai memakai ProfPulse | Menyiapkan workspace dan memilih cara data masuk | Saya bisa menganalisis tanpa menunggu persetujuan API | F-01, F-02, F-04, F-05 |
| JTBD-02 | Saya menilai satu profil | Melihat snapshot engagement dengan sumber dan kesegaran | Saya tahu seberapa dapat dipercaya angka itu | F-06, F-07 |
| JTBD-03 | Saya membandingkan formula ER | Menghitung ER dengan definisi eksplisit dan aman untuk data hilang | Saya tidak salah menyimpulkan | F-08 |
| JTBD-04 | Saya mencari konten terbaik | Memfilter, meranking, dan mengekspor post | Saya tahu post mana yang layak ditinjau lebih lanjut | F-09, F-10 |
| JTBD-05 | Saya memantau pertumbuhan | Melihat perubahan antar-snapshot | Saya bisa melihat akselerasi atau penurunan | F-11 |
| JTBD-06 | Saya memilih kandidat | Membandingkan beberapa profil dengan peringatan komparabilitas | Saya tidak memilih berdasarkan angka yang tidak setara | F-12 |
| JTBD-07 | Saya menjalankan kampanye | Mencatat kandidat, deliverable, post, biaya, dan hasil | Saya dapat melaporkan hasil aktual | F-13 |
| JTBD-08 | Saya mengelola koneksi resmi | Menghubungkan, menyegarkan, dan mencabut akses | Data tetap segar dan aman | F-03, F-15, F-21 |
| JTBD-09 | Saya ingin peringatan dini | Mendapat alert saat tren melewati ambang | Saya bisa bertindak sebelum terlambat | F-16 |
| JTBD-10 | Saya ingin pemahaman lebih dalam | Melihat sinyal audiens, skor internal, ringkasan AI yang bersitasi | Saya mendapat konteks tanpa klaim palsu | F-17, F-18, F-19 |
| JTBD-11 | Saya ingin menemukan kreator baru | Mencari dalam dataset yang sah | Saya mendapat shortlist yang dapat dipertanggungjawabkan | F-20 |

## 2.3 Perjalanan pengguna tingkat tinggi

### J1 — Dari nol ke analisis pertama

1. Pengguna membuat workspace dan memilih tujuan (pribadi, agensi, riset merek, kampanye).
2. Pengguna memilih platform dan cara data: OAuth (bila tersedia), entri manual, impor, atau demo.
3. Pengguna membaca dan menyetujui catatan sumber data serta privasi.
4. Pengguna menambah profil; ProfPulse menampilkan status data dan metrik yang tidak tersedia beserta alasannya.
5. Pengguna membuka kalkulator ER, memilih formula, rentang, dan snapshot followers.
6. Pengguna melihat numerator, denominator, cakupan metrik, nilai parsial/N/A, lalu menyimpan atau mengekspor analisis.

Kriteria berhasil: pengguna dapat menyelesaikan langkah 1–6 dengan data impor atau demo tanpa koneksi API.

### J2 — Dari data API ke laporan

1. Pengguna menghubungkan akun resmi dan memberi izin minimum.
2. Profil dan post yang diizinkan tersinkron; setiap metrik mencatat sumber dan waktu.
3. Snapshot tersimpan; kegagalan sinkron tidak menghapus data valid sebelumnya.
4. Pengguna membandingkan profil, membuat laporan, dan membagikannya sebagai read-only bila diizinkan.
5. Pengguna dapat memutus koneksi dan meminta penghapusan data.

### J3 — Dari kandidat ke hasil kampanye

1. Pengguna membuat kampanye dengan tujuan, tanggal, anggaran opsional, dan niche.
2. Kandidat ditambahkan dari registry (atau discovery di V3), lalu diberi status.
3. Deliverable dan ekspektasi dicatat; setelah publikasi, URL post dan metrik aktual ditambahkan.
4. Sistem menghitung total, CPE, dan CPV hanya dari input yang valid; nilai hilang menjadi N/A dengan alasan.
5. Pengguna membuat laporan kampanye.

## 2.4 Lingkup per rilis

| Kapabilitas | Fase | Catatan |
|---|---|---|
| Workspace, onboarding, role dasar | MVP | Termasuk pemisahan workspace dan proteksi resource. |
| Profile registry, entri manual, tag, status | MVP | Tanpa koneksi API. |
| Canonical metric store dan provenance | MVP | Fondasi semua fitur analitik. |
| Impor CSV/XLSX dengan template dan validasi | MVP | Jalur data universal. |
| Dataset demo | MVP | Wajib berlabel demo dan terisolasi. |
| Overview, kalkulator ER, post analyzer, dashboard, histori, perbandingan | MVP | Inti analitik. |
| Laporan PDF/CSV/XLSX | MVP | Profile, date-range, comparison; campaign report menyusul di V1. |
| OAuth dan koneksi platform | V1 | YouTube/Instagram/Facebook lebih dulu; platform lain setelah verifikasi akses. |
| Sinkronisasi terjadwal, freshness, retry | V1 | Wajib aman terhadap kegagalan. |
| Alert | V1 | In-app/email; threshold eksplisit. |
| Campaign workspace | V1 | Termasuk CPE/CPV. |
| Audience insights dan quality signals | V2 | Hanya dari insight akun resmi; flag bukan tuduhan. |
| ProfPulse Score | V2 | Dapat dikonfigurasi, berlabel skor internal. |
| AI Insights | V2 | Hanya data yang diberikan, sitasi metrik/rentang, observasi vs hipotesis. |
| Client-facing read-only link, permission lanjutan | V2 | Dicakup sebagai perluasan F-01/F-14. |
| Creator/KOL discovery, benchmark set lanjutan, ROI automation | V3 | Hanya dataset yang sah; tidak membangun ulang dari API yang melarang. |

## 2.5 Matriks ketersediaan platform (rencana, bukan janji)

Tabel ini adalah **rencana cakupan**. Semua izin, scope, kuota, dan retensi wajib diverifikasi ulang di dokumentasi resmi sebelum adapter dibangun.

| Platform | Sumber yang direncanakan | Data yang mungkin | Batas akses | Fase | Status verifikasi |
|---|---|---|---|---|---|
| YouTube | YouTube Data API v3; YouTube Analytics API via OAuth | Metadata publik channel/video, jumlah suka/komentar/view; watch time dan audiens untuk channel sendiri | API key/OAuth, kuota; analitik pemilik butuh OAuth | V1 | Belum diverifikasi ulang |
| Instagram | Instagram Graph/Platform API | Insight akun Professional dan media yang diotorisasi | Akun Business/Creator milik/terotorisasi; review aplikasi dapat berlaku | V1 | Belum diverifikasi ulang |
| Facebook | Meta Graph API + Page Insights | Performa Page dan post yang diotorisasi | Page/aset terotorisasi; izin/review | V1 | Belum diverifikasi ulang |
| TikTok | TikTok Display API; TikTok Business API bila disetujui | Profil/video akun terotorisasi; laporan bisnis | Pendaftaran aplikasi, OAuth, persetujuan scope/produk; batasan untuk discovery/ranking pihak ketiga | V1 setelah disetujui | Belum diverifikasi ulang |
| LinkedIn | LinkedIn Community Management API | Metrik Page/post untuk aplikasi yang disetujui | Akses terbatas, review kemitraan; profil pribadi dibatasi | V1 setelah disetujui | Belum diverifikasi ulang |
| Threads | Threads API | Profil/post dan insight terbatas akun terotorisasi | Setup Meta, OAuth, ketersediaan fitur | V2/V3 | Belum diverifikasi ulang |
| Pinterest | Pinterest API v5 | Pin/board dan analitik akun bisnis | Aplikasi developer, OAuth, scope disetujui | V2/V3 | Belum diverifikasi ulang |
| Bluesky | AT Protocol public API | Profil/post publik dan hitungan interaksi publik | Rate limit, ketentuan layanan; tidak ada reach/impressions privat | V2/V3 | Belum diverifikasi ulang |
| X | X API | Data bergantung tier | Jangan asumsikan gratis; baca dapat berbayar/terbatas | Di luar cakupan awal | Tidak direncanakan untuk MVP/V1 |
| Manual / CSV / XLSX / Demo | Internal | Semua metrik yang disediakan pengguna, berlabel sumbernya | Kualitas bergantung data pengguna; tidak memverifikasi kebenaran platform | MVP | Siap secara desain |

## 2.6 Aturan lingkup

- Menambah platform atau memperluas metrik yang diambil adalah perubahan lingkup bila belum tercantum di tabel dan spec.
- Fitur V2/V3 tetap memiliki spec agar keputusan MVP tidak menutup jalannya, tetapi tidak dibangun lebih awal tanpa persetujuan.
- “Didukung” berarti ada jalur data yang sah dan teruji, bukan sekadar ada tombol.
