// Selective adaptation of owner 9edb3e2:src/lib/import/tqbs-workbook.js.
// Standard TQBS only. Never dispatch proprietary TRYON_V8_1 or archive formats.
import * as XLSX from "xlsx";
import { parseSheet, SPREADSHEET_LIMITS } from "./spreadsheet.js";
import { validateWorkbook } from "./tqbs.js";
import { isV81Workbook } from "./v81.js";

export const TQBS_SHEETS = Object.freeze(["MATA_PELAJARAN", "STIMULUS", "SOAL", "RESPON_KUNCI"]);
export const TQBS_METADATA_MAPPING = Object.freeze({
  theme: ["tema", "theme"], topic: ["topik", "topic"],
  clue: ["petunjuk", "clue"], estimate_minutes: ["estimasi_menit", "estimate_minutes"],
});
const HEADERS = {
  MATA_PELAJARAN: ["mapel_id", "jenjang", "kelas", "satuan_pendidikan", "mata_pelajaran", "kategori_mapel"],
  STIMULUS: ["stimulus_id", "jenis_stimulus", "konten_teks", "file_url", "hak_penggunaan"],
  SOAL: ["id_soal", "mapel_id", "jenjang", "kelas", "mata_pelajaran", "struktur_soal", "jenis_soal", "pertanyaan", "hak_penggunaan"],
  RESPON_KUNCI: ["id_soal", "teks_respon"],
};
const upper = value => String(value ?? "").trim().toUpperCase();
const level = value => ({ MI: "SD", MTS: "SMP", MA: "SMA", "SD/MI": "SD", "SMP/MTS": "SMP", "SMA/MA": "SMA" })[upper(value)] || upper(value);
const rights = ["ORISINAL", "BERLISENSI", "IZIN_TERTULIS", "DOMAIN_PUBLIK"];

export function parseTqbsWorkbook(workbook, fileName = "bank-soal.xlsx") {
  if (!workbook?.Sheets || !Array.isArray(workbook.SheetNames)) throw new Error("Workbook tidak valid.");
  if (isV81Workbook(workbook)) throw new Error("Workbook proprietary v8.1 bukan TQBS standar. Gunakan jalur v8.1 existing.");
  const parsed = Object.fromEntries(TQBS_SHEETS.map(name => [name, parseSheet(workbook, name)]));
  const missing = TQBS_SHEETS.filter(name => !parsed[name].exists);
  if (missing.length) throw new Error(`Sheet wajib tidak ditemukan: ${missing.join(", ")}. Gunakan empat sheet standar TQBS; arsip/original bukan format ini.`);
  const issues = [];
  const add = (sheet, row, field, message) => issues.push({ severity: "ERROR", sheet, row, field, message });
  const metadataColumns = {};
  for (const [target, aliases] of Object.entries(TQBS_METADATA_MAPPING)) {
    const present = aliases.filter(alias => parsed.SOAL.headers.includes(alias));
    if (present.length !== 1) add("SOAL", 1, target, `Gunakan tepat satu kolom ${aliases.join(" atau ")} (mapping ${target}).`);
    metadataColumns[target] = present[0];
  }
  for (const [name, headers] of Object.entries(HEADERS)) {
    for (const header of headers) if (!parsed[name].headers.includes(header)) add(name, 1, header, `Kolom wajib ${header} tidak ditemukan.`);
    for (const { rowNumber, data } of parsed[name].rows) {
      if (name === "MATA_PELAJARAN" || name === "SOAL") {
        data.jenjang = level(data.jenjang);
        const bounds = { SD: [1, 6], SMP: [7, 9], SMA: [10, 12], SMK: [10, 13] }[data.jenjang];
        if (!/^\d+$/.test(data.kelas) || !bounds || Number(data.kelas) < bounds[0] || Number(data.kelas) > bounds[1]) add(name, rowNumber, "kelas", "Kelas harus integer sesuai jenjang.");
      }
      for (const field of ["jenis_soal", "struktur_soal", "kategori_mapel", "hak_penggunaan", "jenis_stimulus", "kode_respon"]) if (data[field] !== undefined) data[field] = upper(data[field]);
      if (["SOAL", "STIMULUS"].includes(name) && !rights.includes(data.hak_penggunaan)) add(name, rowNumber, "hak_penggunaan", `Hak penggunaan wajib ${rights.join(", ")}.`);
      if (name === "MATA_PELAJARAN" && !["WAJIB", "PILIHAN"].includes(data.kategori_mapel)) add(name, rowNumber, "kategori_mapel", "Kategori harus WAJIB atau PILIHAN.");
      for (const field of ["urutan", "nomor_pernyataan", "urutan_dalam_grup"]) if (data[field] && (!/^\d+$/.test(data[field]) || Number(data[field]) < 1 || Number(data[field]) > 32767)) add(name, rowNumber, field, "Urutan harus integer 1–32767.");
      if (name === "SOAL") {
        // Explicit source-column mapping; retain original columns as well.
        for (const [target, source] of Object.entries(metadataColumns)) data[target] = source ? data[source] : "";
        if (!/^[1-9]\d*$/.test(data.estimate_minutes) || Number(data.estimate_minutes) > 180) add(name, rowNumber, "estimate_minutes", "Estimasi wajib integer 1–180 menit, tanpa default tersembunyi.");
      }
    }
  }
  const types = new Set(parsed.SOAL.rows.map(row => row.data.jenis_soal));
  const responseHeaders = new Set();
  if (types.has("PG_TUNGGAL") || types.has("PGK_MA")) for (const header of ["kode_respon", "is_correct"]) responseHeaders.add(header);
  if (types.has("PGK_KATEGORI")) for (const header of ["nomor_pernyataan", "kategori_respon", "kunci_kategori"]) responseHeaders.add(header);
  for (const header of responseHeaders) if (!parsed.RESPON_KUNCI.headers.includes(header)) add("RESPON_KUNCI", 1, header, `Kolom wajib tipe soal ${header} tidak ditemukan.`);
  if (!parsed.SOAL.rows.length || parsed.SOAL.rows.length > 5000) add("SOAL", 1, "id_soal", "Jumlah soal wajib 1–5000.");
  issues.push(...validateWorkbook(parsed));
  // Additional category identity checks not enforced by the legacy validator.
  for (const row of parsed.RESPON_KUNCI.rows) {
    if (row.data.kategori_respon) {
      const categories = row.data.kategori_respon.split(/[\/|;,]/).map(upper).filter(Boolean);
      if (categories.length < 2 || new Set(categories).size !== categories.length) add("RESPON_KUNCI", row.rowNumber, "kategori_respon", "Minimal dua kategori berbeda diperlukan.");
    }
  }
  const errors = issues.filter(issue => issue.severity === "ERROR").length;
  return { format: "TQBS_STANDARD", fileName, parsed, metadataColumns, issues,
    questionCount: parsed.SOAL.rows.length,
    totalRows: TQBS_SHEETS.reduce((sum, name) => sum + parsed[name].rows.length, 0),
    counts: { ERROR: errors, WARNING: issues.filter(issue => issue.severity === "WARNING").length, VALID: errors ? 0 : parsed.SOAL.rows.length } };
}

export function buildTqbsPayload(result) {
  if (result.format !== "TQBS_STANDARD" || result.counts.ERROR || !result.questionCount) throw new Error("Workbook belum lolos validasi TQBS.");
  // Detached payload: consumers must never mutate the preview to prepare a save.
  return structuredClone({ format: "TQBS_STANDARD", fileName: result.fileName, templateVersion: "TQBS v2.1",
    sheets: Object.fromEntries(TQBS_SHEETS.map(name => [name, result.parsed[name].rows])), issues: result.issues, counts: result.counts });
}

export function tqbsWorkbookMatrices(workbook) {
  return Object.fromEntries(TQBS_SHEETS.map(name => [name, XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1, defval: "", raw: false })]));
}

// Strict JSON transport, not a client-supplied normalized payload/count/preview.
export function workbookFromTqbsMatrices(sheets) {
  if (!sheets || typeof sheets !== "object" || Array.isArray(sheets) || Object.keys(sheets).length !== 4 || TQBS_SHEETS.some(name => !Object.hasOwn(sheets, name))) throw new Error("Empat sheet TQBS diperlukan, tanpa sheet tambahan dalam payload.");
  const book = XLSX.utils.book_new();
  let cells = 0;
  for (const name of TQBS_SHEETS) {
    const matrix = sheets[name];
    if (!Array.isArray(matrix) || !matrix.length || matrix.length > SPREADSHEET_LIMITS.rows) throw new Error(`Batas baris/header ${name} tidak valid.`);
    for (const row of matrix) {
      if (!Array.isArray(row) || row.length > SPREADSHEET_LIMITS.columns || row.some(cell => typeof cell !== "string" || cell.length > 50000)) throw new Error(`Sel ${name} harus string, maksimal 100 kolom dan 50000 karakter per sel.`);
      cells += row.length;
    }
    if (cells > SPREADSHEET_LIMITS.cells) throw new Error("Workbook melampaui 250000 sel.");
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(matrix), name);
  }
  return book;
}
