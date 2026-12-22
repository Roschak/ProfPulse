# Glosarium

Istilah berikut berlaku di seluruh dokumen ProfPulse. Bila istilah platform berbeda dari istilah kanonik, nama asli platform tetap disimpan di samping alias kanonik.

| Istilah | Definisi operasional |
|---|---|
| **Metrik** | Nilai yang diukur atau dilaporkan untuk sebuah profil, post, atau audiens pada cakupan waktu tertentu. Contoh: `followers_total`, `likes`. |
| **Interaksi** | Jumlah tipe interaksi yang dipilih dan tersedia untuk sebuah post, misalnya likes, comments, shares, saves. Bukan metrik platform tunggal kecuali platform memang menyediakannya. |
| **Engagement Rate (ER)** | Rasio terhitung antara interaksi dan denominator yang dinyatakan (followers, reach, atau views). ER selalu membawa nama formula, numerator, denominator, cakupan metrik, dan versi formula. |
| **Reach** | Jumlah akun unik yang melihat konten, hanya jika platform menyediakannya melalui insight resmi. Tidak sama dengan followers, impressions, atau views. |
| **Views** | Jumlah tampilan konten menurut definisi platform tertentu. Definisi wajib dicatat; views dari platform berbeda tidak digabung tanpa peringatan. |
| **Impressions** | Jumlah penayangan konten, termasuk pengulangan bila platform mendefinisikannya demikian. Tidak disamakan dengan reach. |
| **Snapshot** | Rekaman berdiri sendiri untuk sebuah nilai pada waktu tertentu, disimpan tanpa menimpa snapshot lama. |
| **Provenance** | Jejak asal data: tipe sumber, penyedia, metode akses, cakupan izin, waktu koleksi, versi API/skema, dan status kualitas. |
| **Source type** | `official_api`, `third_party_api`, `public_data`, `user_import`, atau `demo`. |
| **Access scope** | `owner_authorized`, `page_authorized`, `public`, atau `imported`. |
| **Nilai hilang (missing)** | Metrik tidak tersedia karena tidak dikumpulkan, gagal diambil, atau belum diimpor. Disimpan sebagai `NULL` dengan status, bukan `0`. |
| **Tidak didukung (unsupported)** | Platform, izin, atau jenis konten memang tidak menyediakan metrik tersebut. Disimpan sebagai `NULL` dengan status `unsupported` dan alasan. |
| **Nilai nol terukur** | Sumber benar-benar melaporkan nilai `0`. Ini nilai valid dan berbeda dari missing. |
| **Estimasi** | Nilai turunan atau perkiraan yang diberi label `is_estimated=true`. Tidak boleh ditampilkan seolah metrik resmi platform. |
| **Stale** | Data pernah valid tetapi umurnya melewati ambang kesegaran yang berlaku untuk konteks tampilan. Data tetap ditampilkan dengan label, bukan dihapus. |
| **Coverage** | Proporsi atau daftar metrik/post yang dibutuhkan sebuah analisis dan benar-benar tersedia untuk analisis itu. |
| **Partial** | Perhitungan dapat dilakukan dengan sebagian input yang didefinisikan formula, tetapi ada input wajib yang hilang/tidak didukung. Hasil diberi label parsial dan daftar input yang dipakai. |
| **Comparable** | Dua nilai atau profil dapat dibandingkan tanpa peringatan definisi bila platform, formula, jenis konten, rentang tanggal, snapshot followers, dan cakupan metrik kompatibel. |
| **Demo dataset** | Data sintetis atau sampel berlabel `demo` untuk mencoba UI, formula, dan alur tanpa mengklaim sebagai data nyata. |
| **ProfPulse Score** | Skor internal opsional yang dapat dikonfigurasi. Bukan skor resmi platform dan bukan jaminan keberhasilan kampanye. |
| **Review flag** | Tanda untuk ditinjau manusia. Bukan bukti fake follower, fraud, atau penyebab kinerja. |
| **Audit E2E** | Pemeriksaan menyeluruh terhadap satu fitur dari syarat sampai bukti eksekusi, termasuk jalur gagal, batas data, izin, regresi, dan dokumentasi. |
| **Artefak fitur** | Catatan aktual pada `artifact.md`: yang selesai, yang belum, bukti, temuan, keputusan, risiko, dan gate. |
| **Gate** | Syarat formal untuk berpindah tahap. Gate tidak terbuka otomatis hanya karena pekerjaan teknis selesai. |
| **Workspace** | Batas isolasi data dan kolaborasi bagi satu pengguna atau organisasi. |
| **Actor** | Pengguna atau proses sistem yang melakukan aksi. Role menentukan izin, tetapi kepemilikan resource tetap diperiksa terpisah. |
