# 02 — Workflow Fitur

Workflow ini dijalankan untuk setiap fitur, satu per satu. Setiap langkah memiliki input, keluaran, dan syarat keluar. Jangan melompati langkah audit atau gate.

## Ringkasan alur

```text
[0] Pilih fitur & periksa gate
      ↓
[1] Verifikasi spec & tutup pertanyaan penghambat
      ↓
[2] Rencanakan implementasi + rencana uji
      ↓
[3] Implementasi
      ↓
[4] Uji diri + lengkapi artefak draf
      ↓
[5] Audit end-to-end (auditor)
      ↓  temuan blocker/critical/major?
     ya ──→ [6] Perbaiki, uji ulang, audit ulang ──┐
      │                                            │
      tidak ←──────────────────────────────────────┘
      ↓
[7] Finalisasi artefak + laporan audit + laporan fitur
      ↓
[8] BERHENTI — kirim laporan, tunggu pengguna
      ↓
[9] Pengguna setuju + "lanjut" → tandai Selesai → kembali ke [0]
```

## Langkah 0 — Pilih fitur dan periksa gate

- **Input:** `STATUS.md`, katalog fitur, keputusan pengguna terakhir.
- **Aksi:** pastikan fitur yang dipilih adalah urutan bangun berikutnya dan gate sebelumnya terbuka. Jika belum, berhenti dan tanyakan.
- **Keluaran:** pernyataan fitur aktif, ID, dan status gate.
- **Syarat keluar:** gate terbuka; tidak ada pekerjaan fitur lain yang sedang setengah jalan.

## Langkah 1 — Verifikasi spec dan tutup pertanyaan

- **Input:** `spec.md`, OQ yang menghambat, PRD rinci, kondisi kode saat ini.
- **Aksi:** periksa DoR. Jawab pertanyaan teknis yang bisa diputuskan dari dokumen; Eskalasi ke pengguna hanya pertanyaan yang benar-benar menghambat atau mengubah lingkup. Perbarui spec bila diperlukan, lalu minta persetujuan bila ada perubahan lingkup.
- **Keluaran:** spec siap implementasi; daftar asumsi dan keputusan baru.
- **Syarat keluar:** DoR terpenuhi dan spec berstatus `Disetujui pengguna`.

## Langkah 2 — Rencanakan implementasi dan pengujian

- **Input:** spec, arsitektur yang ada, data model.
- **Aksi:** daftar file yang akan disentuh, migrasi data, kontrak API, komponen UI, kasus uji (`AC` dan `E2E`), data uji, dan risiko. Tentukan apa yang tidak akan dikerjakan.
- **Keluaran:** rencana singkat yang tertaut ke `FR`/`AC` (boleh ditulis di bagian atas artefak draf atau catatan kerja).
- **Syarat keluar:** setiap `FR` punya pendekatan implementasi dan bukti uji yang direncanakan.

## Langkah 3 — Implementasi

- **Aksi:** tulis kode dan migrasi sesuai pola proyek. Tangani jalur gagal, keadaan UI, keamanan, dan aksesibilitas sejak awal. Jangan menambah fitur di luar spec.
- **Aturan:** perubahan skema harus memiliki migrasi; perubahan kontrak harus memperbarui konsumen; jangan menonaktifkan uji yang ada untuk membuat kode lulus.
- **Keluaran:** implementasi yang dapat dijalankan.

## Langkah 4 — Uji diri dan artefak draf

- **Aksi:** jalankan uji unit/integrasi/kontrak, E2E manual atau otomatis, regresi fitur sebelumnya, pemeriksaan aksesibilitas dasar, dan pemeriksaan log/rahasia. Kumpulkan bukti: perintah, hasil, tangkapan layar, file ekspor, ID job.
- **Keluaran:** `artifact.md` dengan bagian “Selesai”, “Belum”, “Bukti”, “Penyimpangan”, “Risiko”; status `Siap diaudit`.
- **Syarat keluar:** tidak ada pekerjaan yang disembunyikan; semua bukti dapat ditemukan auditor.

## Langkah 5 — Audit end-to-end

- **Input:** spec, artefak, kode, lingkungan uji.
- **Aksi:** auditor menjalankan [protokol audit](03-audit-protocol.md): telusuri `FR → AC → bukti`, ulangi uji kunci, coba jalur gagal/batas/izin, periksa regresi dan dokumentasi. Jangan hanya membaca artefak pelaksana.
- **Keluaran:** laporan audit dengan temuan bernomor, tingkat keparahan, bukti, dan status.
- **Syarat keluar:** setiap temuan tercatat; keputusan lulus/gagal eksplisit.

## Langkah 6 — Perbaiki dan audit ulang

- **Aksi:** perbaiki semua temuan blocker/critical/major; tutup atau catat minor. Uji ulang area yang berubah dan uji regresi terkait. Auditor memverifikasi perbaikan dan menjalankan ulang pemeriksaan yang relevan.
- **Keluaran:** artefak diperbarui dengan temuan → perbaikan → bukti; laporan audit putaran berikutnya.
- **Aturan:** temuan tidak boleh ditutup hanya dengan “sudah diperbaiki” tanpa bukti. Jika perbaikan mengubah lingkup, kembali ke kontrol perubahan.

## Langkah 7 — Finalisasi

- **Aksi:** pastikan temuan terbuka yang tersisa hanya minor yang diterima pengguna atau catatan observasi. Perbarui artefak dengan hasil audit final. Tulis laporan fitur (ringkas, dapat dibaca pengguna). Perbarui `STATUS.md`, katalog fitur, dan matriks ketertelusuran.
- **Keluaran:** artefak final, laporan audit final, laporan fitur, status `Menunggu acceptance pengguna`.

## Langkah 8 — Berhenti dan laporkan

- **Aksi:** kirim laporan fitur. **Berhenti.** Jangan memulai fitur berikutnya.
- **Aturan:** bila ada temuan minor yang memerlukan keputusan pengguna, cantumkan sebagai keputusan yang diminta, bukan diabaikan.

## Langkah 9 — Acceptance dan kelanjutan

- **Jika pengguna menyetujui dan menulis “lanjut”:** ubah status fitur menjadi `Selesai`, perbarui `STATUS.md`, lalu mulai fitur berikutnya di Langkah 0.
- **Jika pengguna meminta revisi:** kembalikan status ke `Sedang dikerjakan` atau `Audit gagal`, kerjakan revisi, lalu ulangi Langkah 4–8.
- **Jika pengguna belum menjawab:** biarkan status `Menunggu acceptance pengguna`; jangan mengerjakan fitur lain.
- **Jika pengguna hanya bertanya:** jawab; jangan menganggapnya persetujuan.

## Checklist artefak minimum per fitur

- [ ] Metadata: ID, nama, fase, status dokumen, status implementasi, gate.
- [ ] Yang sudah dikerjakan (fakta, bertanggal).
- [ ] Yang belum dikerjakan (spesifik dan tidak disembunyikan).
- [ ] Bukti uji: perintah/skenario, lingkungan, hasil, tautan/tangkapan.
- [ ] Temuan audit dan status penutupannya.
- [ ] Keputusan/penyimpangan dan dampaknya.
- [ ] Risiko serta batasan yang belum terverifikasi.
- [ ] Status gate berikutnya dan apa yang dibutuhkan untuk membukanya.

## Aturan anti-gagal

- Jangan “menggabungkan” audit dua fitur sekaligus.
- Jangan memakai ulang bukti fitur sebelumnya untuk acceptance fitur baru tanpa menjalankan ulang uji regresi yang relevan.
- Jangan menandai `E2E` lulus dari uji unit saja.
- Jangan menutup temuan dengan mengubah acceptance agar cocok dengan implementasi tanpa persetujuan pengguna.
- Jangan memulai fitur baru dari cabang yang belum menerima perubahan fitur sebelumnya yang sudah `Selesai`.
