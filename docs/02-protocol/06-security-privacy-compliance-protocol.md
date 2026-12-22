# 06 — Protokol Keamanan, Privasi, dan Kepatuhan

## 1. Model ancaman minimum

| Aset | Ancaman | Kontrol wajib |
|---|---|---|
| Token OAuth/refresh | Pencurian lewat log, XSS, ekspor, repositori | Enkripsi saat disimpan, secret manager, tidak dikirim ke klien, redaksi log, rotasi, akses minimum |
| Data workspace | Akses lintas tenant/role | Cek workspace + role di server pada setiap operasi; ID resource dari workspace lain → 404 |
| File impor/ekspor | File berbahaya, CSV/Formula injection, tautan unduhan bocor | Validasi tipe/ukuran, parsing aman, escape sel, URL unduhan bertanda tangan dan kedaluwarsa |
| Kredensial aplikasi | Hardcode/kebocoran | Env/secret terkelola, scan repositori, rotasi |
| Audit log | Manipulasi | Append-only, akses tulis terbatas, tidak memuat rahasia |
| Data pribadi | Pengumpulan berlebih, retensi terlalu lama | Minimisasi, kebijakan retensi, hapus/ekspor, redaksi |

## 2. Autentikasi dan sesi

- Password (bila dipakai) di-hash dengan algoritma lambat yang direkomendasikan saat implementasi; tidak pernah disimpan/dilog dalam bentuk asli.
- Sesi memakai cookie aman (HttpOnly, Secure, SameSite sesuai desain) atau token yang setara; kedaluwarsa dan pencabutan berlaku di server.
- Tindakan sensitif (hapus workspace, ubah role, putus koneksi) memerlukan konfirmasi dan dapat diaudit.
- Rate limit login dan pemulihan akun mencegah brute force.
- Pesan error login tidak mengungkap apakah email terdaftar.

## 3. Otorisasi

- Role minimum: `owner`, `admin`, `analyst`, `viewer`. Hak efektif ditentukan di server.
- `viewer` hanya membaca dan mengekspor bila diizinkan; tidak dapat mengubah data, anggota, atau koneksi.
- `analyst` dapat mengelola profil, impor, kampanye, analisis tersimpan; tidak dapat mengelola anggota/koneksi/penghapusan workspace kecuali diizinkan eksplisit.
- `owner`/`admin` mengelola anggota, koneksi, kebijakan retensi, dan penghapusan.
- Pemeriksaan kepemilikan resource selalu digabung dengan `workspace_id`; jangan mengandalkan filter di UI.
- Tautan laporan read-only (V2) memakai token acak, hanya baca, dapat dicabut/dikedaluwarsakan, dan tetap tunduk pada kebijakan workspace.

## 4. Manajemen rahasia

- `.env`, token, kunci enkripsi, dan kredensial tidak boleh di-commit, ditempel di artefak, laporan, log, atau pesan chat.
- Token OAuth disimpan terenkripsi; kunci enkripsi dikelola terpisah dari data (KMS/secret manager). Kunci dan versi kunci dicatat untuk rotasi.
- Saat koneksi diputus: hapus/cabut token tersimpan, tandai koneksi `revoked`, hentikan sync, dan catat audit event. Bila platform mendukung revoke di sisi mereka, panggil endpoint revoke.
- Log aplikasi tidak memuat header Authorization, query string berisi token, atau payload mentah. Gunakan allowlist field.

## 5. Data dan privasi

- Kumpulkan hanya field yang diperlukan untuk fitur yang disetujui. Caption boleh disimpan bila dibutuhkan post analyzer; jangan menyimpan data pribadi audiens di luar agregat yang disediakan platform.
- Data audiens hanya dalam bentuk agregat/distribusi yang disediakan API resmi; jangan mencoba mengidentifikasi individu.
- Kebijakan retensi (OQ-04) harus ditetapkan sebelum produksi; sampai itu, default tidak boleh mengklaim kepatuhan tertentu.
- Ekspor dan penghapusan workspace/profil harus dapat dilakukan oleh role berwenang, tercatat, dan diuji end-to-end.
- Backup mengikuti kebijakan retensi dan perlindungan yang sama; prosedur restore diuji.

## 6. Kepatuhan platform

- Hanya endpoint/scope yang diizinkan; tidak ada scraping area login atau bypass rate limit.
- Adapter tidak diaktifkan sebelum checklist kepatuhan di [PRD kepatuhan](../01-prd/06-compliance-and-risks.md) terisi dan diverifikasi.
- Penggunaan data untuk benchmarking/discovery wajib dinilai terhadap ketentuan penyedia. Bila dilarang, data tersebut tidak boleh dipakai untuk fitur itu, walaupun secara teknis bisa.
- Perubahan ketentuan platform harus dapat menonaktifkan adapter tanpa merusak data atau fitur inti.

## 7. AI dan pihak ketiga

- Fitur AI nonaktif secara default sampai workspace menyetujui kebijakan pengiriman data.
- Kirim data minimum yang diperlukan (agregat, bukan data pribadi atau caption mentah bila tidak perlu).
- Output AI divalidasi: angka harus ada dalam data input; setiap klaim data menyitir metrik dan rentang; tidak ada output yang langsung disimpan sebagai metrik resmi.
- Jangan gunakan data pelanggan untuk melatih model tanpa izin eksplisit.

## 8. Checklist audit keamanan per fitur

- [ ] Ada uji akses tanpa sesi → ditolak.
- [ ] Ada uji akses role terlarang → ditolak di server.
- [ ] Ada uji resource workspace lain → tidak ditemukan/ditolak.
- [ ] Ada uji input tidak valid/berbahaya → ditolak dengan aman.
- [ ] Log dan pesan error diperiksa tidak memuat rahasia.
- [ ] Ekspor diperiksa dari formula injection dan kebocoran field sensitif.
- [ ] Token/secret tidak muncul di artefak, test fixture yang di-commit, atau tangkapan layar.
- [ ] Untuk fitur yang menghapus/mencabut: bukti data/token benar-benar tidak dapat diakses setelah aksi.
