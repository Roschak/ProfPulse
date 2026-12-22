# ProfPulse — Dokumentasi Produk

> **Status paket:** Baseline dokumentasi selesai dan telah diaudit sebagai dokumen; **implementasi aplikasi belum dimulai**.
> **Gate saat ini:** Menunggu persetujuan pengguna sebelum memulai fitur pertama.
> **Sumber utama:** [`ProfPulse_Master_Feature_PRD.md`](../ProfPulse_Master_Feature_PRD.md) (tidak diubah).

Paket ini menerjemahkan PRD sumber menjadi kebutuhan yang dapat dibangun, diuji, diaudit, dan dilaporkan satu fitur demi satu fitur. Paket ini **bukan** klaim bahwa fitur sudah berjalan.

## Mulai dari mana

1. Baca [laporan baseline](reports/000-dokumentasi-baseline-report.md) untuk ringkasan hasil, batas audit, dan keputusan yang diminta.
2. Baca [status](STATUS.md) untuk melihat posisi setiap fitur.
3. Baca [PRD rinci](01-prd/README.md) untuk memahami produk dan batasannya.
4. Baca [protokol kerja](02-protocol/README.md) untuk memahami aturan satu fitur, audit, artefak, dan gate.
5. Buka [katalog fitur](03-features/README.md) untuk masuk ke spesifikasi dan artefak per fitur.

## Peta folder

```text
docs/
├── README.md                         ← Anda di sini
├── STATUS.md                         ← status terkini semua fitur dan gate
├── 00-governance/
│   ├── glossary.md
│   ├── traceability-matrix.md
│   ├── assumptions-and-open-questions.md
│   └── decision-log.md
├── 01-prd/
│   ├── README.md
│   ├── 01-product-context.md
│   ├── 02-users-jobs-and-scope.md
│   ├── 03-functional-requirements.md
│   ├── 04-data-and-metric-requirements.md
│   ├── 05-non-functional-requirements.md
│   ├── 06-compliance-and-risks.md
│   ├── 07-release-plan-and-success-metrics.md
│   └── 08-acceptance-criteria.md
├── 02-protocol/
│   ├── README.md
│   ├── 01-lifecycle-and-gates.md
│   ├── 02-feature-workflow.md
│   ├── 03-audit-protocol.md
│   ├── 04-artifact-and-report-protocol.md
│   ├── 05-data-provenance-and-metric-protocol.md
│   ├── 06-security-privacy-compliance-protocol.md
│   ├── 07-testing-protocol.md
│   ├── 08-change-control-and-decisions.md
│   └── templates/
├── 03-features/
│   ├── README.md
│   └── F-xx-<nama>/
│       ├── spec.md                   ← kebutuhan, aturan, edge case, acceptance, rencana uji
│       └── artifact.md               ← catatan aktual: selesai, belum, bukti, audit, gate
├── audit/
│   └── 000-dokumentasi-baseline-audit.md
└── reports/
    └── 000-dokumentasi-baseline-report.md
```

## Konvensi ID

| Awalan | Arti | Contoh |
|---|---|---|
| `F-xx` | Fitur | `F-08` |
| `FR-xx-nn` | Functional requirement untuk fitur `F-xx` | `FR-08-03` |
| `AC-xx-nn` | Acceptance criterion berbasis Given/When/Then | `AC-08-04` |
| `E2E-xx-nn` | Skenario end-to-end | `E2E-08-02` |
| `NFR-xx` | Non-functional requirement | `NFR-SEC-03` |
| `OQ-xx` | Pertanyaan terbuka | `OQ-04` |
| `D-xxx` | Keputusan yang tercatat | `D-003` |
| `A-xxx` | Temuan audit | `A-004` |

## Status yang dipakai

- **Dokumen:** `Draft` → `Dalam audit` → `Lulus audit dokumen` → `Disetujui pengguna`.
- **Implementasi:** `Belum dimulai` → `Sedang dikerjakan` → `Siap diaudit` → `Audit gagal` → `Audit lulus` → `Menunggu acceptance pengguna` → `Selesai`.
- **Gate:** `Terbuka` hanya jika artefak lengkap, audit lulus, dan pengguna sudah menyetujui kelanjutan.

Definisi lengkap ada di [protokol lifecycle dan gate](02-protocol/01-lifecycle-and-gates.md).

## Batasan paket baseline

- PRD sumber tetap menjadi acuan produk tertinggi. Bila dokumen turunan tampak berbeda, PRD sumber yang berlaku sampai ada keputusan perubahan yang dicatat.
- Audit baseline hanya memeriksa dokumen: kelengkapan, konsistensi, ketertelusuran, dan dapat-tidaknya diuji. Tidak ada aplikasi, API, database, atau UI yang dijalankan.
- Semua status API, kuota, izin, dan ketentuan platform harus diverifikasi ulang sebelum integrasi dibangun.
- Keputusan teknis yang belum dipilih (stack, hosting, basis data, penyedia autentikasi) dicatat sebagai asumsi atau pertanyaan terbuka, bukan diam-diam ditetapkan.
