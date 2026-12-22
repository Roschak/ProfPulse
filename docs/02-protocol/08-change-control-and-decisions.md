# 08 — Kontrol Perubahan dan Keputusan

## 1. Hierarki otoritas

1. `ProfPulse_Master_Feature_PRD.md` — sumber produk.
2. `docs/01-prd/` — PRD rinci dan aturan bersama.
3. `docs/02-protocol/` — cara kerja, audit, dan bukti.
4. `docs/03-features/F-xx/spec.md` — rincian fitur.
5. `artifact.md` — keadaan aktual; tidak boleh mengubah syarat.

Konflik diselesaikan ke tingkat yang lebih tinggi. Perubahan pada tingkat lebih rendah tidak boleh diam-diam mengubah tingkat lebih tinggi.

## 2. Kapan perlu change request

Perubahan berikut wajib melewati change request dan persetujuan pengguna sebelum diimplementasikan:

- Menambah/menghapus fitur, platform, atau fase rilis.
- Mengubah definisi formula, metrik, enum provenance, atau aturan missing/zero.
- Mengubah acceptance, role, kebijakan retensi, atau batas kepatuhan.
- Menunda pekerjaan yang tercantum di spec ke fitur lain.
- Mengganti stack/penyedia yang sudah disetujui bila berdampak pada data, keamanan, atau biaya.

Perbaikan kecil yang tidak mengubah perilaku yang disepakati (mis. salah ketik label yang jelas) tidak perlu change request, tetapi dicatat di artefak.

## 3. Format change request

```text
CR-xxx
Tanggal: YYYY-MM-DD
Fitur/ dokumen terdampak: ...
Perubahan yang diminta: ...
Alasan: ...
Dampak pada FR/AC/rilis/biaya/jadwal: ...
Alternatif: ...
Keputusan pengguna: Disetujui | Ditolak | Ditunda
```

Setelah disetujui:

1. Perbarui dokumen sumber turunan yang relevan.
2. Perbarui matriks ketertelusuran dan, bila perlu, `STATUS.md`.
3. Catat di [decision log](../00-governance/decision-log.md).
4. Bila fitur sudah diimplementasikan, nilai apakah perlu audit ulang dan uji regresi.

## 4. Penyimpangan saat implementasi

Bila implementasi tidak dapat memenuhi spec:

- Jangan menandai `AC` lulus.
- Catat penyimpangan di artefak: apa yang berbeda, mengapa, dampak, opsi.
- Minor yang tidak mengubah perilaku dapat diterima pengguna secara tertulis; selain itu buat change request atau perbaiki implementasi.
- Spec tidak boleh diubah agar cocok dengan bug tanpa persetujuan.

## 5. Keputusan teknis

Keputusan teknis yang memengaruhi lebih dari satu fitur (stack, auth, database, storage, queue, format ekspor, strategi enkripsi) dicatat di decision log saat diambil. Format mengikuti bagian akhir [decision log](../00-governance/decision-log.md).

## 6. Perubahan PRD sumber

PRD sumber tidak diubah oleh tim kerja tanpa instruksi pengguna. Jika pengguna mengubahnya:

1. Catat tanggal dan bagian yang berubah.
2. Jalankan analisis dampak terhadap PRD rinci, spec fitur, artefak, dan status.
3. Perbarui dokumen turunan sebelum fitur terdampak dilanjutkan.
4. Audit ulang dokumen yang berubah.

## 7. Versi dokumen

- Tanggal perubahan dicatat di artefak atau bagian riwayat dokumen.
- ID `FR`/`AC` yang sudah dipakai tidak digunakan ulang untuk hal yang berbeda. Bila kebutuhan dihapus, tandai `dihapus` dengan alasan.
- Nomor temuan audit tidak digunakan ulang.
