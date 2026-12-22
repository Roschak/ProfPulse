// Pemeriksa dokumen baseline ProfPulse. Hanya memeriksa dokumen; tidak menguji aplikasi.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(scriptDir, "..", "..");
const DOCS = path.join(ROOT, "docs");
const FEATURES_DIR = path.join(DOCS, "03-features");
const TEMPLATES_DIR = path.join(DOCS, "02-protocol", "templates");
const SOURCE_PRD = path.join(ROOT, "ProfPulse_Master_Feature_PRD.md");
const SOURCE_SHA256 = "ca167eabf5105560705daa29d282df9245f8a77da6bee13123b0b4927a1da290";
const UPDATED = "2026-12-22";
const EXPECTED_ORDER = ["F-01", "F-02", "F-06", "F-04", "F-05", "F-07", "F-08", "F-09", "F-11", "F-10", "F-12", "F-14", "F-03", "F-21", "F-15", "F-16", "F-13", "F-17", "F-18", "F-19", "F-20"];

const checks = [];
const failures = [];
const info = [];
function check(category, name, ok, detail = "") {
  checks.push({ category, name, ok });
  if (!ok) failures.push({ category, name, detail: detail || "gagal" });
  return ok;
}
function rel(p) {
  return path.relative(ROOT, p).replaceAll("\\", "/");
}
function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}
function splitRow(line) {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|")) {
    let bs = 0;
    for (let i = s.length - 2; i >= 0 && s[i] === "\\"; i--) bs++;
    if (bs % 2 === 0) s = s.slice(0, -1);
  }
  const cells = [];
  let cur = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "\\" && s[i + 1] === "|") {
      cur += "|";
      i++;
    } else if (ch === "|") {
      cells.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}
function tableBlocks(text) {
  const blocks = [];
  let cur = [];
  let inFence = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      if (cur.length) { blocks.push(cur); cur = []; }
      continue;
    }
    if (!inFence && /^\s*\|.*\|\s*$/.test(line)) cur.push(line);
    else if (cur.length) { blocks.push(cur); cur = []; }
  }
  if (cur.length) blocks.push(cur);
  return blocks;
}
function stripCode(text) {
  return text
    .split(/\r?\n/)
    .filter((_, i, arr) => {
      let inFence = false;
      for (let j = 0; j < i; j++) if (/^\s*```/.test(arr[j])) inFence = !inFence;
      return !inFence && !/^\s*```/.test(arr[i]);
    })
    .join("\n")
    .replace(/`[^`\n]*`/g, "");
}

// 1. Struktur file wajib
const required = [
  "README.md", "STATUS.md",
  "00-governance/glossary.md", "00-governance/traceability-matrix.md",
  "00-governance/assumptions-and-open-questions.md", "00-governance/decision-log.md",
  "01-prd/README.md", "01-prd/01-product-context.md", "01-prd/02-users-jobs-and-scope.md",
  "01-prd/03-functional-requirements.md", "01-prd/04-data-and-metric-requirements.md",
  "01-prd/05-non-functional-requirements.md", "01-prd/06-compliance-and-risks.md",
  "01-prd/07-release-plan-and-success-metrics.md", "01-prd/08-acceptance-criteria.md",
  "02-protocol/README.md", "02-protocol/01-lifecycle-and-gates.md", "02-protocol/02-feature-workflow.md",
  "02-protocol/03-audit-protocol.md", "02-protocol/04-artifact-and-report-protocol.md",
  "02-protocol/05-data-provenance-and-metric-protocol.md", "02-protocol/06-security-privacy-compliance-protocol.md",
  "02-protocol/07-testing-protocol.md", "02-protocol/08-change-control-and-decisions.md",
  "02-protocol/templates/feature-spec.template.md", "02-protocol/templates/artifact.template.md",
  "02-protocol/templates/feature-report.template.md", "02-protocol/templates/audit-report.template.md",
  "03-features/README.md",
  "audit/000-dokumentasi-baseline-audit.md", "reports/000-dokumentasi-baseline-report.md",
];
for (const r of required) check("STR", `file wajib: docs/${r}`, fs.existsSync(path.join(DOCS, r)));
check("STR", "PRD sumber ada", fs.existsSync(SOURCE_PRD));
check("STR", "tools verifikasi ada", fs.existsSync(path.join(DOCS, "tools", "verify-docs.mjs")));

// 2. Tautan relatif (template dikecualikan karena memang berisi placeholder)
const mdFiles = walk(DOCS).filter((p) => p.toLowerCase().endsWith(".md"));
let linkCount = 0;
for (const file of mdFiles) {
  if (file.startsWith(TEMPLATES_DIR + path.sep)) continue;
  const text = stripCode(fs.readFileSync(file, "utf8"));
  const re = /!?\[[^\]]*\]\(([^)\n]+)\)/g;
  let m;
  while ((m = re.exec(text))) {
    let target = m[1].trim();
    if (target.startsWith("<") && target.endsWith(">")) target = target.slice(1, -1);
    target = target.split(/\s+/)[0];
    if (/^(https?:|mailto:|tel:)/i.test(target) || target.startsWith("#")) continue;
    const clean = target.split("#")[0].split("?")[0];
    if (!clean) continue;
    let decoded = clean;
    try { decoded = decodeURIComponent(clean); } catch { /* biarkan */ }
    const resolved = path.resolve(path.dirname(file), decoded);
    linkCount++;
    if (!check("LNK", `tautan ${rel(file)} -> ${target}`, fs.existsSync(resolved), `target tidak ditemukan: ${rel(resolved)}`)) {
      // detail sudah dicatat oleh check
    }
  }
}
info.push(`Tautan relatif diperiksa: ${linkCount} (template dikecualikan).`);

// 3. Well-formedness tabel markdown
let tableCount = 0;
for (const file of mdFiles) {
  const blocks = tableBlocks(fs.readFileSync(file, "utf8"));
  tableCount += blocks.length;
  for (const block of blocks) {
    const widths = block.map((l) => splitRow(l).length);
    const expected = widths[0];
    const ok = widths.every((w) => w === expected);
    check("TBL", `kolom tabel konsisten: ${rel(file)} (${block[0].slice(0, 45)}...)`, ok, `lebar kolom: ${widths.join(",")}`);
    if (block.length >= 2) {
      const sepOk = splitRow(block[1]).every((c) => /^:?-{3,}:?$/.test(c));
      check("TBL", `baris pemisah tabel valid: ${rel(file)} (${block[0].slice(0, 45)}...)`, sepOk);
    }
  }
}
info.push(`Blok tabel diperiksa: ${tableCount}.`);

// 4. Status, katalog, fitur
const featureDirs = fs.existsSync(FEATURES_DIR)
  ? fs.readdirSync(FEATURES_DIR, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()
  : [];
check("STR", "jumlah folder fitur = 21", featureDirs.length === 21, `ditemukan ${featureDirs.length}`);
for (const d of featureDirs) {
  const prefix = d.slice(0, 4);
  check("STR", `folder ASCII kebab-case: ${d}`, /^F-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(d) && EXPECTED_ORDER.includes(prefix), d);
  check("STR", `spec.md ada: ${d}`, fs.existsSync(path.join(FEATURES_DIR, d, "spec.md")));
  check("STR", `artifact.md ada: ${d}`, fs.existsSync(path.join(FEATURES_DIR, d, "artifact.md")));
}

const statusText = fs.existsSync(path.join(DOCS, "STATUS.md")) ? fs.readFileSync(path.join(DOCS, "STATUS.md"), "utf8") : "";
const statusRows = [];
for (const line of statusText.split(/\r?\n/)) {
  if (!/^\|\s*\d+\s*\|\s*\[F-\d{2}\]/.test(line)) continue;
  const c = splitRow(line);
  const id = (c[1].match(/\[(F-\d{2})\]/) || [])[1];
  const link = (c[1].match(/\(([^)]+)\)/) || [])[1];
  statusRows.push({ order: Number(c[0]), id, link, name: c[2], release: c[3], doc: c[4], impl: c[5], audit: c[6], gate: c[7] });
}
check("STA", "STATUS.md memuat 21 baris fitur", statusRows.length === 21, `ditemukan ${statusRows.length}`);
check("STA", "urutan bangun STATUS.md sesuai keputusan", JSON.stringify(statusRows.map((r) => r.id)) === JSON.stringify(EXPECTED_ORDER), statusRows.map((r) => r.id).join(","));
for (const [i, r] of statusRows.entries()) {
  check("STA", `STATUS ${r.id}: urutan ${i + 1}`, r.order === i + 1, `tertulis ${r.order}`);
  check("STA", `STATUS ${r.id}: status dokumen`, r.doc === "Lulus audit dokumen", r.doc);
  check("STA", `STATUS ${r.id}: implementasi belum dimulai`, r.impl === "Belum dimulai", r.impl);
  check("STA", `STATUS ${r.id}: audit dokumen lulus`, r.audit === "Lulus (dokumen)", r.audit);
  check("STA", `STATUS ${r.id}: gate terkunci`, r.gate === "Terkunci", r.gate);
  const expectedFolder = r.link ? r.link.split("/")[1] : "";
  check("STA", `STATUS ${r.id}: folder cocok`, featureDirs.includes(expectedFolder), `${r.link}`);
}
check("STA", "folder fitur = fitur di STATUS", JSON.stringify(featureDirs.map((d) => d.slice(0, 4)).sort()) === JSON.stringify([...EXPECTED_ORDER].sort()));

const catalogPath = path.join(FEATURES_DIR, "README.md");
const catalogText = fs.existsSync(catalogPath) ? fs.readFileSync(catalogPath, "utf8") : "";
const catalogRows = [];
let totals = null;
for (const line of catalogText.split(/\r?\n/)) {
  if (!/^\|\s*\d+\s*\|\s*\[F-\d{2}\]/.test(line)) continue;
  const c = splitRow(line);
  catalogRows.push({ order: Number(c[0]), id: (c[1].match(/\[(F-\d{2})\]/) || [])[1], name: c[2], release: c[3], docs: c[4], deps: c[5], scope: c[6] });
}
check("STA", "katalog memuat 21 fitur", catalogRows.length === 21, `ditemukan ${catalogRows.length}`);
check("STA", "urutan katalog sesuai keputusan", JSON.stringify(catalogRows.map((r) => r.id)) === JSON.stringify(EXPECTED_ORDER));
check("STA", "urutan katalog 1..21", catalogRows.every((r, i) => r.order === i + 1));
for (const line of catalogText.split(/\r?\n/)) {
  if (/^\|\s*21\s*\|/.test(line)) {
    const c = splitRow(line);
    if (c.length === 5 && c.slice(1, 4).every((x) => /^\d+$/.test(x))) totals = c.slice(0, 4).map(Number);
  }
}

let totalFR = 0, totalAC = 0, totalE2E = 0, totalAT = 0, uncoveredFromE2E = 0;
const nonLatin = /[\u0400-\u04FF\u4E00-\u9FFF\u0600-\u06FF\u3040-\u30FF\uAC00-\uD7AF]/;
const placeholderRe = /\b(TODO|TBD|FIXME|XXX|lorem ipsum)\b|F-xx|FR-xx|AC-xx|E2E-xx|AT-xx|YYYY-MM-DD/i;
const requiredSpecSections = Array.from({ length: 17 }, (_, i) => i + 1);
const requiredArtifactSections = ["Ringkasan keadaan", "Yang sudah dikerjakan", "Yang belum dikerjakan", "Bukti verifikasi", "Temuan audit", "Keputusan dan penyimpangan", "Risiko dan batasan", "Gate berikutnya"];

function fieldOf(text, name) {
  for (const line of text.split(/\r?\n/)) {
    if (!/^\|/.test(line)) continue;
    const c = splitRow(line);
    if (c[0] === name) return c[1] ?? "";
  }
  return null;
}

for (const d of featureDirs) {
  const xx = d.slice(2, 4);
  const specPath = path.join(FEATURES_DIR, d, "spec.md");
  const artPath = path.join(FEATURES_DIR, d, "artifact.md");
  if (!fs.existsSync(specPath) || !fs.existsSync(artPath)) continue;
  const spec = fs.readFileSync(specPath, "utf8");
  const art = fs.readFileSync(artPath, "utf8");
  const tag = `F-${xx}`;

  const specSections = spec.split(/\r?\n/).map((l) => (l.match(/^## (\d+)\.\s/) || [])[1]).filter(Boolean).map(Number);
  check("FRM", `${tag}: bagian spec 1–17 lengkap & urut`, JSON.stringify(specSections) === JSON.stringify(requiredSpecSections), `ditemukan ${specSections.join(",")}`);
  check("FRM", `${tag}: metadata ID`, fieldOf(spec, "ID") === tag, fieldOf(spec, "ID") ?? "tidak ada");
  check("FRM", `${tag}: metadata fase`, Boolean(fieldOf(spec, "Fase")), "Fase kosong");
  for (const [k, v] of [["Status dokumen", "Lulus audit dokumen"], ["Status implementasi", "Belum dimulai"]]) {
    check("FRM", `${tag}: spec ${k}`, fieldOf(spec, k) === v, fieldOf(spec, k) ?? "tidak ada");
  }
  check("FRM", `${tag}: metadata sumber/dependensi/enables`, ["Sumber PRD", "Dependensi", "Dibutuhkan oleh"].every((k) => (fieldOf(spec, k) || "").length > 0));
  check("FRM", `${tag}: tanggal update`, fieldOf(spec, "Terakhir diperbarui") === UPDATED, fieldOf(spec, "Terakhir diperbarui") ?? "tidak ada");
  const statusRow = statusRows.find((r) => r.id === tag);
  check("FRM", `${tag}: urutan bangun = STATUS`, statusRow && Number(fieldOf(spec, "Urutan bangun")) === statusRow.order, fieldOf(spec, "Urutan bangun") ?? "tidak ada");

  const frRows = spec.split(/\r?\n/).filter((l) => /^\|\s*FR-\d{2}-\d{2}\s*\|/.test(l)).map(splitRow).filter((c) => c.length === 5);
  const acRows = spec.split(/\r?\n/).filter((l) => /^\|\s*AC-\d{2}-\d{2}\s*\|/.test(l)).map(splitRow).filter((c) => c.length === 5);
  const e2eRows = spec.split(/\r?\n/).filter((l) => /^\|\s*E2E-\d{2}-\d{2}\s*\|/.test(l)).map(splitRow).filter((c) => c.length === 6);
  const frMap = new Map(), acMap = new Map(), e2eMap = new Map();
  for (const [i, c] of frRows.entries()) {
    const want = `FR-${xx}-${String(i + 1).padStart(2, "0")}`;
    check("TRC", `${tag}: definisi ${want}`, c[0] === want && !frMap.has(c[0]), c[0]);
    frMap.set(c[0], { ac: c[4], text: c[1] });
    check("TRC", `${want}: teks kebutuhan tidak kosong`, c[1].length > 20);
    check("TRC", `${want}: prioritas Wajib`, c[2] === "Wajib", c[2]);
  }
  for (const [i, c] of acRows.entries()) {
    const want = `AC-${xx}-${String(i + 1).padStart(2, "0")}`;
    check("TRC", `${tag}: definisi ${want}`, c[0] === want && !acMap.has(c[0]), c[0]);
    acMap.set(c[0], { fr: c[2], ac: c[1], evidence: c[4] });
    check("TRC", `${want}: format Given/When/Then`, /\*\*Given\*\*/.test(c[1]) && /\*\*when\*\*/.test(c[1]) && /\*\*then\*\*/.test(c[1]));
    const wantFR = `FR-${xx}-${String(i + 1).padStart(2, "0")}`;
    check("TRC", `${want}: merujuk ${wantFR}`, c[2] === wantFR, c[2]);
    const wantAT = `AT-${xx}-${String(i + 1).padStart(2, "0")}`;
    check("TRC", `${want}: rencana uji ${wantAT}`, c[4].includes(wantAT), c[4]);
  }
  for (const [i, c] of e2eRows.entries()) {
    const want = `E2E-${xx}-${String(i + 1).padStart(2, "0")}`;
    check("TRC", `${tag}: definisi ${want}`, c[0] === want && !e2eMap.has(c[0]), c[0]);
    const refs = [...c[5].matchAll(/AC-\d{2}-\d{2}/g)].map((m) => m[0]);
    e2eMap.set(c[0], refs);
    check("TRC", `${want}: memiliki AC valid`, refs.length > 0 && refs.every((r) => acMap.has(r)), c[5]);
    check("TRC", `${want}: field skenario lengkap`, c.slice(1, 5).every((x) => x.length > 0));
  }
  check("TRC", `${tag}: jumlah FR = jumlah AC`, frRows.length === acRows.length && frRows.length > 0, `${frRows.length} vs ${acRows.length}`);
  check("TRC", `${tag}: jumlah E2E > 0`, e2eRows.length > 0);
  const atTotal = acRows.length;
  for (const [id, f] of frMap) {
    const acId = f.ac.match(/AC-\d{2}-\d{2}/)?.[0] ?? "";
    check("TRC", `${id}: FR -> AC valid`, acMap.has(acId), f.ac);
  }
  const e2eCovered = new Set();
  for (const [id, refs] of e2eMap) for (const r of refs) if (acMap.has(r)) e2eCovered.add(r);
  let atCount = 0;
  for (const [id, a] of acMap) {
    const ev = a.evidence.match(/E2E-\d{2}-\d{2}/g) || [];
    check("TRC", `${id}: semua rujukan E2E ada`, ev.every((r) => e2eMap.has(r)), ev.join(", "));
    const ownAT = id.replace("AC-", "AT-");
    if (a.evidence.includes(ownAT)) atCount++;
    for (const r of ev) check("TRC", `${id}: dirujuk oleh ${r}`, (e2eMap.get(r) || []).includes(id), `${r} tidak mencantumkan ${id}`);
  }
  check("TRC", `${tag}: rencana AT per AC lengkap`, atCount === acRows.length, `${atCount}/${acRows.length}`);
  totalFR += frRows.length; totalAC += acRows.length; totalE2E += e2eRows.length; totalAT += atCount;
  uncoveredFromE2E += [...acMap.keys()].filter((id) => !e2eCovered.has(id)).length;

  check("TXT", `${tag}: spec tanpa placeholder`, !placeholderRe.test(spec), (spec.match(placeholderRe) || [""])[0]);
  check("TXT", `${tag}: artefak tanpa placeholder`, !placeholderRe.test(art), (art.match(placeholderRe) || [""])[0]);
  check("TXT", `${tag}: spec hanya aksara Latin/umum`, !nonLatin.test(spec), "ada karakter non-Latin");
  check("TXT", `${tag}: artefak hanya aksara Latin/umum`, !nonLatin.test(art), "ada karakter non-Latin");
  check("DOC", `${tag}: aturan missing vs nol`, /`NULL`/.test(spec) && /nol terukur disimpan sebagai `0`/.test(spec));
  check("DOC", `${tag}: larangan Infinity/NaN`, /Infinity/.test(spec) && /NaN/.test(spec));
  check("DOC", `${tag}: larangan klaim implementasi di spec`, /belum dijalankan pada baseline dokumentasi/i.test(spec));

  const artSections = art.split(/\r?\n/).map((l) => (l.match(/^##\s+(.+?)\s*$/) || [])[1]).filter(Boolean);
  for (const s of requiredArtifactSections) check("ART", `${tag}: bagian artefak "${s}"`, artSections.includes(s));
  check("ART", `${tag}: pernyataan belum diimplementasikan`, art.includes("**Fitur ini belum diimplementasikan.**"));
  check("ART", `${tag}: status dokumen di artefak`, fieldOf(art, "Status dokumen") === "Lulus audit dokumen", fieldOf(art, "Status dokumen") ?? "tidak ada");
  check("ART", `${tag}: status implementasi di artefak`, fieldOf(art, "Status implementasi") === "Belum dimulai", fieldOf(art, "Status implementasi") ?? "tidak ada");
  check("ART", `${tag}: gate terkunci di artefak`, /terkunci/i.test(fieldOf(art, "Status gate") || ""), fieldOf(art, "Status gate") ?? "tidak ada");
  check("ART", `${tag}: bukti eksekusi belum dijalankan`, art.includes("Belum dijalankan"));
  check("ART", `${tag}: menautkan spec`, /\[spec\.md\]\(spec\.md\)/.test(art));
}

check("STA", "total katalog = hasil hitung fitur", totals !== null && totals[0] === featureDirs.length && totals[1] === totalFR && totals[2] === totalAC && totals[3] === totalE2E, `katalog ${JSON.stringify(totals)} vs hitung [${featureDirs.length},${totalFR},${totalAC},${totalE2E}]`);
info.push(`Fitur: ${featureDirs.length}; FR: ${totalFR}; AC: ${totalAC}; E2E: ${totalE2E}; rencana AT per AC: ${totalAT}.`);
info.push(`AC yang belum dirujuk langsung oleh E2E (tetap memiliki rencana AT): ${uncoveredFromE2E}.`);

// 5. PRD sumber dan laporan
if (fs.existsSync(SOURCE_PRD)) {
  const h = crypto.createHash("sha256").update(fs.readFileSync(SOURCE_PRD)).digest("hex");
  check("SRC", "hash SHA-256 PRD sumber sama dengan baseline", h === SOURCE_SHA256, h);
  info.push(`PRD sumber SHA-256: ${h}.`);
  const auditPath = path.join(DOCS, "audit", "000-dokumentasi-baseline-audit.md");
  if (fs.existsSync(auditPath)) {
    const audit = fs.readFileSync(auditPath, "utf8");
    check("SRC", "audit baseline mencatat hash PRD sumber", audit.includes(SOURCE_SHA256));
    check("RPT", "audit baseline berisi keputusan LULUS", /\|\s*Keputusan\s*\|\s*LULUS\s*\|/.test(audit) && /LULUS/.test(audit.replace(/\|\s*Keputusan\s*\|\s*LULUS\s*\|/, "")));
    check("RPT", "audit baseline menyatakan batas: hanya dokumen", /hanya (memeriksa|audit) dokumen|audit dokumen/i.test(audit));
    for (const dim of ["D1", "D11"]) check("RPT", `audit baseline memuat dimensi ${dim}`, audit.includes(dim));
  }
  const reportPath = path.join(DOCS, "reports", "000-dokumentasi-baseline-report.md");
  if (fs.existsSync(reportPath)) {
    const report = fs.readFileSync(reportPath, "utf8");
    check("RPT", "laporan baseline menyatakan berhenti menunggu keputusan", /berhenti di sini dan menunggu keputusan Anda/i.test(report));
    check("RPT", "laporan baseline menyatakan implementasi belum dimulai", /implementasi (aplikasi )?belum dimulai/i.test(report));
    check("RPT", "laporan baseline menautkan audit baseline", /audit\/000-dokumentasi-baseline-audit\.md/.test(report));
  }
}

// Ringkasan
const cats = [...new Set(checks.map((c) => c.category))].sort();
console.log("Pemeriksaan dokumen baseline ProfPulse");
console.log(`Total pemeriksaan: ${checks.length}; lulus: ${checks.filter((c) => c.ok).length}; gagal: ${failures.length}`);
for (const cat of cats) {
  const cs = checks.filter((c) => c.category === cat);
  console.log(`  ${cat}: ${cs.filter((c) => c.ok).length}/${cs.length} lulus`);
}
for (const line of info) console.log(`INFO: ${line}`);
if (failures.length) {
  console.log("\nTEMUAN PEMERIKSAAN:");
  for (const f of failures) console.log(`  [${f.category}] ${f.name} :: ${f.detail}`);
  process.exitCode = 1;
} else {
  console.log("\nHASIL: LULUS — seluruh pemeriksaan dokumen baseline terpenuhi.");
}
