# 4. Kebutuhan Data dan Metrik

Dokumen ini adalah kontrak bersama untuk semua fitur analitik. Skema fisik boleh berbeda, tetapi makna, keadaan nilai, provenance, dan aturan turunannya wajib sama.

## 4.1 Entitas kanonik

| Entitas | Tujuan | Atribut kunci | Aturan penting |
|---|---|---|---|
| `Workspace` | Batas isolasi dan kolaborasi | `id`, `name`, `purpose`, `timezone`, `currency`, `status`, `retention_policy` | Semua resource berdata memiliki `workspace_id`. |
| `WorkspaceMember` | Keanggotaan dan role | `workspace_id`, `user_id`, `role`, `status`, `invited_at`, `joined_at` | Role: `owner`, `admin`, `analyst`, `viewer`. Minimal satu owner aktif. |
| `SocialProfile` | Identitas profil yang dianalisis | `id`, `workspace_id`, `platform`, `platform_profile_id`, `handle`, `display_name`, `profile_url`, `profile_type`, `niche`, `country`, `tier`, `status`, `source_type` | `platform_profile_id` unik per platform per workspace bila ada; duplikat dicegah/diidentifikasi. |
| `PlatformConnection` | Koneksi resmi ke platform | `id`, `workspace_id`, `platform`, `external_account_id`, `scopes`, `status`, `token_ref`, `connected_by`, `connected_at`, `last_sync_at`, `revoked_at` | Token tidak disimpan di tabel ini; hanya referensi ke secret terenkripsi. |
| `OAuthCredential` | Secret token terenkripsi | `id`, `connection_id`, `ciphertext`, `key_version`, `expires_at`, `refreshed_at` | Tidak pernah dikirim ke klien, tidak masuk log. |
| `ProfileSnapshot` | Nilai profil pada waktu tertentu | `id`, `profile_id`, `captured_at`, `followers_total`, `following_total` (opsional), `posts_total` (opsional), `source_type`, `access_scope`, `collected_at`, `quality_status` | Append-only; koreksi membuat rekaman baru dengan alasan, bukan menimpa. |
| `Post` | Identitas konten | `id`, `profile_id`, `platform_post_id`, `url`, `published_at`, `content_type`, `caption`, `source_type`, `access_scope` | `platform_post_id` unik per platform per profil. |
| `PostMetricSnapshot` | Metrik post pada waktu tertentu | `id`, `post_id`, `captured_at`, `likes`, `comments`, `shares`, `saves`, `views`, `reach`, `impressions`, `watch_time_seconds`, plus provenance per rekaman | Metrik yang tidak tersedia `NULL` beserta status/alasan. Append-only. |
| `MetricDefinition` | Definisi metrik kanonik | `metric_key`, `display_name`, `unit`, `aggregation`, `description`, `platform_notes`, `is_derived` | Metrik turunan tidak boleh diberi `source_type=official_api`. |
| `Calculation` | Hasil perhitungan tersimpan | `id`, `workspace_id`, `subject_type`, `subject_id`, `formula_key`, `formula_version`, `inputs_json`, `result_value`, `result_status`, `coverage_json`, `excluded_posts_json`, `created_at` | Dapat direproduksi dari input dan versi formula. |
| `Campaign` | Wadah kampanye | `id`, `workspace_id`, `name`, `objective`, `start_date`, `end_date`, `budget_amount`, `currency`, `status`, `target_niche` | Anggaran dan metrik tidak dihitung bila mata uang/angka tidak valid. |
| `CampaignProfile` | Kandidat dalam kampanye | `campaign_id`, `profile_id`, `status`, `expected_metrics`, `notes`, `updated_at` | Status mengikuti enum F-13; profil workspace lain ditolak. |
| `CampaignDeliverable` | Janji/ekspektasi | `id`, `campaign_profile_id`, `content_type`, `quantity`, `unit`, `due_date`, `status` | Aktual vs ekspektasi tidak dicampur. |
| `CampaignPost` | Post aktual kampanye | `campaign_id`, `profile_id`, `post_id`/URL, `published_at`, `metrics_snapshot_id` | Post tanpa metrik valid tetap tercatat, tidak dianggap nol. |
| `Report` | Laporan yang dihasilkan | `id`, `workspace_id`, `type`, `params_json`, `data_cutoff`, `generated_at`, `generated_by`, `file_refs`, `share_token_hash` | Laporan menyimpan konfigurasi dan `data_cutoff`. |
| `ImportJob` | Pekerjaan impor | `id`, `workspace_id`, `file_ref`, `template_version`, `status`, `row_counts`, `error_report_ref`, `committed_at` | Commit atomik; baris invalid tidak masuk diam-diam. |
| `SyncJob` | Pekerjaan sinkronisasi | `id`, `connection_id`, `status`, `started_at`, `finished_at`, `cursor`, `metrics_written`, `error_code` | Retry idempoten; kegagalan tidak menghapus data valid. |
| `AuditEvent` | Jejak aksi penting | `id`, `workspace_id`, `actor_id`, `action`, `target_type`, `target_id`, `metadata_redacted`, `occurred_at` | Append-only; tanpa token/secret/PII berlebih. |
| `AlertRule` / `AlertEvent` | Aturan dan kejadian alert | `rule_id`, `metric_key`, `operator`, `threshold`, `window`, `channel`, `triggered_at`, `evidence_json` | Event menyimpan sumber, jendela, ambang, dan data pemicu. |

## 4.2 Provenance yang wajib untuk setiap rekaman metrik

| Field | Tipe | Aturan |
|---|---|---|
| `metric_key` | string | Kunci kanonik dari kamus metrik. |
| `metric_value` | numeric/null | `NULL` bila tidak ada nilai; `0` hanya bila terukur nol. |
| `value_status` | enum | `value`, `missing`, `unsupported`, `not_applicable`. |
| `unavailable_reason` | string/null | Wajib bila `value_status` bukan `value`; contoh `platform_unsupported`, `permission_not_granted`, `not_reported`, `fetch_failed`, `not_imported`. |
| `metric_unit` | enum | `count`, `seconds`, `percent`, `currency`, `ratio`. |
| `source_type` | enum | `official_api`, `third_party_api`, `public_data`, `user_import`, `demo`. |
| `source_provider` | string | Nama platform/penyedia; untuk demo: `profpulse_demo`. |
| `access_scope` | enum | `owner_authorized`, `page_authorized`, `public`, `imported`. |
| `platform_metric_name` | string/null | Nama asli field API/kolom impor, untuk audit mapping. |
| `collected_at` | timestamp UTC | Waktu data diambil/dilaporkan sumber; untuk impor, waktu yang diisi pengguna atau waktu impor bila tidak tersedia, dengan penanda. |
| `period_start` / `period_end` | timestamp/null | Wajib untuk metrik berjendela seperti reach/impressions; `NULL` untuk metrik kumulatif sesaat. |
| `captured_at` | timestamp UTC | Waktu sistem menerima/menyimpan data. |
| `api_version` / `schema_version` | string/null | Versi API atau template impor. |
| `quality_status` | enum | `verified_source`, `imported_unverified`, `estimated`, `partial`, `stale`. |
| `is_estimated` | boolean | `true` hanya untuk estimasi/skor turunan yang ditandai; metrik resmi `false`. |
| `notes` | string/null | Catatan tambahan, tanpa data pribadi yang tidak perlu. |

`verified_source` berarti nilai berasal dari sumber resmi/terverifikasi sesuai metodenya, bukan berarti ProfPulse menjamin kebenaran data platform. Data impor selalu `imported_unverified` sampai ada verifikasi tambahan yang tidak ada di lingkups awal.

## 4.3 Aturan keadaan nilai

1. `0` adalah nilai valid hanya bila sumber melaporkan `0`.
2. `NULL` + `missing` berarti tidak ada nilai; `NULL` + `unsupported` berarti platform/izin tidak mendukung.
3. Agregasi jumlah mengabaikan `NULL` dan melaporkan berapa nilai yang tersedia dari berapa yang diharapkan.
4. Agregasi rata-rata/median hanya memakai nilai yang tersedia; jumlah sampel wajib ditampilkan.
5. Bila tidak ada nilai tersedia, hasil agregat adalah `N/A`, bukan `0`.
6. Bila semua metrik tersedia dan ada yang bernilai nol, nol ikut dihitung dalam rata-rata/median.
7. Mengubah nilai sumber dilakukan dengan rekaman/versi baru dan alasan; tidak ada penimpaan diam-diam.

## 4.4 Kamus metrik kanonik

| `metric_key` | Nama tampilan | Unit | Definisi | Ketersediaan |
|---|---|---|---|---|
| `followers_total` | Followers / Subscribers | count | Jumlah pengikut/subscriber pada saat snapshot. | Profil; semua platform bila tersedia. |
| `posts_total` | Jumlah post | count | Jumlah post yang dilaporkan platform atau dihitung dari data yang tersedia; sumber harus dicatat. | Profil; platform tertentu. |
| `likes` | Likes | count | Jumlah suka pada post. | Post; sebagian besar platform. |
| `comments` | Comments | count | Jumlah komentar pada post. | Post; sebagian besar platform. |
| `shares` | Shares | count | Jumlah bagikan/repost yang dilaporkan platform. | Post; tidak semua platform. |
| `saves` | Saves | count | Jumlah simpan/bookmark yang dilaporkan platform. | Post; tidak semua platform. |
| `views` | Views | count | Jumlah tampilan menurut definisi platform; definisi disimpan di catatan/konfigurasi platform. | Post; definisi wajib ditampilkan. |
| `reach` | Reach | count | Jumlah akun unik yang melihat konten. | Hanya insight akun terotorisasi. |
| `impressions` | Impressions | count | Jumlah penayangan menurut definisi platform. | Hanya insight akun terotorisasi. |
| `watch_time_seconds` | Watch time | seconds | Total waktu tonton. | Hanya insight video terotorisasi. |
| `avg_watch_time_seconds` | Rata-rata waktu tonton | seconds | Rata-rata waktu tonton per view/tayangan sesuai definisi platform. | Hanya insight terotorisasi. |
| `completion_rate` | Completion rate | percent | Rasio penyelesaian video sesuai definisi platform. | Hanya insight terotorisasi; tidak dijumlahkan dengan interaksi. |
| `engagements` | Engagements (turunan) | count | Jumlah tipe interaksi yang dipilih dan tersedia. | Turunan; bukan metrik resmi kecuali platform menyatakannya. |
| `engagement_rate` | Engagement Rate (turunan) | percent | Hasil formula ER bernama. | Turunan; membawa `formula_key`, versi, dan cakupan. |
| `weekly_post_frequency` | Frekuensi post | count | Jumlah post dalam jendela dibagi jumlah minggu dalam jendela. | Turunan; hanya bila tanggal publish tersedia. |

Catatan: `shares` dan `saves` tidak universal. Bila tidak didukung platform, statusnya `unsupported`, bukan `0`.

## 4.5 Formula ER kanonik

Semua persentase memakai satu konvensi (D-009): perhitungan internal dan nilai tersimpan berupa rasio pecahan 0–1 (mis. 0,05 = 5%), dikalikan 100 hanya saat ditampilkan atau diekspor untuk tampilan. Nilai tampilan memakai format yang sama di semua permukaan dan menjelaskan bahwa persen berarti per 100; implementasi wajib menguji konvensi ini.

| `formula_key` | Nama | Rumus | Aturan |
|---|---|---|---|
| `er_followers_snapshot` | ER by Followers (snapshot) | `(jumlah interaksi yang tersedia / followers pada snapshot terpilih) × 100` | Hanya metrik interaksi yang tersedia yang dijumlahkan; daftar disimpan. Bila ada metrik interaksi yang didefinisikan formula tidak tersedia, tandai `partial`. |
| `average_er_followers` | Average ER by Followers | `mean(interaksi_post_i / followers_snapshot_terpilih × 100)` untuk post yang valid | Satu snapshot followers yang sama dipakai untuk semua post; snapshot dipilih eksplisit. Bila ada post tanpa metrik interaksi yang lengkap, keluarkan dari rata-rata dan laporkan jumlah yang dikecualikan; bila tidak ada post valid → N/A. |
| `er_reach` | ER by Reach | `(jumlah interaksi yang tersedia / reach) × 100` | Hanya untuk reach dari insight akun terotorisasi pada periode yang sama. Reach publik tidak boleh dipakai. |
| `er_views` | ER by Views | `(jumlah interaksi yang tersedia / views) × 100` | Hanya bila definisi views platform diketahui untuk konten tersebut dan ditampilkan. |
| `video_engagement` | Video Engagement | `(jumlah interaksi video yang tersedia / denominator terpilih) × 100` | Watch time/completion tidak masuk numerator; ditampilkan terpisah. Denominator harus dinyatakan (followers, reach, atau views). |

### 4.5.1 Aturan wajib kalkulator

- **Interaksi yang dihitung:** daftar eksplisit dari field yang tersedia. Contoh: `likes + comments` bila shares/saves tidak tersedia, dengan label parsial dan alasan.
- **Kelengkapan formula:** setiap formula mendefinisikan himpunan metrik interaksi yang diharapkan. Metrik yang tidak tersedia untuk platform/izin/post menandai hasil `partial` dan dicatat alasannya. Zona penyimpangan ini harus konsisten di semua fitur.
- **Denominator:** nol, negatif, hilang, atau bukan angka → `N/A`; tidak ada `Infinity`/`NaN`.
- **Post dikecualikan:** daftar dan alasannya harus bisa dilihat; jumlah post yang dihitung dan dikecualikan ditampilkan.
- **Average vs median:** keduanya tersedia bila data cukup; median ditampilkan untuk mengurangi distorsi outlier.
- **Komparabilitas:** dua ER hanya sebanding bila `formula_key`, versi, platform, jenis konten, rentang tanggal, snapshot followers (untuk formula followers), dan cakupan metrik kompatibel. Jika tidak, tampilkan peringatan dan jangan membuat ranking gabungan yang tampak meyakinkan.

## 4.6 Aturan snapshot dan histori

- Snapshot bersifat append-only. Koreksi membuat snapshot/versi baru dengan alasan, bukan menimpa.
- Grafik histori hanya memakai titik bertanggal yang benar-benar ada.
- Dilarang menginterpolasi titik masa lalu untuk menciptakan riwayat, atau menaruh snapshot pertama di tanggal yang lebih awal dari waktu koleksi sebenarnya. Untuk data impor historis, tanggal yang diberikan pengguna dipakai sebagai `captured_at` atau `collected_at` sesuai template dan diberi label impor.
- `Growth (%) = (nilai_sekarang − nilai_sebelumnya) / nilai_sebelumnya × 100`. Bila `nilai_sebelumnya` nol atau hilang → N/A dengan alasan. Bila `nilai_sekarang` hilang → N/A, bukan penurunan 100%.
- Perbandingan periode hanya memakai jendela yang dinyatakan dan panjang yang sebanding; jika tidak, tampilkan peringatan.

## 4.7 Aturan kesegaran dan konflik

- Kesegaran dihitung dari `collected_at` (atau `captured_at` bila `collected_at` tidak tersedia untuk impor) terhadap waktu acuan dan ambang konteks.
- Data stale tetap ditampilkan dengan label; tidak dihapus dan tidak dianggap nol.
- Bila dua sumber memberi nilai berbeda untuk metrik dan periode yang sama, tampilkan konflik; jangan merata-ratakan atau memilih yang lebih tinggi.
- Sinkronisasi yang gagal tidak pernah menulis `0` atau `NULL` pengganti ke metrik valid terakhir. Ia hanya mencatat kegagalan.

## 4.8 Kebutuhan penghapusan dan ekspor data

- Ekspor workspace mencakup data profil, snapshot, post, perhitungan tersimpan, kampanye, dan metadata provenance dalam format yang didokumentasikan.
- Penghapusan workspace menghapus/menganonimkan data sesuai kebijakan retensi yang disetujui; token dicabut lebih dulu; audit event penghapusan tetap disimpan tanpa PII berlebih.
- File impor sementara dan file ekspor mengikuti masa retensi yang disetujui. Tautan unduhan harus kedaluwarsa dan terikat workspace.
