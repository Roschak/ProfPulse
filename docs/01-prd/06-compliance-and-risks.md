# 6. Kepatuhan dan Risiko

> **Peringatan:** Ketentuan API, nama metrik, scope, kuota, dan persyaratan review dapat berubah. Dokumen ini mencatat risiko dan kontrol, bukan jaminan akses. Verifikasi ulang dokumentasi resmi sebelum membangun atau mengaktifkan setiap adapter.

## 6.1 Batas kepatuhan yang tidak boleh dilanggar

1. Tidak ada pengambilan data dari halaman yang memerlukan login, token sesi yang tidak sah, atau mekanisme bypass rate limit.
2. Tidak ada penggunaan data API untuk tujuan yang dilarang ketentuan penyedia, termasuk membangun ranking/discovery kreator dari API yang melarangnya.
3. Hanya scope minimum yang diminta saat OAuth; scope yang tidak dibutuhkan tidak boleh diminta.
4. Data yang tidak diperlukan tidak dikumpulkan; caption dan metadata disimpan hanya bila diperlukan untuk fitur yang disetujui.
5. Pengguna dapat memutus koneksi, mencabut akses, mengekspor, dan menghapus data sesuai kebijakan retensi.
6. Tidak ada klaim pasti tentang fake follower, fraud, atau sebab-akibat performa tanpa metode tervalidasi dan bukti yang ditampilkan.
7. Kepatuhan spesifik seperti GDPR, UU PDP Indonesia, atau standar lain wajib dikonfirmasi pengguna (OQ-15) sebelum produksi.

## 6.2 Ketentuan per platform: daftar verifikasi

| Platform / penyedia | Yang wajib diverifikasi sebelum adapter masuk “supported” | Bukti yang disimpan di artefak fitur |
|---|---|---|
| YouTube | Kuota Data API v3, batas penggunaan, syarat YouTube API Services, cakupan YouTube Analytics, kebijakan retensi/penghapusan data API | Tangkapan/tautan dokumentasi versi saat verifikasi, keputusan scope, hasil uji live atau mock yang dilabeli |
| Instagram / Meta | Jenis akun yang diizinkan, izin dan App Review, batas pemakaian, aturan data pengguna | Daftar izin yang disetujui, status review, bukti uji |
| Facebook Page | Izin Page Insights, akses aset, batas data | Sama seperti di atas |
| TikTok | Produk API yang disetujui, scope, larangan penggunaan untuk discovery/ranking pihak ketiga | Surat/persetujuan produk atau catatan penolakan; bila ditolak, adapter tidak diaktifkan |
| LinkedIn | Produk komunitas yang disetujui, batas Page vs profil pribadi | Status aplikasi dan scope |
| Threads | Ketersediaan API dan scope untuk akun | Versi dokumentasi dan hasil uji |
| Pinterest | Akun bisnis, scope, analytics yang tersedia | Versi API dan scope |
| Bluesky | Ketentuan layanan, rate limit, makna metrik publik | Catatan rate limit dan semantik |
| X | Tier dan biaya; jangan diasumsikan gratis | Keputusan lingkup |
| Penyedia unified (Upload-Post, PostPeer, Rizamo, Ayrshare, Phyllo) | Paket gratis/berbayar, cakupan metrik, hak penggunaan komersial, retensi, kepemilikan data, izin untuk benchmarking/discovery | Perbandingan kebutuhan vs ketentuan; tidak dipakai bila metrik/hak tidak cocok |

Adapter yang belum lolos verifikasi berada pada status `belum didukung` walau kode mock-nya ada. Data mock tidak boleh diberi label `official_api`.

## 6.3 Register risiko

| ID | Risiko | Peluang | Dampak | Kontrol / mitigasi | Pemicu eskalasi | Pemilik |
|---|---|---|---|---|---|---|
| R-01 | Ketentuan API berubah atau fitur ditarik | Tinggi | Tinggi | Adapter modular, capability catalog, kill switch per adapter, data valid tetap tersedia | Perubahan dokumen resmi/penolakan review | Produk + teknis |
| R-02 | Aplikasi ditolak review platform | Tinggi | Tinggi | Utamakan YouTube API key + OAuth, jalur impor/demo; jangan menjanjikan platform sebelum disetujui | Penolakan review | Produk |
| R-03 | Kuota API habis / rate limit | Sedang | Sedang | Antrean, backoff, caching, batas sinkron, tampilkan freshness | Lonjakan 429 | Teknis |
| R-04 | Data pribadi atau token bocor | Rendah–sedang | Sangat tinggi | Enkripsi, secret manager, RBAC, redaksi log, audit, rotasi | Temuan scan/insiden | Teknis |
| R-05 | Metrik salah dihitung karena missing dianggap nol | Sedang | Tinggi | Model tiga keadaan, uji properti formula, audit E2E | Temuan selisih | QA |
| R-06 | Perbandingan lintas platform menyesatkan | Sedang | Tinggi | Compatibility engine, peringatan, blokir ranking gabungan | Permintaan fitur ranking gabungan | Produk |
| R-07 | Impor berisi data berbahaya (formula injection, file rusak) | Sedang | Tinggi | Validasi tipe/ukuran, parsing aman, escape ekspor | Unggahan ditolak | Teknis |
| R-08 | Sinkronisasi gagal menimpa data valid dengan nol/kosong | Sedang | Tinggi | Tulis hanya setelah validasi; snapshot append-only; alert kegagalan | Job gagal | Teknis |
| R-09 | Pengguna mengira ProfPulse Score adalah skor resmi | Sedang | Sedang | Label “ProfPulse Score”, penjelasan bobot, confidence terpisah | Keluhan pengguna | Produk |
| R-10 | AI mengarang metrik atau sebab-akibat | Sedang | Tinggi | Hanya data yang diberikan, output terstruktur dengan sitasi, validasi angka, label observasi/hipotesis | Output tanpa sitasi | Produk + QA |
| R-11 | Discovery melanggar ketentuan API | Sedang | Tinggi | Dataset terpisah dengan dasar hak penggunaan; review legal sebelum V3 | Sumber tidak jelas | Produk |
| R-12 | Data hilang karena penghapusan tanpa backup | Rendah | Tinggi | Konfirmasi, soft-delete bila disetujui, ekspor sebelum hapus, backup teruji | Permintaan hapus | Teknis |
| R-13 | Scope creep dari fitur V2/V3 masuk MVP | Sedang | Sedang | Roadmap dan gate rilis; change request | Permintaan di luar spec | Produk |
| R-14 | Nilai tukar/format angka salah di ekspor | Sedang | Sedang | Format locale dan nilai mentah dipisah; uji round-trip | Selisih ekspor | QA |

## 6.4 Kontrol wajib untuk klaim produk

Larangan teks dan klaim berikut berlaku di UI, onboarding, laporan, dan materi pemasaran:

- “Analisis semua profil publik secara lengkap dan gratis.” → Gunakan penjelasan matriks ketersediaan.
- “Fake follower: 37%.” → Gunakan “Sinyal untuk ditinjau” dengan bukti dan batas.
- “Post ini viral karena waktu posting.” → Gunakan “Post ini memiliki performa tinggi; penyebabnya belum dapat disimpulkan dari data ini.”
- “Skor resmi platform.” → Gunakan “ProfPulse Score (skor internal)”.

## 6.5 Verifikasi sebelum implementasi

Checklist minimum sebelum adapter platform atau fitur AI dimulai:

- [ ] Tautan dokumentasi resmi terbaru dan tanggal verifikasi dicatat.
- [ ] Scope/izin minimum dan alasan masing-masing dicatat.
- [ ] Data yang diambil dipetakan ke metrik kanonik; yang tidak tersedia ditandai `unsupported`.
- [ ] Batas penggunaan, retensi, dan penghapusan dipahami.
- [ ] Apakah penggunaan untuk analitik/benchmarking/discovery diizinkan sudah dinilai.
- [ ] Rencana uji live dan fallback mock disepakati; mock tidak diberi label resmi.
- [ ] Risiko baru ditambahkan ke register atau risiko lama diperbarui.
