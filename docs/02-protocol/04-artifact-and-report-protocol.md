# 04 — Protokol Artefak dan Laporan

## 1. Artefak fitur (`artifact.md`)

Setiap fitur memiliki tepat satu `artifact.md` di foldernya. Artefak adalah **catatan aktual**, bukan salinan spec. Artefak diperbarui pada setiap perubahan status yang berarti: selesai implementasi, mulai audit, setelah perbaikan, setelah audit final, setelah acceptance pengguna.

### Bagian wajib

| Bagian | Isi minimum | Aturan |
|---|---|---|
| **Metadata** | ID, nama fitur, fase rilis, status dokumen, status implementasi, auditor, tanggal update | Status harus konsisten dengan `STATUS.md`. |
| **Ringkasan keadaan** | 2–4 kalimat: apa yang sudah nyata ada, apa yang belum. | Tidak boleh menyiratkan fitur berjalan bila belum. |
| **Yang sudah dikerjakan** | Daftar faktual bertanggal; file/migrasi/endpoint/UI yang dibuat; uji yang dijalankan. | Hanya hal yang benar-benar ada. |
| **Yang belum dikerjakan** | Daftar spesifik: `FR`/bagian yang belum, fitur lanjutan, verifikasi live, utang teknis, dokumentasi. | Wajib ada meski kosong (“Tidak ada untuk lingkup fitur ini” + alasan). |
| **Bukti verifikasi** | Perintah/skenario, lingkungan, data (live/mock/fixture), hasil, tautan bukti. | Tanpa bukti, status tidak boleh `Siap diaudit`. |
| **Temuan audit** | ID temuan, tingkat, status, bukti penutupan. | Riwayat temuan tidak dihapus. |
| **Keputusan dan penyimpangan** | Keputusan baru, perubahan dari spec, persetujuan pengguna. | Tautkan ke decision log. |
| **Risiko dan batasan** | Risiko terbuka, asumsi yang belum terverifikasi, hal yang tidak diuji. | Jujur dan spesifik. |
| **Gate berikutnya** | Apa yang dibutuhkan untuk membuka gate dan siapa yang memutuskan. | Biasanya “menunggu pengguna membaca laporan dan menulis lanjut”. |

### Aturan pengisian

- Tulis fakta, bukan niat. “Akan diuji” bukan bukti.
- Bedakan `live`, `mock`, `fixture`, dan `demo` di setiap bukti.
- Tautkan bukti ke file yang benar-benar ada atau tulis perintah yang dapat dijalankan ulang.
- Jangan hapus bagian “Yang belum dikerjakan” ketika fitur mendekati selesai; perbarui isinya.
- Bila fitur belum diimplementasikan (seperti baseline ini), artefak harus menyatakan itu di baris pertama ringkasan dan mencantumkan seluruh implementasi sebagai belum.
- Jangan menyalin rahasia, token, data pribadi, atau isi `.env` ke artefak.

## 2. Laporan fitur

Dikirim ke pengguna setelah audit selesai. Panjang wajar: beberapa paragraf dan tabel ringkas, bukan tembok teks.

Struktur wajib:

1. **Status satu baris:** fitur, status, hasil audit.
2. **Apa yang sudah jadi:** kemampuan nyata yang dapat dicoba/diperiksa.
3. **Cara memverifikasi:** langkah singkat atau perintah; sebut apa yang belum bisa diuji.
4. **Hasil audit:** jumlah temuan per tingkat; tautan laporan audit.
5. **Yang belum / risiko:** hal penting yang harus diketahui pengguna.
6. **Keputusan yang diminta:** “Lanjut ke fitur berikutnya?”, “Terima hasil ini?”, atau pertanyaan spesifik.
7. **Pernyataan berhenti:** “Saya berhenti di sini dan menunggu keputusan Anda.”

Laporan fitur disimpan di `docs/reports/` dengan nama `F-xx-<nama>-report.md` (nomor urut tiga digit mengikuti urutan laporan). Laporan baseline: `000-dokumentasi-baseline-report.md`.

## 3. Laporan audit

Disimpan di `docs/audit/` dengan nama `F-xx-<nama>-audit.md` (atau `000-...` untuk baseline). Isi wajib:

- Lingkup dan versi yang diaudit.
- Metode dan lingkungan.
- Daftar bukti yang diperiksa dan dijalankan ulang.
- Tabel temuan: ID, tingkat, dimensi, status, bukti.
- Ringkasan temuan per tingkat dan keputusan lulus/gagal.
- Batasan audit (apa yang tidak diuji).
- Putaran audit (bila lebih dari satu).

## 4. Naming dan penomoran

| Objek | Pola | Contoh |
|---|---|---|
| Folder fitur | `F-xx-kebab-case` | `F-08-engagement-rate-calculator` |
| File fitur | `spec.md`, `artifact.md` | — |
| Laporan fitur | `F-xx-kebab-case-report.md` | `F-01-workspace-onboarding-roles-report.md` |
| Audit fitur | `F-xx-kebab-case-audit.md` | `F-01-workspace-onboarding-roles-audit.md` |
| Baseline | `000-dokumentasi-baseline-report.md`, `000-dokumentasi-baseline-audit.md` | — |

## 5. Traceability artefak

Setiap artefak fitur memiliki tautan ke:

- `spec.md` fitur;
- laporan audit fitur (setelah dibuat);
- `STATUS.md`;
- decision log bila ada keputusan baru.

## 6. Pembaruan status

Urutan wajib saat fitur selesai diaudit:

1. Perbarui `artifact.md` (status, bukti, temuan).
2. Tulis laporan audit di `docs/audit/`.
3. Tulis laporan fitur di `docs/reports/`.
4. Perbarui `STATUS.md` dan katalog fitur.
5. Kirim laporan ke pengguna dan berhenti.

Jangan membalik urutan dengan mengubah status menjadi `Selesai` sebelum pengguna setuju.

## 7. Bahasa dan gaya

- Ikuti bahasa pengguna: Indonesia, dengan istilah teknis yang lazim tetap dalam bahasa aslinya.
- Ringkas, konkret, tanpa klaim berlebihan atau kata pemasaran.
- Sebut angka dan tanggal bila relevan; hindari “semua beres” tanpa bukti.
- Tautan relatif harus mengarah ke file yang ada.
