# 01 — Lifecycle dan Gate

## 1. Dua jalur status yang terpisah

Sebuah fitur memiliki **status dokumen** dan **status implementasi**. Keduanya tidak boleh dicampur.

### Status dokumen

| Status | Arti | Syarat masuk |
|---|---|---|
| `Draft` | Spec sedang disusun/direvisi. | Belum diaudit. |
| `Dalam audit dokumen` | Spec lengkap dan sedang diperiksa konsistensinya. | Semua bagian wajib spec terisi. |
| `Lulus audit dokumen` | Tidak ada temuan terbuka yang menghalangi pengguna menilai spec. | Audit dokumen selesai; temuan blocker/major ditutup. |
| `Disetujui pengguna` | Pengguna menyetujui spec/lingkup fitur untuk dibangun. | Persetujuan eksplisit pengguna. |

### Status implementasi

| Status | Arti | Syarat masuk | Syarat keluar |
|---|---|---|---|
| `Belum dimulai` | Belum ada perubahan kode untuk fitur. | Default. | Rencana implementasi dan lingkungan siap. |
| `Sedang dikerjakan` | Implementasi dan uji diri berlangsung. | Spec berstatus `Disetujui pengguna` + gate sebelumnya terbuka. | Semua `FR` diimplementasikan atau ada penyimpangan tercatat; uji diri selesai; artefak draf lengkap. |
| `Siap diaudit` | Menunggu audit end-to-end. | Artefak draf memuat bukti, perintah, hasil, dan daftar yang belum. | Audit dimulai. |
| `Audit gagal` | Ada temuan blocker/critical/major yang belum ditutup. | Laporan audit mencatat temuan. | Semua temuan wajib diperbaiki dan diaudit ulang. |
| `Audit lulus` | Tidak ada temuan blocker/critical/major terbuka; minor sudah ditutup atau diterima pengguna secara tertulis. | Laporan audit final + artefak diperbarui. | Laporan fitur dikirim ke pengguna. |
| `Menunggu acceptance pengguna` | Menunggu pengguna membaca laporan dan memutuskan. | Laporan fitur lengkap. | Pengguna menyetujui atau meminta revisi. |
| `Selesai` | Diterima pengguna. | Persetujuan eksplisit pengguna. | — |

Status `Selesai` **tidak** diberikan hanya karena audit lulus. Audit lulus → `Menunggu acceptance pengguna` → pengguna setuju → `Selesai`.

## 2. Gate resmi

| Gate | Dari → ke | Syarat | Yang berwenang membuka |
|---|---|---|---|
| G0 | Baseline dokumen → siap review | Paket dokumen + audit dokumen + laporan | Tim kerja (audit internal) |
| G1 | Review pengguna → mulai F-01 | Pengguna membaca laporan baseline dan menyatakan “lanjut”/setara; pertanyaan yang menghambat F-01 sudah dijawab atau default disetujui | Pengguna |
| GF-A | Spec fitur → implementasi | Spec berstatus `Disetujui pengguna`; gate fitur sebelumnya terbuka; Definition of Ready terpenuhi | Pengguna (untuk fitur pertama) / pengguna atau delegasi eksplisit untuk fitur berikutnya |
| GF-B | Implementasi → audit | Uji diri selesai; artefak draf lengkap; semua bukti tersedia | Tim kerja |
| GF-C | Audit gagal → audit ulang | Semua temuan blocker/critical/major ditutup dengan bukti; regresi dijalankan ulang | Auditor |
| GF-D | Audit lulus → acceptance pengguna | Laporan audit final, artefak diperbarui, laporan fitur dikirim | Auditor + tim kerja |
| GF-E | Acceptance pengguna → fitur berikutnya | Pengguna menyatakan fitur diterima dan memberi kata “lanjut” untuk fitur berikutnya | Pengguna |
| GR | Fitur → rilis | Semua fitur dalam rilis berstatus `Selesai`; acceptance rilis lulus; tidak ada temuan terbuka | Pengguna |

## 3. Aturan berhenti (stop rule)

1. Setelah mengirim laporan audit lulus untuk satu fitur, **berhenti**. Jangan mulai fitur berikutnya.
2. Jangan menulis kode fitur berikutnya, membuat cabang implementasi baru untuknya, atau “menyiapkan sambil menunggu” tanpa persetujuan eksplisit.
3. Persetujuan harus spesifik untuk melanjutkan. Kalimat seperti “oke bagus” tanpa instruksi lanjut tidak dianggap izin memulai fitur berikutnya; tanyakan bila ragu.
4. Jika pengguna meminta revisi, kembali ke status yang sesuai (`Draft`, `Sedang dikerjakan`, atau `Audit gagal`) dan ulangi audit sebelum laporan baru.
5. Jika pengguna mengubah lingkup, jalankan [kontrol perubahan](08-change-control-and-decisions.md) sebelum melanjutkan.

## 4. Definition of Ready (DoR)

Spec fitur boleh masuk implementasi hanya jika:

- [ ] Semua `FR` bernomor, tidak ambigu, dan memiliki minimal satu `AC`.
- [ ] Dependensi fitur sudah `Selesai` atau stub/kontraknya disepakati.
- [ ] Pertanyaan terbuka yang menghambat sudah ditutup atau default-nya disetujui.
- [ ] Data model/kontrak yang disentuh sudah jelas (field, enum, aturan missing/zero/unsupported).
- [ ] Rencana uji E2E dan kasus batas tersedia.
- [ ] Risiko keamanan/privasi/kepatuhan fitur sudah dinilai.
- [ ] Pengguna menyetujui spec dan ruang lingkup fitur.

## 5. Definition of Done (DoD)

Fitur baru boleh disebut `Selesai` jika:

- [ ] Semua `FR` terpenuhi atau penyimpangan disetujui pengguna dan tercatat.
- [ ] Semua `AC` lulus dengan bukti yang dapat diperiksa.
- [ ] Semua `E2E` untuk alur utama, jalur gagal, dan kasus batas dijalankan; hasilnya tercatat.
- [ ] Uji regresi fitur sebelumnya lulus.
- [ ] Temuan audit blocker/critical/major = 0; minor ditutup atau diterima pengguna secara tertulis.
- [ ] `artifact.md` diperbarui: selesai, belum, bukti, keputusan, risiko, gate.
- [ ] `STATUS.md`, katalog fitur, dan matriks ketertelusuran diperbarui.
- [ ] Laporan fitur dikirim; pengguna menyetujui acceptance.
- [ ] Tidak ada rahasia, token, data pribadi, atau file sementara yang tertinggal di repositori.

## 6. Peran

| Peran | Tanggung jawab | Catatan |
|---|---|---|
| Pemilik produk (pengguna) | Menyetujui lingkup, menerima hasil, membuka gate. | Keputusan akhir. |
| Pelaksana | Menyusun spec, implementasi, uji diri, artefak. | Tidak boleh menjadi satu-satunya auditor pekerjaannya sendiri untuk temuan besar. |
| Auditor | Memeriksa bukti, menjalankan ulang uji, menilai temuan. | Untuk proyek kecil, pelaksana dapat melakukan audit putaran kedua dengan checklist berbeda; keterbatasan dicatat di laporan. |
| Reviewer pengguna | Membaca laporan, menguji manual bila mau, memberi keputusan. | Dapat mendelegasikan, tetapi gate tetap butuh pernyataan. |

Keterbatasan baseline: belum ada anggota tim terpisah, sehingga audit awal dilakukan oleh agen yang sama dengan pemeriksaan ulang berbasis checklist dan skrip. Keterbatasan ini wajib disebut di laporan audit.
