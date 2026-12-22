# PROFPULSE
## Product Requirements Document (PRD)

**Product Type:** Creator Analytics & Valuation Tool  
**Business Model:** One-Time Purchase (Jual Putus)  
**Document Version:** 2.0  
**Status:** Product Specification  
**Target User:** Client / Brand / Business / Creator Research Team

---

# 1. Product Overview

## 1.1. Deskripsi Produk

ProfPulse adalah tools analisis kreator media sosial yang dirancang untuk mengubah data akun kreator menjadi informasi terukur yang dapat digunakan untuk mendukung keputusan bisnis.

Pengguna cukup memasukkan username atau handle akun kreator, memilih platform yang didukung, kemudian sistem akan mengumpulkan data yang tersedia, mengolah metrik performa, dan menghasilkan analisis mengenai:

1. Account Overview & Quality Score.
2. Engagement Metrics.
3. Creator Valuation & Earnings.
4. Audience Insights.

ProfPulse membantu pengguna memahami performa kreator tanpa harus menghitung engagement secara manual, memeriksa banyak postingan satu per satu, atau memperkirakan nilai endorsement hanya berdasarkan jumlah followers.

## 1.2. Masalah yang Ingin Diselesaikan

Proses evaluasi kreator secara manual memiliki beberapa kendala:

- Pengumpulan data dari banyak postingan membutuhkan waktu.
- Perhitungan engagement rate sering dilakukan secara manual.
- Jumlah followers tidak selalu mencerminkan kualitas audiens.
- Brand kesulitan memperkirakan nilai endorsement kreator.
- Data performa akun tersebar dan sulit dibandingkan.
- Perkiraan pendapatan kreator sering tidak memiliki dasar perhitungan yang jelas.

ProfPulse menyediakan satu tempat untuk mengumpulkan, mengolah, dan menyajikan informasi tersebut.

## 1.3. Product Goals

Tujuan utama ProfPulse:

- Mempercepat proses analisis akun kreator.
- Menyediakan metrik engagement yang dapat ditelusuri.
- Memberikan indikator kualitas akun berdasarkan data yang tersedia.
- Menghasilkan estimasi nilai endorsement dan pendapatan dengan asumsi transparan.
- Menyediakan informasi audiens apabila data yang sah tersedia.
- Membantu pengguna membuat keputusan berdasarkan data, bukan sekadar perkiraan subjektif.

## 1.4. Batasan Produk

ProfPulse bukan:

- Social media management platform.
- Tools untuk menjadwalkan atau mempublikasikan konten.
- Platform membership.
- Platform SaaS dengan subscription bulanan.
- Marketplace influencer.
- Sistem pembayaran endorsement.
- Tools untuk membeli followers atau meningkatkan engagement secara otomatis.

Fokus produk adalah **analisis dan valuasi akun kreator**.

---

# 2. Business Model & Product Ownership

## 2.1. Model Penjualan

ProfPulse dikembangkan untuk dijual kepada client sebagai produk jadi dengan sistem pembayaran satu kali.

Ketentuan:

| Komponen | Ketentuan |
|---|---|
| Model penjualan | One-time purchase |
| Membership | Tidak tersedia |
| Subscription | Tidak tersedia |
| Monthly billing | Tidak tersedia |
| Paket Basic/Pro | Tidak diperlukan |
| Pembatasan berdasarkan paket | Tidak tersedia |
| Penggunaan aplikasi | Berdasarkan lisensi dan kesepakatan penjualan |
| Biaya API eksternal | Mengikuti penggunaan dan ketentuan provider |
| Biaya maintenance | Berdasarkan kesepakatan terpisah jika diperlukan |

## 2.2. Kepemilikan dan Operasional

Setelah proses penjualan, client menggunakan aplikasi sesuai ruang lingkup lisensi yang disepakati.

Sistem tetap memerlukan konfigurasi teknis seperti:

- API credentials.
- Apify credentials apabila digunakan.
- Database.
- Server atau hosting.
- Scheduler untuk pembaruan data.
- Monitoring penggunaan API dan scraping.

Biaya infrastruktur dan provider eksternal harus dibedakan dari harga pembelian ProfPulse.

## 2.3. Tidak Ada Sistem Subscription

Jangan membangun fitur berikut:

- Subscription plans.
- Membership tiers.
- Monthly usage billing.
- Payment gateway untuk tagihan berulang.
- Subscription expiration.
- Paket pencarian berdasarkan level akun.
- Halaman upgrade plan.

Apabila diperlukan pembatasan penggunaan, pembatasan hanya berasal dari batas teknis, keamanan, kuota provider, atau konfigurasi administrator.

---

# 3. User Roles

## 3.1. Administrator

Administrator bertugas mengelola konfigurasi dan operasional aplikasi.

Hak akses:

- Mengelola pengguna aplikasi.
- Mengatur koneksi API.
- Mengatur konfigurasi provider.
- Melihat penggunaan Apify.
- Mengelola cache dan data analisis.
- Mengatur parameter valuasi.
- Melihat log aktivitas dan error.
- Mengatur jadwal pembaruan data.

## 3.2. Application User

Pengguna utama yang menggunakan tools untuk menganalisis kreator.

Hak akses:

- Login ke aplikasi.
- Mencari akun kreator.
- Melihat hasil analisis.
- Melihat metrik engagement.
- Melihat estimasi valuasi.
- Melihat audience insights jika tersedia.
- Menyimpan riwayat analisis.
- Membandingkan akun kreator.
- Mengunduh laporan.

Hak akses detail dapat disesuaikan dengan kesepakatan client.

---

# 4. Core Product Modules

ProfPulse memiliki empat modul utama.

## 4.1. Account Overview & Quality Score

### Tujuan

Menyajikan informasi dasar akun dan indikator kualitas akun kreator.

### A. Profile Information

Data yang ditampilkan:

- Profile picture.
- Username.
- Display name.
- Biography.
- Platform.
- Content category / niche.
- Followers / subscribers.
- Following apabila tersedia.
- Total posts atau videos apabila tersedia.
- Account URL.

### B. Content Category

Kategori kreator yang dapat digunakan:

- Beauty.
- Fashion.
- Technology.
- Gaming.
- Lifestyle.
- Food.
- Travel.
- Education.
- Finance.
- Entertainment.
- Fitness.
- Other.

Kategori dapat diperoleh dari data provider atau ditentukan secara manual oleh pengguna apabila sistem tidak dapat mengidentifikasinya.

### C. Account Quality Score

Sistem menghasilkan indikator kualitas akun dalam skala 0–100.

Contoh tampilan:

| Score | Interpretasi |
|---|---|
| 90–100 | Indikator kualitas sangat baik |
| 75–89 | Indikator kualitas baik |
| 60–74 | Perlu diperhatikan |
| 40–59 | Indikator kualitas rendah |
| 0–39 | Membutuhkan pemeriksaan lebih lanjut |

Faktor penilaian yang dapat digunakan:

- Engagement consistency.
- Engagement dibandingkan jumlah followers.
- Konsistensi performa postingan.
- Pola pertumbuhan followers.
- Kualitas dan kelengkapan data.
- Anomali performa yang dapat diamati.

**Ketentuan penting:**

Quality Score bukan bukti bahwa sebuah akun memiliki followers palsu atau bot.

Sistem hanya boleh menyajikan indikasi berdasarkan pola data yang tersedia. Jangan menyatakan akun melakukan pembelian followers tanpa bukti yang dapat diverifikasi.

Setiap hasil harus memiliki:

- Score.
- Interpretasi.
- Faktor penilaian.
- Data pendukung.
- Confidence level.
- Keterbatasan analisis.

---

## 4.2. Engagement Metrics

### Tujuan

Mengukur performa konten dan interaksi audiens terhadap kreator.

### A. Engagement Rate

ProfPulse harus mendukung beberapa metode perhitungan.

**Engagement Rate by Followers**

ER = ((Likes + Comments) / Followers) × 100%

**Engagement Rate by Views**

ER by Views = ((Likes + Comments) / Views) × 100%

Jika tersedia, sistem juga dapat menghitung engagement yang memasukkan shares atau bentuk interaksi lain.

Setiap metode harus ditampilkan dengan label yang jelas. Jangan mencampur formula yang berbeda dalam satu angka tanpa penjelasan.

### B. Average Performance

Sistem menghitung rata-rata performa konten dalam periode analisis.

Metrik:

- Average Likes.
- Average Comments.
- Average Shares.
- Average Views.
- Total Engagement.
- Average Engagement Rate.

### C. Analysis Period

Periode analisis utama:

- Last 7 Days.
- Last 30 Days.
- Last 90 Days.

Periode harus menyesuaikan data yang tersedia.

Jika data tidak mencukupi, tampilkan jumlah postingan yang benar-benar dianalisis.

### D. Growth Chart

Grafik perkembangan akun:

- Follower growth.
- Follower decrease.
- Net follower growth.
- Historical snapshots.

Grafik pertumbuhan hanya boleh dibuat berdasarkan snapshot historis yang benar-benar tersimpan.

Jangan mengarang data pertumbuhan harian jika sistem hanya memiliki satu snapshot terbaru.

---

## 4.3. Valuation & Earnings

### Tujuan

Memberikan estimasi nilai komersial kreator berdasarkan performa konten, ukuran audiens, niche, dan parameter valuasi.

Modul ini merupakan salah satu diferensiasi utama ProfPulse.

### A. Estimated Rate Card

Sistem memperkirakan nilai endorsement kreator berdasarkan format konten.

Contoh format:

- Instagram Feed Post.
- Instagram Reels.
- TikTok Video.
- YouTube Shorts.
- YouTube Dedicated Video.

Informasi yang ditampilkan:

- Estimated minimum rate.
- Estimated average rate.
- Estimated maximum rate.
- Platform.
- Content format.
- Calculation assumptions.
- Confidence level.

Contoh tampilan:

| Content Format | Estimated Rate |
|---|---:|
| Instagram Reels | Rp X – Rp X |
| TikTok Video | Rp X – Rp X |
| YouTube Video | Rp X – Rp X |

Nilai di atas harus dihasilkan oleh model valuasi yang dikonfigurasi berdasarkan benchmark yang dapat dipertanggungjawabkan.

### B. Valuation Factors

Faktor yang dapat digunakan:

- Followers / subscribers.
- Average views.
- Average engagement.
- Engagement consistency.
- Content niche.
- Platform.
- Format konten.
- Geographic market.
- Benchmark harga endorsement.

Niche seperti finance atau technology dapat memiliki nilai komersial yang berbeda dari entertainment. Namun, perbedaan tersebut harus didukung oleh benchmark atau koefisien yang dapat dikonfigurasi, bukan asumsi permanen tanpa sumber.

### C. YouTube Ad Revenue Estimation

Untuk kreator YouTube, sistem dapat memperkirakan potensi pendapatan iklan berdasarkan:

- Estimated monthly views.
- Estimated yearly views.
- Estimated RPM.
- Viewer geography apabila tersedia.
- Content category apabila tersedia.

Formula estimasi:

Estimated Revenue = (Eligible Views / 1,000) × Estimated RPM

Pendapatan ini hanya estimasi.

ProfPulse tidak boleh mengklaim mengetahui pendapatan AdSense aktual apabila tidak memiliki akses sah ke data monetisasi kreator.

### D. Creator Payout Tracking

Fitur ini digunakan untuk mencatat insentif atau pembayaran berbasis performa.

Contoh:

- Rate: Rp50.000 per 1.000 views.
- Recorded Views: 100.000.
- Estimated Incentive: Rp5.000.000.

Formula:

Payout = (Eligible Views / 1,000) × Rate per 1,000 Views

Status pencatatan:

- Pending.
- Calculated.
- Approved.
- Paid.
- Rejected.

Fitur ini merupakan pencatatan internal berdasarkan ketentuan pembayaran yang dimasukkan pengguna.

ProfPulse bukan payment gateway dan tidak melakukan transfer uang.

### E. Financial Data Labels

Setiap nilai keuangan wajib dibedakan menjadi:

1. Estimated Value — hasil perhitungan sistem.
2. User Provided Value — nilai yang dimasukkan pengguna.
3. Actual Value — nilai aktual yang didukung sumber data sah.

Jangan menyamakan estimasi dengan pendapatan aktual.

---

## 4.4. Audience Insights

### Tujuan

Memberikan gambaran karakteristik audiens kreator.

Data yang diharapkan:

- Gender distribution.
- Age distribution.
- Country distribution.
- City distribution.

Contoh visualisasi:

- Gender: Donut Chart.
- Age Range: Bar Chart.
- Country: Geographic Distribution.
- City: Ranked List.

### Data Availability Rules

Informasi demografi tidak selalu tersedia melalui data publik.

Sumber yang dapat digunakan:

- Authorized platform analytics.
- Data yang diunggah pemilik akun.
- Provider resmi atau pihak ketiga dengan akses dan dasar penggunaan yang sah.

Jika data tidak tersedia, sistem menampilkan:

**Audience data unavailable.**

Jangan membuat estimasi demografi hanya berdasarkan username, foto profil, atau asumsi kategori konten.

Setiap informasi audiens harus mencantumkan sumber dan status datanya.

---

# 5. Main Application Workflow

## 5.1. Workflow Overview

Alur utama aplikasi:

1. User membuka aplikasi.
2. User melakukan login.
3. User masuk ke Dashboard.
4. User memilih platform.
5. User memasukkan username kreator.
6. Sistem memvalidasi username.
7. Sistem memeriksa database dan cache.
8. Jika data masih relevan, sistem menggunakan data tersimpan.
9. Jika data belum tersedia atau sudah kedaluwarsa, sistem mengambil data dari provider yang dikonfigurasi.
10. Sistem menyimpan raw data dan metadata sumber.
11. Formula Engine mengolah data.
12. Valuation Engine menghitung estimasi nilai.
13. Sistem menyusun hasil analisis.
14. User melihat Creator Analytics Dashboard.
15. User dapat membandingkan, menyimpan, atau mengekspor hasil analisis.

## 5.2. Detailed Workflow

### Step 1 — Authentication

User membuka aplikasi dan melakukan login.

Sistem memvalidasi:

- Email atau username.
- Password.
- Status akun.
- Role pengguna.

Setelah berhasil, user diarahkan ke dashboard utama.

### Step 2 — Dashboard

Dashboard menampilkan:

- Search Creator.
- Recent Analyses.
- Total Profiles Analyzed.
- Supported Platforms.
- Quick Access.
- Data Update Information.

Dashboard bukan social media monitoring feed. Fokusnya adalah memulai analisis dan mengakses hasil analisis sebelumnya.

### Step 3 — Creator Search

User memasukkan:

- Platform.
- Username / Handle.

Contoh:

`@creatorname`

Sistem melakukan validasi format dan memeriksa apakah akun ditemukan.

Jika username tidak valid atau akun tidak ditemukan, tampilkan pesan kesalahan yang jelas.

### Step 4 — Data Availability Check

Sebelum mengambil data baru, sistem memeriksa database.

Kondisi:

**A. Data masih tersedia dan fresh**

Sistem menggunakan data tersimpan.

**B. Data tersedia tetapi stale**

Sistem dapat menggunakan data sebelumnya sambil menjadwalkan pembaruan, atau memperbaruinya sesuai kebutuhan.

**C. Data belum tersedia**

Sistem memulai proses pengumpulan data.

**D. Provider gagal mengambil data**

Sistem menampilkan status kegagalan dan tidak membuat angka palsu.

### Step 5 — Data Collection

Data diambil melalui sumber yang tersedia dan diizinkan.

Sumber potensial:

- YouTube Data API.
- Instagram Graph API.
- API resmi platform lainnya.
- Third-party data provider.
- Apify Actors yang sesuai dengan kebijakan platform dan ketentuan provider.
- Data impor yang diberikan pemilik akun.

Pengumpulan data harus memperhatikan:

- Platform Terms of Service.
- Privacy requirements.
- API rate limits.
- Data permissions.
- Provider usage limits.

Tidak boleh mengandalkan bypass login, CAPTCHA, rate limit, atau sistem anti-bot.

### Step 6 — Data Normalization

Data dari setiap platform memiliki struktur berbeda.

Karena itu, sistem harus mengubah data ke struktur internal yang seragam.

Contoh struktur:

- Platform.
- Username.
- Profile Name.
- Followers.
- Following.
- Total Posts.
- Post ID.
- Post URL.
- Published Date.
- Likes.
- Comments.
- Shares.
- Views.
- Data Source.
- Retrieved At.

Field yang tidak tersedia harus bernilai null atau unavailable, bukan diisi angka buatan.

### Step 7 — Formula Engine

Sistem menghitung:

- Engagement Rate.
- Average Likes.
- Average Comments.
- Average Views.
- Average Shares.
- Total Engagement.
- Growth Metrics jika ada snapshot historis.
- Quality Score.

Setiap hasil perhitungan harus memiliki formula dan data sumber yang dapat dilacak.

### Step 8 — Valuation Engine

Sistem menggunakan hasil analisis untuk menghasilkan:

- Estimated Endorsement Rate.
- Estimated Content Value.
- Estimated YouTube Ad Revenue.
- Creator Payout Calculation.

Parameter valuasi disimpan sebagai konfigurasi backend.

Parameter tidak boleh tersebar sebagai angka hardcoded di frontend.

### Step 9 — Audience Insights Processing

Sistem memeriksa apakah data audiens tersedia.

Jika tersedia dan memiliki sumber yang sah, data diproses dan ditampilkan.

Jika tidak tersedia, tampilkan status unavailable.

### Step 10 — Result Dashboard

Sistem menampilkan empat modul utama:

1. Account Overview & Quality Score.
2. Engagement Metrics.
3. Valuation & Earnings.
4. Audience Insights.

Setiap modul memiliki indikator data:

- Available.
- Estimated.
- User Provided.
- Unavailable.
- Stale.

### Step 11 — Save Analysis

Hasil analisis disimpan ke database.

Informasi yang disimpan:

- Profile reference.
- Analysis timestamp.
- Raw data reference.
- Calculated metrics.
- Valuation result.
- Data source.
- Data freshness.
- Formula/model version.

### Step 12 — Export Report

User dapat mengunduh hasil analisis dalam format:

- PDF.
- Excel.

Isi laporan:

- Profile Overview.
- Quality Score.
- Engagement Metrics.
- Growth Information.
- Estimated Rate Card.
- Estimated Earnings.
- Audience Insights jika tersedia.
- Methodology.
- Data Sources.
- Analysis Timestamp.
- Limitations.

---

# 6. Data Collection Architecture

## 6.1. Architecture Principles

Pengumpulan data harus efisien dan tidak melakukan scraping berulang tanpa kebutuhan.

Prinsip:

- Database-first.
- Cache-first.
- Provider abstraction.
- Scheduled refresh.
- Request deduplication.
- Usage monitoring.
- Budget guard.
- Error handling.

## 6.2. Recommended Data Pipeline

User Request  
→ Search Validation  
→ Cache Check  
→ Database Check  
→ Data Provider  
→ Raw Data Storage  
→ Normalization  
→ Formula Engine  
→ Valuation Engine  
→ Result Storage  
→ Dashboard.

## 6.3. Provider Abstraction

Jangan menghubungkan frontend langsung dengan Apify.

Buat service layer agar provider dapat diganti tanpa mengubah keseluruhan aplikasi.

Contoh:

- YouTubeProvider.
- InstagramProvider.
- TikTokProvider.
- ApifyProvider.
- ManualImportProvider.

Masing-masing provider memiliki kontrak internal yang sama untuk pengembalian data.

## 6.4. Apify Usage Optimization

Apabila Apify digunakan, sistem harus memiliki pengelolaan penggunaan credits.

Ketentuan:

1. Jangan menjalankan Actor setiap kali dashboard dibuka.
2. Periksa cache sebelum menjalankan Actor.
3. Gunakan hasil pengambilan sebelumnya apabila masih relevan.
4. Hindari pengambilan akun yang sama secara bersamaan.
5. Batasi jumlah postingan yang diambil sesuai kebutuhan analisis.
6. Simpan hasil Actor di database.
7. Gunakan scheduler untuk pembaruan.
8. Catat estimasi dan penggunaan aktual.
9. Sediakan batas penggunaan internal.
10. Hentikan pekerjaan otomatis apabila anggaran operasional mencapai batas yang ditentukan.

### Internal Budget Guard

| Usage Level | System Behavior |
|---|---|
| 0–49% | Operasional normal |
| 50–74% | Kurangi pekerjaan nonprioritas |
| 75–89% | Prioritaskan pembaruan penting |
| 90–99% | Hentikan scraping otomatis non-esensial |
| 100% atau budget exhausted | Gunakan data tersimpan sampai kuota tersedia kembali |

Angka tersebut adalah kebijakan internal yang dapat dikonfigurasi, bukan batas resmi Apify.

---

# 7. Data Freshness & Caching

Setiap jenis data memiliki kebijakan pembaruan yang berbeda.

Nilai berikut adalah konfigurasi awal yang dapat disesuaikan.

| Data | Suggested Freshness |
|---|---|
| Profile Metadata | 7 hari |
| Followers Count | 24–72 jam |
| Content List | 24–48 jam |
| Post Metrics | 48–72 jam |
| Historical Snapshots | Berdasarkan jadwal pengambilan |
| Audience Demographics | Sesuai ketersediaan sumber |

Sistem harus menyimpan:

- Last fetched.
- Last updated.
- Provider source.
- Data freshness status.

Data lama tetap dapat ditampilkan, tetapi harus diberi label stale.

---

# 8. Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-001 | User dapat login ke aplikasi | High |
| FR-002 | User dapat memilih platform | High |
| FR-003 | User dapat mencari kreator berdasarkan username | High |
| FR-004 | Sistem memvalidasi username | High |
| FR-005 | Sistem mengambil profile information | High |
| FR-006 | Sistem menyimpan hasil pengumpulan data | High |
| FR-007 | Sistem menghitung engagement rate | High |
| FR-008 | Sistem menghitung rata-rata performa konten | High |
| FR-009 | Sistem menghasilkan Account Quality Score | High |
| FR-010 | Sistem menghitung estimated endorsement rate | High |
| FR-011 | Sistem memperkirakan YouTube Ad Revenue jika data tersedia | Medium |
| FR-012 | Sistem mencatat Creator Payout | Medium |
| FR-013 | Sistem menampilkan Audience Insights jika tersedia | Medium |
| FR-014 | Sistem menampilkan Growth Chart berdasarkan snapshot | Medium |
| FR-015 | User dapat menyimpan riwayat analisis | High |
| FR-016 | User dapat membandingkan profil kreator | Medium |
| FR-017 | User dapat mengekspor PDF | Medium |
| FR-018 | User dapat mengekspor Excel | Medium |
| FR-019 | Administrator dapat mengelola API configuration | High |
| FR-020 | Administrator dapat memonitor penggunaan provider | High |
| FR-021 | Sistem memiliki cache dan deduplication | High |
| FR-022 | Sistem memiliki error logging | High |
| FR-023 | Sistem memiliki configurable budget guard | High |
| FR-024 | Sistem tidak memiliki subscription atau membership billing | High |

---

# 9. Non-Functional Requirements

## 9.1. Performance

- Dashboard harus responsif.
- Hasil analisis tersimpan harus dapat dibuka tanpa melakukan scraping ulang.
- Proses pengambilan data harus berjalan secara asynchronous apabila membutuhkan waktu.
- User dapat melihat status proses analisis.
- Sistem harus mencegah request duplikat untuk akun dan pekerjaan yang sama.

## 9.2. Security

- API credentials hanya disimpan di backend.
- Password disimpan menggunakan hashing yang aman.
- Endpoint memiliki authentication dan authorization.
- Database memiliki kontrol akses.
- Penggunaan API tercatat.
- User tidak dapat mengakses data yang bukan haknya.
- Sensitive configuration tidak boleh dikirim ke frontend.

## 9.3. Reliability

- Sistem harus menangani kegagalan provider.
- Sistem tidak boleh menghasilkan data palsu ketika provider gagal.
- Data lama dapat digunakan jika tersedia dengan label freshness yang sesuai.
- Proses background job harus memiliki retry policy yang terbatas.
- Semua error penting tercatat.

## 9.4. Scalability

Arsitektur harus memungkinkan penambahan platform dan provider baru tanpa merombak keseluruhan sistem.

---

# 10. Recommended Technology Stack

Stack berikut merupakan rekomendasi awal, bukan kewajiban apabila client sudah memiliki ketentuan teknologi sendiri.

| Layer | Technology |
|---|---|
| Frontend | Next.js / React |
| Styling | Tailwind CSS |
| Backend | Python FastAPI |
| Data Processing | Python |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Cache | Redis |
| Background Jobs | Celery |
| Scheduler | Celery Beat |
| Data Provider | Official APIs / Authorized Providers / Apify |
| Charts | Recharts |
| Export PDF | Report generation service |
| Export Excel | Pandas / OpenPyXL |
| Testing | Pytest |
| Deployment | VPS / Cloud Server sesuai infrastruktur client |

## 10.1. Architecture Separation

Frontend bertanggung jawab untuk:

- Dashboard.
- Search interface.
- Data visualization.
- Analysis history.
- Export interface.

Backend bertanggung jawab untuk:

- Authentication.
- Provider integration.
- Data collection.
- Data normalization.
- Formula calculations.
- Valuation calculations.
- Data persistence.
- Background jobs.
- Usage monitoring.

Database bertanggung jawab untuk menyimpan:

- User records.
- Creator profiles.
- Content records.
- Analysis history.
- Metrics.
- Valuation results.
- Provider logs.
- Usage records.

---

# 11. Database Design

Struktur awal database yang direkomendasikan.

## 11.1. users

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| name | VARCHAR | User name |
| email | VARCHAR | Login email |
| password_hash | TEXT | Hashed password |
| role | VARCHAR | Admin / User |
| created_at | TIMESTAMP | Creation date |

## 11.2. platforms

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| name | VARCHAR | Platform name |
| is_active | BOOLEAN | Availability |

## 11.3. creator_profiles

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| platform_id | UUID | Platform reference |
| username | VARCHAR | Creator username |
| display_name | VARCHAR | Display name |
| profile_image | TEXT | Image reference |
| biography | TEXT | Bio |
| category | VARCHAR | Content niche |
| followers | BIGINT | Follower count |
| following | BIGINT | Following count |
| total_posts | BIGINT | Total posts |
| profile_url | TEXT | Profile URL |
| last_fetched_at | TIMESTAMP | Last retrieval |

Unique constraint: platform_id + normalized username.

## 11.4. creator_contents

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| creator_id | UUID | Creator reference |
| external_content_id | VARCHAR | Provider content ID |
| content_url | TEXT | Content URL |
| content_type | VARCHAR | Post / Reel / Video |
| published_at | TIMESTAMP | Publication date |
| likes | BIGINT | Likes |
| comments | BIGINT | Comments |
| shares | BIGINT | Shares |
| views | BIGINT | Views |
| retrieved_at | TIMESTAMP | Retrieval date |

## 11.5. creator_snapshots

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| creator_id | UUID | Creator reference |
| followers | BIGINT | Follower snapshot |
| following | BIGINT | Following snapshot |
| total_posts | BIGINT | Post count |
| recorded_at | TIMESTAMP | Snapshot date |

## 11.6. creator_analyses

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| creator_id | UUID | Creator reference |
| requested_by | UUID | User reference |
| analysis_period | VARCHAR | 7 / 30 / 90 days |
| quality_score | DECIMAL | Quality score |
| confidence_level | VARCHAR | Confidence |
| average_likes | DECIMAL | Average likes |
| average_comments | DECIMAL | Average comments |
| average_views | DECIMAL | Average views |
| engagement_rate | DECIMAL | ER |
| data_status | VARCHAR | Data availability |
| analyzed_at | TIMESTAMP | Analysis date |

## 11.7. creator_valuations

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| analysis_id | UUID | Analysis reference |
| content_format | VARCHAR | Format |
| minimum_rate | DECIMAL | Estimated minimum |
| average_rate | DECIMAL | Estimated average |
| maximum_rate | DECIMAL | Estimated maximum |
| currency | VARCHAR | Currency |
| methodology_version | VARCHAR | Model version |
| assumptions | JSONB | Calculation assumptions |
| confidence_level | VARCHAR | Confidence |

## 11.8. audience_insights

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| creator_id | UUID | Creator reference |
| source | VARCHAR | Data source |
| demographic_type | VARCHAR | Gender / Age / Country / City |
| demographic_value | VARCHAR | Segment |
| percentage | DECIMAL | Percentage |
| retrieved_at | TIMESTAMP | Retrieval date |

## 11.9. payout_records

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| creator_id | UUID | Creator reference |
| campaign_name | VARCHAR | Campaign |
| eligible_views | BIGINT | Eligible views |
| rate_per_1000 | DECIMAL | Payout rate |
| calculated_amount | DECIMAL | Calculated payout |
| status | VARCHAR | Payment record status |
| created_at | TIMESTAMP | Creation date |

## 11.10. provider_usage_logs

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| provider_name | VARCHAR | Provider |
| actor_name | VARCHAR | Actor / service |
| request_type | VARCHAR | Operation |
| estimated_usage | DECIMAL | Estimated usage |
| actual_usage | DECIMAL | Actual usage |
| status | VARCHAR | Success / Failed |
| created_at | TIMESTAMP | Usage timestamp |

## 11.11. provider_configurations

| Field | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| provider_name | VARCHAR | Provider |
| is_enabled | BOOLEAN | Active status |
| configuration | JSONB | Non-secret configuration |
| credential_reference | TEXT | Secure secret reference |
| updated_at | TIMESTAMP | Update date |

API secrets must be stored in a secure secret manager or protected server-side configuration, not exposed through ordinary frontend-readable records.

---

# 12. API Contract

Contoh endpoint backend yang direkomendasikan.

## Authentication

- POST `/api/auth/login`
- POST `/api/auth/logout`
- GET `/api/auth/me`

## Creator Search

- POST `/api/creators/search`
- GET `/api/creators/{id}`
- GET `/api/creators/{id}/contents`

## Analysis

- POST `/api/analyses`
- GET `/api/analyses/{id}`
- GET `/api/creators/{id}/analyses`

## Metrics

- GET `/api/creators/{id}/metrics`
- GET `/api/creators/{id}/growth`

## Valuation

- GET `/api/creators/{id}/valuation`
- POST `/api/creators/{id}/payouts`
- GET `/api/creators/{id}/payouts`

## Audience

- GET `/api/creators/{id}/audience`

## Export

- GET `/api/analyses/{id}/export/pdf`
- GET `/api/analyses/{id}/export/excel`

## Administrator

- GET `/api/admin/provider-usage`
- GET `/api/admin/provider-configurations`
- PATCH `/api/admin/provider-configurations/{id}`
- GET `/api/admin/jobs`
- GET `/api/admin/system-health`

Semua endpoint harus memiliki validasi input, authorization, error handling, dan dokumentasi response.

---

# 13. UI/UX Requirements

## 13.1. Main Navigation

Navigasi utama:

1. Dashboard.
2. Creator Search.
3. Analysis History.
4. Creator Comparison.
5. Settings.

Menu administrator:

1. Provider Configuration.
2. Usage Monitoring.
3. Background Jobs.
4. User Management.
5. System Logs.

## 13.2. Dashboard

Komponen:

- Search Creator.
- Recently Analyzed.
- Supported Platforms.
- Analysis Summary.
- Recent Activity.

## 13.3. Creator Analysis Page

Struktur halaman:

**Header**
- Profile picture.
- Username.
- Platform.
- Followers.
- Category.
- Analysis date.

**Section 1: Account Overview**
- Profile information.
- Quality Score.
- Score explanation.

**Section 2: Engagement**
- Engagement Rate.
- Average Likes.
- Average Comments.
- Average Views.
- Growth Chart.

**Section 3: Valuation**
- Estimated Rate Card.
- Estimated Ad Revenue.
- Creator Payout Records.

**Section 4: Audience Insights**
- Gender.
- Age.
- Country.
- City.

**Footer**
- Data sources.
- Last updated.
- Confidence level.
- Methodology.
- Limitations.

## 13.4. UI States

Setiap halaman harus memiliki:

- Loading state.
- Empty state.
- Error state.
- Data unavailable state.
- Stale data state.
- Success state.

Jangan menampilkan grafik kosong seolah-olah memiliki data.

---

# 14. Creator Comparison

Fitur ini memungkinkan pengguna membandingkan beberapa kreator dalam satu tampilan.

Perbandingan meliputi:

- Followers.
- Engagement Rate.
- Average Views.
- Average Likes.
- Average Comments.
- Quality Score.
- Estimated Rate Card.

Ketentuan:

- Perbandingan harus menggunakan periode analisis yang sama.
- Perbedaan platform harus diberi label.
- Perbedaan ketersediaan data harus ditampilkan.
- Data estimasi harus dibedakan dari data aktual.

---

# 15. Data Integrity & Calculation Rules

## 15.1. General Rules

- Jangan mengisi field kosong dengan nilai buatan.
- Jangan menganggap unavailable sama dengan nol.
- Jangan menggunakan followers terbaru untuk menghitung ER konten lama tanpa mendokumentasikan metode yang digunakan.
- Jangan mencampur data dari periode berbeda tanpa label.
- Simpan sumber data setiap hasil analisis.
- Simpan versi formula yang digunakan.
- Simpan waktu pengambilan data.

## 15.2. Missing Data

Jika jumlah views tidak tersedia, sistem tidak boleh menghitung ER by Views.

Jika jumlah shares tidak tersedia, sistem tetap boleh menghitung ER menggunakan likes dan comments dengan formula yang sesuai.

Jika historical snapshots tidak tersedia, growth chart harus menampilkan bahwa data historis belum mencukupi.

## 15.3. Confidence Levels

Setiap analisis dapat menggunakan tingkat kepercayaan:

- High.
- Medium.
- Low.
- Insufficient Data.

Confidence ditentukan oleh kelengkapan, kebaruan, dan kualitas sumber data, bukan sekadar besarnya nilai engagement.

---

# 16. Acceptance Criteria

Produk dianggap memenuhi kebutuhan utama apabila:

1. User dapat login.
2. User dapat memilih platform.
3. User dapat memasukkan username kreator.
4. Sistem dapat memvalidasi akun.
5. Sistem dapat mengambil data dari provider yang sudah dikonfigurasi.
6. Sistem dapat menyimpan hasil pengambilan data.
7. Sistem dapat menampilkan Account Overview.
8. Sistem dapat menghitung Engagement Metrics dengan formula yang benar.
9. Sistem dapat menampilkan Quality Score beserta penjelasannya.
10. Sistem dapat menghitung estimasi endorsement.
11. Sistem dapat menghitung estimasi YouTube revenue jika data pendukung tersedia.
12. Sistem dapat mencatat payout berdasarkan aturan yang dimasukkan pengguna.
13. Sistem dapat menampilkan Audience Insights apabila sumber sah tersedia.
14. Sistem dapat menyimpan riwayat analisis.
15. Sistem dapat membandingkan kreator.
16. Sistem dapat mengekspor PDF dan Excel.
17. Sistem tidak menjalankan scraping berulang tanpa kebutuhan.
18. Sistem memiliki monitoring penggunaan provider.
19. Sistem tidak menampilkan estimasi sebagai pendapatan aktual.
20. Sistem tidak memiliki membership atau subscription billing.

---

# 17. Development Phases

## Phase 1 — Foundation

- Project setup.
- Authentication.
- Database setup.
- Dashboard layout.
- Platform architecture.
- Provider abstraction.

**Output:** Fondasi aplikasi siap dikembangkan.

## Phase 2 — Data Collection

- Creator search.
- Username validation.
- Provider integration.
- Data normalization.
- Database persistence.
- Cache system.
- Usage logging.

**Output:** Sistem dapat mengumpulkan dan menyimpan data kreator.

## Phase 3 — Analytics Engine

- Engagement calculation.
- Average metrics.
- Growth snapshots.
- Quality Score.
- Analysis history.

**Output:** Sistem dapat menganalisis performa akun.

## Phase 4 — Valuation Engine

- Rate card model.
- Platform-specific valuation.
- YouTube revenue estimation.
- Payout calculation.
- Assumption configuration.

**Output:** Sistem dapat menghasilkan estimasi nilai komersial kreator.

## Phase 5 — Audience Insights

- Authorized demographic data integration.
- Audience visualization.
- Data source labels.
- Missing-data handling.

**Output:** Sistem dapat menyajikan informasi audiens jika data tersedia.

## Phase 6 — Reporting & Comparison

- Creator comparison.
- PDF export.
- Excel export.
- Report methodology.
- Analysis history refinement.

**Output:** Sistem dapat digunakan untuk analisis dan pelaporan.

## Phase 7 — Optimization & Deployment

- Performance testing.
- Security testing.
- API usage optimization.
- Budget guard.
- Error monitoring.
- Deployment.
- Documentation.

**Output:** ProfPulse siap diserahkan dan digunakan oleh client.

---

# 18. Out of Scope

Fitur berikut tidak termasuk dalam ruang lingkup versi ini:

- Social media content scheduler.
- Auto-posting.
- Social media inbox management.
- Comment reply automation.
- Influencer marketplace.
- Campaign marketplace.
- Membership system.
- Subscription management.
- Recurring billing.
- Paid user tiers.
- Automated endorsement payments.
- Guaranteed fake follower detection.
- Guaranteed actual creator income detection.

Fitur baru di luar ruang lingkup harus melalui persetujuan perubahan kebutuhan produk.

---

# 19. Final Product Definition

ProfPulse adalah aplikasi Creator Analytics & Valuation yang mengubah data akun media sosial menjadi informasi terukur untuk kebutuhan evaluasi kreator dan pengambilan keputusan bisnis.

Pengguna memasukkan username kreator, kemudian sistem memproses data yang tersedia melalui provider yang telah dikonfigurasi.

Hasil analisis disajikan dalam empat modul utama:

1. **Account Overview & Quality Score** — memahami profil dan indikator kualitas akun.
2. **Engagement Metrics** — mengukur performa dan interaksi konten.
3. **Valuation & Earnings** — memperkirakan nilai endorsement, potensi pendapatan, dan mencatat payout.
4. **Audience Insights** — memahami demografi audiens apabila data yang sah tersedia.

ProfPulse dikembangkan sebagai produk yang dijual secara **one-time purchase**, tanpa membership, subscription, atau recurring billing.

Fokus keberhasilan produk adalah menghasilkan analisis kreator yang efisien, transparan, dapat ditelusuri, dan berguna untuk mendukung keputusan bisnis client.

---

**END OF DOCUMENT**