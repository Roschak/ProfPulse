# 03 — Protokol Audit End-to-End

## 1. Tujuan dan prinsip

Audit end-to-end memastikan fitur benar-benar memenuhi `spec.md`, bukan hanya “kode sudah ada”. Audit dilakukan terhadap **bukti dan perilaku**, bukan terhadap niat atau ringkasan pelaksana.

Prinsip:

1. **Bukti di atas klaim.** Setiap kesimpulan lulus harus menunjuk bukti yang dapat diperiksa.
2. **Telusuri dua arah.** Dari `FR` ke bukti, dan dari bukti/perilaku ke `FR`/`AC` untuk menemukan kebutuhan yang terlewat.
3. **Uji jalur yang tidak nyaman.** Nol, missing, unsupported, akses ditolak, ID workspace lain, file rusak, error jaringan, retry, duplikat.
4. **Jangan percaya data mock sebagai live.** Semua bukti menyebut sumber data.
5. **Temuan tidak dihapus.** Temuan yang sudah ditutup tetap tercatat dengan bukti perbaikannya.
6. **Independensi bila memungkinkan.** Idealnya auditor berbeda dari pelaksana. Bila tidak memungkinkan, gunakan putaran audit terpisah dengan checklist dan skrip, dan sebutkan keterbatasannya.

## 2. Ruang lingkup audit per fitur

| Dimensi | Yang diperiksa | Contoh bukti |
|---|---|---|
| D1 — Ketertelusuran kebutuhan | Semua `FR` punya `AC`; semua `AC` punya bukti; tidak ada kebutuhan yatim. | Matriks FR→AC→bukti terisi. |
| D2 — Fungsional utama | Alur utama berjalan dari UI/entry point sampai data tersimpan dan terbaca kembali. | Rekaman E2E, respons API, data di DB, ekspor. |
| D3 — Kasus batas dan negatif | Nol, missing, unsupported, parsial, nilai sangat besar/kecil, tanggal batas, duplikat, input invalid. | Hasil uji, tangkapan layar, file ekspor. |
| D4 — Integritas data dan provenance | Tidak ada missing→0; sumber/waktu/scope tersimpan; snapshot append-only; error tidak menimpa data valid. | Query/inspeksi record setelah skenario. |
| D5 — Otorisasi dan isolasi | Role dicegah di server; akses lintas workspace ditolak; token tidak bocor. | Uji negatif langsung ke endpoint, pemeriksaan log/HTML. |
| D6 — Privasi dan kepatuhan | Data minimum, retensi, ekspor/hapus/revoke, tidak ada scraping terlarang, teks tidak menjanjikan berlebihan. | Pemeriksaan payload, checklist kepatuhan, uji hapus/revoke. |
| D7 — UX, keadaan UI, aksesibilitas | Loading/kosong/parsial/error; keyboard; label; status tidak hanya warna; angka konsisten. | Tangkapan layar, uji keyboard, inspeksi DOM/aksesibilitas. |
| D8 — Performa dan keandalan | Operasi berat tidak memblokir; retry idempoten; kegagalan meninggalkan keadaan aman. | Waktu respons, log job, uji injeksi kegagalan. |
| D9 — Observabilitas | Job dan error dapat ditelusuri tanpa membocorkan rahasia. | Log terstruktur, ID job, audit event. |
| D10 — Regresi | Fitur yang sudah selesai tetap berfungsi. | Suite regresi + E2E fitur sebelumnya yang terdampak. |
| D11 — Dokumentasi dan artefak | `artifact.md` akurat, daftar “belum” jujur, `STATUS.md` dan tautan konsisten. | Perbandingan artefak dengan kenyataan dan hasil uji. |

Kedalaman minimum tiap dimensi ditentukan oleh risiko fitur. Fitur yang menyentuh token, formula, atau penghapusan data wajib memeriksa D4–D6 secara mendalam.

## 3. Prosedur audit

1. **Persiapan:** baca spec, artefak, diff perubahan, migrasi, dan rencana uji. Catat pertanyaan.
2. **Inventarisasi bukti:** cocokkan setiap `FR`/`AC` dengan bukti yang diklaim.
3. **Eksekusi ulang:** jalankan sendiri uji otomatis yang relevan; jangan hanya membaca hasil yang ditempel.
4. **E2E utama:** jalankan alur dari titik masuk pengguna sampai hasil akhir. Verifikasi data yang tersimpan, bukan hanya tampilan.
5. **E2E jalur gagal:** coba minimal satu kegagalan per dependensi eksternal/titik tulis penting (validasi gagal, error jaringan, retry, akses ditolak, data hilang/unsupported).
6. **Pemeriksaan khusus risiko:** untuk data: query nilai `0` vs `NULL`; untuk uang/formula: kasus nol/missing/parsial; untuk auth: akses lintas workspace/role; untuk ekspor: buka file dan periksa isi.
7. **Regresi:** jalankan suite regresi; untuk fitur awal, tetapkan baseline uji regresi yang bisa dijalankan ulang.
8. **Kesesuaian dokumentasi:** periksa artefak terhadap hasil aktual; temuan dokumentasi juga dicatat.
9. **Tulis laporan audit:** temuan, bukti, tingkat keparahan, keputusan lulus/gagal.

## 4. Tingkat keparahan temuan

| Tingkat | Definisi | Contoh | Dampak pada gate |
|---|---|---|---|
| **Blocker** | Melanggar prinsip inti atau menyebabkan kehilangan/kebocoran data; fitur tidak aman dipakai. | Missing menjadi 0; token muncul di log; akses lintas workspace; data valid terhapus saat sync gagal. | Wajib diperbaiki; gate tertutup. |
| **Critical** | Alur utama tidak berfungsi atau hasil dapat menyesatkan secara material. | ER salah untuk kasus umum; impor menggandakan data saat retry; perbandingan tidak kompatibel tetap meranking. | Wajib diperbaiki; gate tertutup. |
| **Major** | Kebutuhan penting tidak terpenuhi, jalur gagal tidak tertangani, atau bukti acceptance tidak ada. | Alasan N/A tidak tampil; editor role bisa mengubah data Viewer; artefak tidak mencatat pekerjaan belum. | Wajib diperbaiki; gate tertutup. |
| **Minor** | Dampak terbatas pada kenyamanan/konsistensi, bukan kebenaran data atau keamanan. | Label kurang konsisten; teks bantuan kurang jelas; spasi tidak rapi. | Boleh ditunda hanya dengan penerimaan tertulis pengguna. |
| **Observation** | Saran perbaikan/risiko masa depan, bukan kegagalan acceptance. | Ide optimasi; potensi masalah saat skala naik. | Tidak menghalangi gate; dicatat di artefak. |

Jika ragu menentukan tingkat, pilih tingkat yang lebih tinggi dan jelaskan alasannya.

## 5. Format temuan

```text
A-xxx
Judul: ...
Tingkat: Blocker | Critical | Major | Minor | Observation
Dimensi: D1–D11
FR/AC terkait: ...
Bukti: langkah, lingkungan, hasil yang teramati
Hasil yang diharapkan: ...
Dampak: ...
Status: Terbuka | Dalam perbaikan | Ditutup | Diterima pengguna (minor)
Verifikasi penutupan: bukti setelah perbaikan
```

## 6. Kriteria lulus audit

Audit dinyatakan **LULUS** hanya jika:

- Semua `FR` dapat ditelusuri ke bukti yang lulus, atau penyimpangan telah disetujui pengguna dan dicatat.
- Semua `AC` lulus dengan bukti.
- Semua `E2E` wajib telah dijalankan dan hasilnya lulus.
- Tidak ada temuan `Blocker`, `Critical`, atau `Major` yang terbuka.
- Temuan `Minor` sudah ditutup atau diterima pengguna secara tertulis.
- Uji regresi relevan lulus.
- `artifact.md` akurat dan mencantumkan pekerjaan yang belum dilakukan.
- Tidak ada klaim di luar bukti.

Audit dinyatakan **GAGAL** bila salah satu syarat di atas tidak terpenuhi. Laporan tetap ditulis; gate tetap tertutup.

## 7. Siklus perbaikan

1. Pelaksana memperbaiki temuan dan menambahkan bukti pada artefak.
2. Auditor memeriksa perbaikan dan menjalankan ulang uji yang relevan (bukan hanya membaca deskripsi perbaikan).
3. Temuan ditutup hanya jika bukti verifikasi cukup.
4. Jika perbaikan menyentuh area di luar temuan, uji regresi area tersebut juga dijalankan.
5. Audit ulang dapat dibatasi pada temuan + area terdampak + regresi, tetapi laporan final harus menyatakan cakupan audit ulang.
6. Tidak ada batas jumlah putaran; kualitas lebih penting daripada cepat selesai.

## 8. Audit baseline dokumentasi (G0)

Untuk baseline ini, dimensi yang berlaku adalah D1 dan D11 ditambah pemeriksaan konsistensi dokumen: tautan, ID, status, cakupan PRD, dan tidak adanya klaim implementasi. Bukti berupa skrip pemeriksaan dan hasilnya, dicatat di [audit baseline](../audit/000-dokumentasi-baseline-audit.md). Audit ini tidak menyatakan fitur aplikasi lulus.

## 9. Kesalahan audit yang harus dihindari

- **Audit by reading:** hanya membaca artefak pelaksana.
- **Happy-path only:** tidak mencoba nol, missing, error, akses ditolak.
- **Mock disebut live:** bukti dari fixture dianggap bukti integrasi.
- **Menguji UI saja:** tidak memeriksa data yang tersimpan dan ekspor.
- **Menutup temuan tanpa verifikasi:** percaya pada kalimat “sudah diperbaiki”.
- **Mengubah acceptance di tengah jalan:** membuat lulus dengan menurunkan syarat.
- **Menyembunyikan minor:** minor yang tidak dicatat adalah temuan audit.
