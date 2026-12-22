# 07 — Protokol Pengujian

## 1. Piramida dan jenis uji

| Jenis | Tujuan | Kapan wajib |
|---|---|---|
| **Unit** | Logika murni: formula, validasi, mapping, aturan status. | Semua logika non-trivial (formula, uang, parser, izin). |
| **Properti/fuzz ringan** | Menjamin invarian: tidak ada NaN/Infinity, total = jumlah bagian, round-trip ekspor. | Formula, agregasi, parser impor, format angka. |
| **Integrasi** | Kontrak dengan database, queue, storage, layanan internal. | Semua batas data. |
| **Kontrak adapter** | Mapping respons platform ke model kanonik; error/rate limit. | Semua adapter; boleh mock bila live belum tersedia, wajib berlabel. |
| **E2E** | Alur pengguna dari titik masuk sampai data tersimpan/terbaca/ekspor. | Minimal satu alur utama + jalur gagal + kasus batas per fitur. |
| **Aksesibilitas** | Keyboard, fokus, label, kontras, status tidak hanya warna. | Semua fitur UI; otomatis + manual. |
| **Keamanan** | Auth, RBAC, isolasi workspace, input berbahaya, kebocoran rahasia. | Semua fitur yang menyentuh data/pengguna. |
| **Regresi** | Fitur sebelumnya tetap berfungsi. | Setiap fitur setelah yang pertama. |
| **Performa** | Target NFR untuk operasi kritis. | Fitur yang menangani volume besar (impor, tabel, dashboard, kalkulasi). |

## 2. Data uji

- Gunakan fixture deterministik dengan tanggal dan nilai yang diketahui; jangan bergantung pada data produksi.
- Sertakan keluarga kasus: normal, nol valid, missing, unsupported, parsial, konflik sumber, demo+nyata, nilai ekstrem, tanggal batas (zona waktu), duplikat, file rusak, akses lintas workspace.
- Data uji live hanya dengan akun uji yang diizinkan. Bila tidak tersedia, tulis “diuji dengan mock/fixture” dan jangan mengklaim integrasi live.
- Jangan menaruh data pribadi nyata atau token di fixture yang di-commit.

## 3. Lingkungan dan bukti

Setiap bukti uji mencatat:

- ID `AC`/`E2E` yang diuji;
- lingkungan (mesin/CI, URL lokal, commit/versi);
- perintah atau langkah yang dijalankan;
- data yang dipakai (live/mock/fixture/demo);
- hasil aktual (lulus/gagal, output ringkas, tautan file/tangkapan);
- tanggal dan penguji.

Bukti tidak boleh berupa satu kalimat “sudah dites” tanpa jejak. Untuk proyek ini, perintah yang dapat dijalankan ulang lebih baik daripada tangkapan layar saja.

## 4. Kualitas bukti E2E

Sebuah E2E dianggap memadai bila:

1. Dimulai dari titik masuk yang realistis (UI atau endpoint publik dengan sesi), bukan memanggil fungsi internal.
2. Melewati lapisan nyata (rute, validasi, penyimpanan); mock hanya pada dependensi eksternal yang tidak tersedia dan disebut.
3. Memverifikasi efek samping: data tersimpan, status, audit log, file ekspor, atau ketiadaan perubahan.
4. Memeriksa tampilan yang dilihat pengguna untuk angka/status kritis (termasuk `N/A`, parsial, sumber).
5. Untuk jalur gagal, memastikan data valid sebelumnya tetap utuh.

## 5. Matriks uji minimum per jenis fitur

| Jenis fitur | Wajib |
|---|---|
| CRUD/registry | E2E buat/ubah/arsip; validasi input; isolasi workspace; RBAC; duplikat; pencarian/filter. |
| Impor/ekspor | File valid, invalid, campuran; preview tanpa commit; retry idempoten; formula injection; encoding; tanggal/zona waktu. |
| Formula/agregasi | Semua kasus nol/missing/unsupported/parsial; rata-rata vs median; snapshot; konsistensi UI–ekspor; versi formula. |
| Dashboard/visualisasi | Filter mengubah data benar; keadaan kosong/loading/error; label sumber; grafik punya alternatif tabel; angka cocok dengan sumber. |
| Perbandingan | Kompatibel, warning, blocked; data coverage berbeda; median; lintas platform. |
| Auth/koneksi | Connect, callback, state CSRF, scope, token tidak bocor, refresh, revoke, error OAuth. |
| Job/sync | Sukses, sebagian gagal, retry, rate limit 429, timeout, idempotensi, data lama utuh. |
| Alert | Ambang tercapai/tidak; deduplikasi; jendela waktu; bukti pemicu; kanal gagal. |
| AI | Sitasi valid, angka sesuai input, tidak mengarang, penolakan saat data kurang, persetujuan data. |
| Keamanan data | Ekspor, hapus, retensi, akses setelah hapus/revoke, audit log. |

## 6. Regresi

- Sebelum fitur pertama, tetapkan cara menjalankan suite uji. Setiap fitur menambah uji untuk perilakunya.
- Saat fitur baru selesai, jalankan suite penuh bila memungkinkan; bila terlalu lama, jalankan suite terdampak + smoke test alur inti, dan catat cakupan yang tidak dijalankan.
- Bug yang ditemukan saat audit harus mendapat uji regresi yang gagal sebelum perbaikan dan lulus setelah perbaikan (bila memungkinkan).

## 7. Hubungan dengan acceptance

- Setiap `AC` wajib memiliki minimal satu bukti; setiap `E2E` wajib dipetakan ke `AC`/`FR`.
- Uji unit tidak menggantikan E2E untuk acceptance yang menyebut alur pengguna dan tampilan.
- Bila sebuah `AC` tidak dapat diuji di lingkungan saat ini, statusnya “belum terverifikasi”, bukan “lulus”.

## 8. Pelaporan hasil

Gunakan format ringkas di artefak:

```text
| ID | Skenario | Data | Lingkungan | Hasil | Bukti |
|---|---|---|---|---|---|
| E2E-08-02 | Followers 0 → N/A | fixture | lokal/CI | Lulus | perintah + output |
```
