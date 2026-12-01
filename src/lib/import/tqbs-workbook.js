import { parseSheet } from "./spreadsheet.js";
import { validateWorkbook } from "./tqbs.js";

export const TQBS_SHEETS = ["PETUNJUK", "MATA_PELAJARAN", "STIMULUS", "SOAL", "RESPON_KUNCI"];
const HEADERS = {
  MATA_PELAJARAN: ["mapel_id", "jenjang", "kelas", "satuan_pendidikan", "mata_pelajaran", "kategori_mapel"],
  STIMULUS: ["stimulus_id", "jenis_stimulus", "konten_teks", "file_url", "hak_penggunaan"],
  SOAL: ["id_soal", "mapel_id", "jenjang", "kelas", "mata_pelajaran", "struktur_soal", "jenis_soal", "pertanyaan", "hak_penggunaan"],
  RESPON_KUNCI: ["id_soal", "teks_respon"],
};
const RIGHTS = ["ORISINAL", "BERLISENSI", "IZIN_TERTULIS", "DOMAIN_PUBLIK"];
const upper = value => String(value ?? "").trim().toUpperCase();
const level = value => ({ MI: "SD", MTS: "SMP", MA: "SMA", "SD/MI": "SD", "SMP/MTS": "SMP", "SMA/MA": "SMA" })[upper(value)] || upper(value);

export function parseTqbsWorkbook(workbook, fileName = "bank-soal.xlsx") {
  const parsed = Object.fromEntries(TQBS_SHEETS.map(name => [name, parseSheet(workbook, name)]));
  const missing = TQBS_SHEETS.filter(name => !parsed[name].exists);
  if (missing.length) throw new Error(`Sheet wajib tidak ditemukan: ${missing.join(", ")}. Gunakan workbook Excel standar TQBS.`);
  const issues = [];
  const add = (sheet, row, field, message) => issues.push({ severity: "ERROR", sheet, row, field, message });
  for (const [name, headers] of Object.entries(HEADERS)) {
    for (const header of headers) {
      if (!parsed[name].headers.includes(header)) add(name, 1, header, `Kolom wajib ${header} tidak ditemukan.`);
    }
    for (const { rowNumber, data } of parsed[name].rows) {
      if (name === "MATA_PELAJARAN" || name === "SOAL") {
        data.jenjang = level(data.jenjang);
        const grade = Number(data.kelas);
        const bounds = { SD: [1, 6], SMP: [7, 9], SMA: [10, 12], SMK: [10, 13] }[data.jenjang];
        if (!Number.isInteger(grade) || !bounds || grade < bounds[0] || grade > bounds[1]) add(name, rowNumber, "kelas", "Kelas harus berupa angka dan sesuai jenjang.");
      }
      for (const field of ["jenis_soal", "struktur_soal", "kategori_mapel", "hak_penggunaan", "jenis_stimulus", "kode_respon"]) {
        if (data[field] !== undefined) data[field] = upper(data[field]);
      }
      if ((name === "SOAL" || name === "STIMULUS") && !RIGHTS.includes(data.hak_penggunaan)) add(name, rowNumber, "hak_penggunaan", "Hak penggunaan wajib ORISINAL, BERLISENSI, IZIN_TERTULIS, atau DOMAIN_PUBLIK.");
      if (name === "MATA_PELAJARAN" && !["WAJIB", "PILIHAN"].includes(data.kategori_mapel)) add(name, rowNumber, "kategori_mapel", "Kategori mapel harus WAJIB atau PILIHAN.");
      for (const field of ["urutan", "nomor_pernyataan", "urutan_dalam_grup"]) {
        if (data[field] && (!/^\d+$/.test(data[field]) || Number(data[field]) < 1 || Number(data[field]) > 32767)) add(name, rowNumber, field, "Nomor urutan harus bilangan bulat positif maksimal 32767.");
      }
    }
  }
  if (!parsed.SOAL.rows.length) add("SOAL", 1, "id_soal", "Workbook belum berisi soal.");
  issues.push(...validateWorkbook(parsed));
  // Kesalahan relasi/mapel/stimulus juga memblokir batch, bukan hanya baris SOAL.
  const errors = issues.filter(issue => issue.severity === "ERROR").length;
  return {
    format: "TQBS_STANDARD", fileName, parsed, issues,
    questionCount: parsed.SOAL.rows.length,
    totalRows: Object.keys(HEADERS).reduce((sum, name) => sum + parsed[name].rows.length, 0),
    counts: { ERROR: errors, WARNING: issues.filter(issue => issue.severity === "WARNING").length, VALID: errors ? 0 : parsed.SOAL.rows.length },
  };
}

export function buildTqbsPayload(result) {
  if (result.counts.ERROR || !result.questionCount) throw new Error("Workbook belum lolos validasi TQBS.");
  return {
    fileName: result.fileName, templateVersion: "TQBS v2.1",
    sheets: Object.fromEntries(Object.keys(HEADERS).map(name => [name, result.parsed[name].rows])),
    issues: result.issues, counts: result.counts,
  };
}
