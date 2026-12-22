# PRD Rinci ProfPulse

Bagian ini menerjemahkan PRD sumber menjadi spesifikasi produk yang dapat ditelusuri. Spesifikasi implementasi per fitur ada di [`../03-features/`](../03-features/README.md); dokumen di sini menetapkan aturan bersama yang berlaku untuk semua fitur.

| Dokumen | Isi |
|---|---|
| [01-product-context.md](01-product-context.md) | Masalah, definisi produk, tujuan, non-tujuan, prinsip, dan batasan. |
| [02-users-jobs-and-scope.md](02-users-jobs-and-scope.md) | Persona, jobs-to-be-done, perjalanan pengguna, lingkup per rilis, matriks platform. |
| [03-functional-requirements.md](03-functional-requirements.md) | Katalog kapabilitas, kebutuhan lintas fitur, dan perilaku sistem bersama. |
| [04-data-and-metric-requirements.md](04-data-and-metric-requirements.md) | Model data kanonik, enum provenance, kamus metrik, aturan formula dan perbandingan. |
| [05-non-functional-requirements.md](05-non-functional-requirements.md) | Keamanan, privasi, performa, aksesibilitas, observabilitas, dan kualitas lain. |
| [06-compliance-and-risks.md](06-compliance-and-risks.md) | Kepatuhan platform, perlindungan data, register risiko, dan batas klaim. |
| [07-release-plan-and-success-metrics.md](07-release-plan-and-success-metrics.md) | Urutan pembangunan, dependensi, gate rilis, dan metrik keberhasilan. |
| [08-acceptance-criteria.md](08-acceptance-criteria.md) | Acceptance induk yang diturunkan dari PRD sumber §10. |

## Otoritas dokumen

1. [`ProfPulse_Master_Feature_PRD.md`](../../ProfPulse_Master_Feature_PRD.md) — sumber produk tertinggi.
2. PRD rinci ini — aturan bersama turunan sumber.
3. `spec.md` per fitur — rincian yang tidak boleh bertentangan dengan dua tingkat di atas.
4. `artifact.md` per fitur — catatan aktual; tidak boleh mengubah syarat, hanya melaporkan keadaan dan penyimpangan yang sudah disetujui.

Bila terjadi konflik, ikuti [protokol kontrol perubahan](../02-protocol/08-change-control-and-decisions.md).
