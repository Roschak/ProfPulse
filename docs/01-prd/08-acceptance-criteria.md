# 8. Acceptance Criteria Induk

Acceptance berikut berasal dari PRD sumber §10 dan diperjelas agar dapat diuji. Acceptance rinci per fitur ada di `spec.md`; tabel ini memastikan tidak ada yang hilang di tingkat produk.

| ID | Kriteria (Given / When / Then) | Fitur utama | Bukti minimal |
|---|---|---|---|
| A01 | **Given** pengguna terautentikasi di workspace, **when** menambah profil dengan platform dan handle tanpa koneksi API, **then** profil tersimpan dan dapat dibuka dengan metrik tak tersedia berlabel, bukan nol. | F-02 | E2E tambah profil manual + tangkapan UI. |
| A02 | **Given** file sesuai template, **when** pengguna mengunggah, melihat preview, dan mengonfirmasi impor, **then** hanya baris valid yang tersimpan dengan `source_type=user_import` dan timestamp; baris invalid dilaporkan. | F-04 | E2E impor sukses + impor dengan error; bukti data tersimpan. |
| A03 | **Given** data profil dan post tersedia, **when** pengguna memilih formula ER, **then** UI menampilkan formula, versi, numerator, denominator, metrik yang disertakan, jumlah post, dan post yang dikecualikan. | F-08 | E2E kalkulator; pemindaian detail perhitungan. |
| A04 | **Given** denominator nol, negatif, hilang, atau bukan angka, **when** ER dihitung, **then** hasil `N/A` dengan alasan; tidak ada `Infinity`, `NaN`, atau `0` palsu. | F-08 | Uji otomatis kasus batas + pemeriksaan UI. |
| A05 | **Given** dashboard berisi data, **when** ditampilkan atau diekspor, **then** platform, rentang tanggal, sumber, dan kesegaran terlihat untuk metrik yang ditampilkan. | F-10 | E2E dashboard + footer ekspor. |
| A06 | **Given** metrik tidak tersedia, **when** pengguna membuka detail, **then** alasan per kategori (tidak didukung, izin, gagal ambil, belum diimpor, tidak dilaporkan) terlihat. | F-07 | E2E detail metrik; kasus missing vs unsupported. |
| A07 | **Given** dua profil dengan formula, platform, atau cakupan metrik berbeda, **when** dibandingkan, **then** peringatan komparabilitas muncul dan ranking gabungan yang menyesatkan diblokir/dinonaktifkan. | F-12 | E2E perbandingan kompatibel vs tidak. |
| A08 | **Given** profil memiliki snapshot bertanggal, **when** grafik histori dibuka, **then** hanya titik yang benar-benar ada yang tampil dan tidak ada riwayat sebelum koleksi/impor pertama yang dikarang. | F-11 | E2E dengan dua snapshot; pemeriksaan titik awal grafik. |
| A09 | **Given** daftar post terfilter, **when** pengguna meranking dan mengekspor, **then** urutan, filter, dan kolom provenance ikut terekspor. | F-09 | E2E ranking + buka file ekspor. |
| A10 | **Given** kampanye dengan anggaran atau total interaksi/views hilang atau nol, **when** total dan biaya dihitung, **then** hasil tidak valid menjadi `N/A` beralasan; angka valid lain tetap benar. | F-13 | E2E CPE/CPV dengan kombinasi nilai. |
| A11 | **Given** sinkronisasi gagal di tengah atau mengembalikan error, **when** proses berakhir, **then** metrik valid terakhir tetap utuh dan kegagalan tercatat. | F-15 | Uji injeksi error + perbandingan snapshot sebelum/sesudah. |
| A12 | **Given** koneksi OAuth aktif, **when** pengguna memutus koneksi, **then** token dicabut, tidak dapat dipakai lagi, dan tidak muncul di log/klien/ekspor. | F-03 | E2E connect → revoke; pemeriksaan log dan penyimpanan. |
| A13 | **Given** laporan berisi data dari beberapa sumber, **when** diekspor, **then** setiap bagian membedakan `official_api`, `third_party_api`, `public_data`, `user_import`, `demo`, dan estimasi; campuran demo dengan nyata tidak disajikan sebagai satu total. | F-14 | E2E laporan multi-sumber + pemeriksaan footer/label. |
| A14 | **Given** ProfPulse Score dihitung, **when** pengguna membuka penjelasan, **then** label skor internal, bobot, komponen, versi, dan confidence tampil; skor bukan skor platform dan pengguna dapat mengubah bobot. | F-18 | E2E skor + ekspor penjelasan. |
| A15 | **Given** adapter platform akan diaktifkan, **when** audit kepatuhan dilakukan, **then** scope, ketentuan, kuota, dan izin penggunaan terdokumentasi; adapter tanpa bukti tetap berstatus belum didukung. | F-21 | Checklist kepatuhan adapter di artefak. |
| A16 | **Given** fitur AI memakai data ProfPulse, **when** ringkasan dihasilkan, **then** setiap klaim data menyitir metrik dan rentang, tidak ada angka karangan, dan hipotesis dibedakan dari observasi. | F-19 | E2E AI + validasi sitasi terhadap data. |
| A17 | **Given** dataset discovery, **when** pengguna mencari/memfilter kreator, **then** hanya dataset dengan dasar penggunaan yang sah yang dipakai dan sumber, tanggal pembaruan, serta batasannya ditampilkan. | F-20 | Audit sumber dataset + E2E pencarian. |
| A18 | **Given** workspace dengan role berbeda, **when** pengguna mencoba ekspor, hapus, atau mengubah data di luar izinnya, **then** akses ditolak; Owner/Admin dapat mengekspor dan menghapus sesuai kebijakan. | F-01 | Uji RBAC + uji isolasi workspace + E2E ekspor/hapus. |

## Aturan penerimaan

- Acceptance dinyatakan lulus hanya jika ada bukti yang dapat diperiksa: hasil uji, tangkapan layar, respons API, log job, atau file ekspor.
- Untuk fitur yang belum dibangun, status acceptance adalah “belum diverifikasi”, bukan “lulus” hanya karena sudah ditulis.
- Acceptance pengguna atas laporan fitur adalah syarat `Selesai`, terpisah dari lulus audit teknis.
