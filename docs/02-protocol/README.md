# Protokol Kerja ProfPulse

Protokol ini mengatur bagaimana fitur direncanakan, dibangun, diaudit, dilaporkan, dan disetujui. Tujuannya bukan memperlambat pekerjaan, melainkan memastikan tidak ada fitur yang disebut “selesai” tanpa bukti dan tanpa persetujuan pengguna.

## Urutan baca

1. [Lifecycle dan gate](01-lifecycle-and-gates.md) — status resmi, syarat berpindah tahap, aturan berhenti.
2. [Workflow fitur](02-feature-workflow.md) — langkah operasional dari memilih fitur sampai laporan.
3. [Protokol audit](03-audit-protocol.md) — dimensi audit, tingkat keparahan, bukti, kriteria lulus.
4. [Protokol artefak dan laporan](04-artifact-and-report-protocol.md) — isi wajib artefak fitur dan laporan.
5. [Protokol data, provenance, dan metrik](05-data-provenance-and-metric-protocol.md) — aturan implementasi angka.
6. [Protokol keamanan, privasi, dan kepatuhan](06-security-privacy-compliance-protocol.md) — batas yang tidak boleh dilanggar.
7. [Protokol pengujian](07-testing-protocol.md) — jenis uji, lingkungan, bukti, regresi.
8. [Kontrol perubahan dan keputusan](08-change-control-and-decisions.md) — cara mengubah spec dan mencatat keputusan.

## Template

- [Template spec fitur](templates/feature-spec.template.md)
- [Template artefak fitur](templates/artifact.template.md)
- [Template laporan fitur](templates/feature-report.template.md)
- [Template laporan audit](templates/audit-report.template.md)

## Aturan yang paling sering dilanggar

- **Jangan lanjut tanpa “lanjut”.** Audit lulus tidak membuka gate berikutnya; persetujuan pengguna yang membuka.
- **Jangan sebut selesai tanpa bukti.** “Sudah dicek” bukan bukti; tulis apa yang dijalankan, di mana, dan hasilnya.
- **Jangan sembunyikan yang belum.** Artefak wajib memuat daftar pekerjaan yang belum dikerjakan dan risikonya.
- **Jangan ubah syarat diam-diam.** Jika implementasi tidak mungkin memenuhi spec, catat penyimpangan dan minta keputusan sebelum menandai lulus.
- **Jangan campur mock dengan live.** Bukti dengan data mock/seed harus berlabel demikian.
