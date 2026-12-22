# 05 — Protokol Data, Provenance, dan Metrik

Dokumen ini adalah aturan implementasi untuk aturan produk di [PRD data & metrik](../01-prd/04-data-and-metric-requirements.md). Bila ragu, aturan produk yang berlaku.

## 1. Alur masuk data

```text
Sumber (OAuth/API, impor, manual, demo)
  → validasi format dan izin
  → normalisasi ke metric_key kanonik + simpan nama asli
  → validasi nilai dan provenance
  → simpan sebagai snapshot/rekaman baru (tidak menimpa)
  → hitung/segarkan agregat turunan dengan versi formula
  → tampilkan dengan label sumber, waktu, cakupan, kualitas
```

Setiap langkah harus gagal dengan aman: tidak ada rekaman setengah jadi yang terlihat sebagai data valid.

## 2. Kontrak nilai

- `metric_value` adalah angka atau `NULL`, tidak pernah string kosong, `NaN`, `Infinity`, atau `"N/A"` yang disimpan sebagai nilai.
- Representasi `N/A` adalah hasil presentasi dari `value_status`/alasan, bukan nilai metrik.
- Tipe angka: bilangan bulat untuk count; desimal presisi tinggi untuk rasio/persen/waktu; uang memakai satuan minor atau desimal yang aman (bukan floating point biner untuk perhitungan uang).
- Nilai negatif untuk metrik count ditolak saat validasi impor/API, kecuali ada definisi platform yang secara sah mengizinkan (tidak ada di kamus saat ini).
- Nilai `0` terukur disimpan `0` dengan `value_status=value`.

## 3. Provenance dan konflik

- Setiap rekaman wajib memiliki `source_type`, `access_scope`, `collected_at`, `captured_at`, `quality_status`. Kolom yang tidak diketahui diisi `NULL` dengan alasan, bukan nilai karangan.
- Nama metrik asli platform/kolom impor disimpan di `platform_metric_name` untuk audit mapping.
- Jangan mengubah provenance saat agregasi. Agregat membawa daftar sumber penyusunnya.
- Konflik antar-sumber: simpan keduanya; UI menandai konflik; default memakai yang terbaru dan menampilkan pilihan lain. Jangan merata-ratakan.
- Data `demo` tidak boleh masuk agregat bersama data non-demo. Query agregat wajib memfilter `source_type` atau memisahkan dataset.

## 4. Snapshot dan imutabilitas

- `ProfileSnapshot` dan `PostMetricSnapshot` append-only. Untuk mengoreksi nilai, buat rekaman baru dengan `supersedes_id`/alasan atau mekanisme setara yang diaudit.
- Kunci idempotensi mencegah duplikat saat retry: kombinasi yang sesuai, misalnya `(post_id, captured_at, source_type, source_provider)` untuk snapshot dan `(import_job_id, row_hash)` untuk impor.
- Waktu `captured_at` sistem tidak boleh diisi tanggal masa lalu untuk menciptakan histori. Untuk impor historis, gunakan `collected_at`/tanggal kejadian yang diberikan pengguna dan tampilkan bahwa itu data impor.
- Grafik tidak boleh menambah titik yang tidak ada. Interpolasi garis visual antartitik harus dibedakan dari data aktual (misalnya garis putus-putus dengan legenda “tidak ada data di antara titik”).

## 5. Formula

### 5.1 Versi formula

- Setiap formula memiliki `formula_key` dan `formula_version` (mis. `er_followers_snapshot@1`).
- Perubahan apa pun pada definisi, himpunan metrik interaksi yang diharapkan, aturan snapshot, atau penanganan parsial menaikkan versi.
- Perhitungan tersimpan menyimpan versi dan input; laporan lama menampilkan versi yang dipakai saat dibuat.
- Implementasi menyediakan satu mesin perhitungan. UI, chart, perbandingan, laporan, dan ekspor memanggil mesin yang sama.

### 5.2 Urutan evaluasi ER

1. Tentukan formula, versi, periode, filter post, dan snapshot followers (bila relevan).
2. Kumpulkan post yang cocok dengan filter.
3. Untuk setiap post, baca metrik interaksi yang diharapkan.
4. Tentukan interaksi tersedia dan alasan yang tidak tersedia.
5. Bila tidak ada interaksi tersedia → post dikecualikan, `result_status` alasan.
6. Bila sebagian tersedia → hitung dari yang tersedia, `partial=true`, catat yang tidak tersedia.
7. Baca denominator; bila nol/negatif/missing/bukan angka → `N/A` dengan alasan, bukan angka.
8. Hitung rasio; jangan membulatkan antara.
9. Agregasi (jumlah/rata-rata/median) hanya atas hasil valid; tampilkan jumlah dihitung dan dikecualikan.
10. Simpan/tampilkan formula, versi, input, cakupan, status, dan waktu perhitungan.

### 5.3 Aturan khusus

- Snapshot followers: dipilih eksplisit. Default: snapshot terbaru pada/sebelum akhir periode. Bila tidak ada, ER by followers = `N/A` dengan alasan `no_follower_snapshot`. Jangan memakai snapshot setelah akhir periode tanpa persetujuan/penandaan pengguna.
- Average ER: semua post valid memakai snapshot yang sama. Bila pengguna mengganti snapshot, hasil dihitung ulang dan versi/inputs tersimpan.
- ER by Reach: hanya reach ber-scope `owner_authorized`/`page_authorized` dalam periode yang sama; reach publik tidak sah.
- ER by Views: tampilkan definisi views platform di dekat hasil.
- Avg/median interactions: baseline hanya menghitung post yang memiliki seluruh himpunan interaksi yang diharapkan untuk analisis tersebut; post parsial dihitung terpisah dan jumlahnya ditampilkan. Median dan rata-rata sama-sama disediakan bila data cukup.

## 6. Agregasi dan ranking

- Ranking harus membawa metrik ranking, formula, filter, periode, dan jumlah sampel.
- Outlier ditandai dengan metode yang dinyatakan (mis. di atas persentil tertentu atau deviasi dari median); label metode disimpan. Jangan membuang outlier dari total tanpa menampilkannya.
- “Post terbaik” tidak boleh menyiratkan sebab-akibat.
- Perbandingan lintas platform: compatibility engine mengembalikan `compatible`, `warning`, atau `blocked` beserta alasan. Ranking gabungan diblokir bila `blocked`.
- Post dengan metrik yang diminta hilang tidak masuk ranking metrik itu; mereka masuk daftar “tidak dapat diranking” dengan alasan.

## 7. Kesegaran dan sinkronisasi

- Kesegaran dihitung terhadap waktu acuan yang ditampilkan; bukan disimpan sebagai satu nilai statis.
- Sinkronisasi yang gagal: jangan menulis metrik pengganti; catat `SyncJob` gagal; pertahankan data valid dan freshness lama.
- Bila platform mengembalikan nilai yang lebih rendah karena koreksi/hapus, simpan sebagai snapshot baru; jangan menghapus snapshot lama; tampilkan waktu dan sumber.
- Bila token kedaluwarsa: hentikan sinkron untuk koneksi itu, tandai perlu reauthorization, jangan menghapus data.

## 8. Ekspor data

- Ekspor CSV/XLSX harus meng-escape sel yang diawali `=`, `+`, `-`, `@` untuk mencegah formula injection.
- Sertakan nilai mentah dan format tampilan bila berbeda; sertakan status nilai (`value`/`missing`/`unsupported`), alasan, sumber, waktu, cakupan, versi formula.
- Ekspor tidak boleh diam-diam membulatkan nilai yang dipakai untuk perhitungan lanjutan; bila dibulatkan untuk tampilan, kolom nilai mentah tetap ada atau presisi dinyatakan.
- PDF harus memuat footer provenance, definisi formula, dan catatan data hilang/parsial.

## 9. Uji wajib untuk logika data

Minimal kasus uji otomatis berikut wajib ada untuk fitur yang relevan:

| Kasus | Hasil yang diharapkan |
|---|---|
| Interaksi 10, followers 0 | `N/A`, alasan `zero_denominator` |
| Interaksi 10, followers `NULL` | `N/A`, alasan `missing_denominator` |
| Interaksi `NULL` semua, followers 100 | `N/A`, alasan `no_available_interactions` |
| Likes 0, comments 0, followers 100 | ER 0% valid, status value (bukan N/A) |
| Likes 10, comments missing, followers 100 | 10% parsial; includes likes; missing comments tercatat |
| Likes 0 valid, comments missing | Hasil parsial dari 0 yang valid; bukan N/A hanya karena ada nol |
| Dua sumber berbeda untuk metrik sama | Dua rekaman, konflik ditandai, tidak dirata-ratakan |
| Sync gagal setelah data valid | Snapshot lama tetap, job gagal tercatat, tidak ada nilai 0 baru |
| Snapshot followers sebelum vs sesudah periode | Default tidak memakai yang sesudah periode |
| Data demo + non-demo | Total gabungan ditolak/dipisahkan |
| Ekspor sel `=SUM(A1)` | Ter-escape, tidak dieksekusi saat dibuka |
