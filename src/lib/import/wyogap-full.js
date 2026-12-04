import * as XLSX from "xlsx";
import { parseOriginalWorkbook } from "./original-workbook.js";
import { validateHeaders } from "./spreadsheet.js";

export const WYOGAP_CONTRACT = "WYOGAP_STAGING_V1";
export const WYOGAP_LIMITS = Object.freeze({ bytes: 10 * 1024 * 1024, inflated: 48 * 1024 * 1024, entries: 500, sheets: 50, rows: 10000, columns: 100, cells: 250000 });
const text = v => String(v ?? "").trim();
const key = (...v) => JSON.stringify(v.map(text));
const nonempty = v => v !== null && v !== undefined && v !== "";

// Inspect ZIP central directory BEFORE SheetJS inflates XML. Reject ZIP64,
// encryption, split archives, path traversal and unsupported compression.
export function preflightWyogapZip(input) {
  const bytes = new Uint8Array(input);
  if (!bytes.length || bytes.length > WYOGAP_LIMITS.bytes) throw new Error("Workbook XLSX maksimal 10 MB dan tidak boleh kosong.");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50 && i + 22 + view.getUint16(i + 20, true) === bytes.length) { end = i; break; }
  }
  if (end < 0) throw new Error("Gunakan XLSX ZIP standar, bukan XLS/CSV atau ZIP rusak.");
  const count = view.getUint16(end + 10, true);
  const start = view.getUint32(end + 16, true);
  const length = view.getUint32(end + 12, true);
  if (view.getUint32(0, true) !== 0x04034b50 || view.getUint16(end + 4, true) || view.getUint16(end + 6, true) || view.getUint16(end + 8, true) !== count || count < 1 || count > WYOGAP_LIMITS.entries || start + length !== end) throw new Error("Struktur ZIP workbook tidak didukung.");
  let pos = start, inflated = 0;
  const names = new Set();
  for (let i = 0; i < count; i++) {
    if (pos + 46 > end || view.getUint32(pos, true) !== 0x02014b50) throw new Error("Direktori ZIP rusak.");
    const flags = view.getUint16(pos + 8, true), method = view.getUint16(pos + 10, true);
    const packed = view.getUint32(pos + 20, true), size = view.getUint32(pos + 24, true);
    const n = view.getUint16(pos + 28, true), extra = view.getUint16(pos + 30, true), comment = view.getUint16(pos + 32, true);
    const local = view.getUint32(pos + 42, true);
    if (pos + 46 + n + extra + comment > end || local + 30 > start) throw new Error("Entry ZIP melampaui batas.");
    const name = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(pos + 46, pos + 46 + n));
    if ((flags & 1) || ![0, 8].includes(method) || name.includes("..") || /[\\\x00]/.test(name) || name.startsWith("/") || names.has(name) || size === 0xffffffff || packed === 0xffffffff) throw new Error("Entry ZIP tidak aman atau duplikat.");
    if (view.getUint32(local, true) !== 0x04034b50 || view.getUint16(local + 8, true) !== method || view.getUint16(local + 6, true) !== flags) throw new Error("Header ZIP tidak konsisten.");
    const ln = view.getUint16(local + 26, true), le = view.getUint16(local + 28, true);
    const localName = new TextDecoder().decode(bytes.subarray(local + 30, local + 30 + ln));
    if (name !== localName || local + 30 + ln + le + packed > start) throw new Error("Ukuran entry ZIP tidak konsisten.");
    inflated += size;
    if (inflated > WYOGAP_LIMITS.inflated || size > 20 * 1024 * 1024 || (size > 1024 * 1024 && size / Math.max(1, packed) > 200)) throw new Error("Workbook melampaui batas dekompresi ZIP.");
    names.add(name); pos += 46 + n + extra + comment;
  }
  if (pos !== end || !names.has("xl/workbook.xml") || !names.has("[Content_Types].xml")) throw new Error("Paket bukan workbook XLSX yang didukung.");
  if ([...names].some(n => /vbaProject|embeddings\//i.test(n))) throw new Error("Workbook macro/embedded object tidak didukung; ekspor XLSX tanpa objek tersebut.");
  return { entries: count, inflatedBytes: inflated };
}

export function readWyogapWorkbook(bytes) {
  preflightWyogapZip(bytes);
  const workbook = XLSX.read(bytes, { type: "array", raw: true, cellDates: false, cellFormula: true, cellNF: true, cellStyles: true, cellHTML: false, bookVBA: false, sheetRows: WYOGAP_LIMITS.rows + 1 });
  if (!workbook.SheetNames.length || workbook.SheetNames.length > WYOGAP_LIMITS.sheets) throw new Error("Jumlah sheet di luar batas 1–50.");
  let cells = 0;
  for (const name of workbook.SheetNames) {
    const sheet = workbook.Sheets[name], ref = sheet["!fullref"] || sheet["!ref"];
    if (!ref) continue;
    const range = XLSX.utils.decode_range(ref);
    if (range.e.r >= WYOGAP_LIMITS.rows || range.e.c >= WYOGAP_LIMITS.columns) throw new Error(`Sheet ${name}: batas 10000 baris / 100 kolom.`);
    cells += (range.e.r + 1) * (range.e.c + 1);
    if (cells > WYOGAP_LIMITS.cells) throw new Error("Workbook melampaui 250000 sel.");
  }
  return workbook;
}

export function isWyogapWorkbook(w) {
  if (w.Sheets.QUESTIONS && w.Sheets.QUESTION_VERSIONS) return true;
  const s = w.Sheets.SOAL;
  return !!s && Object.entries(s).some(([k, c]) => !k.startsWith("!") && c?.v === "question_code");
}

// Every field remains under data.<original header>, including fields not yet
// supported by the live question engine. Target descriptions are never activation.
export const WYOGAP_FIELD_TARGETS = Object.freeze({
  question_code: "identity.question_code", education_level_id: "academic.education_level_id", grade: "academic.grade", school_type: "academic.school_type", subject_name: "academic.subject_name", subject_code: "academic.subject_code", kelas: "academic.source_class", jenjang: "academic.source_level",
  theme: "metadata.theme", topic: "metadata.topic", difficulty: "metadata.difficulty", question_type: "content.question_type", stimulus: "content.stimulus", pertanyaan: "content.question_text", question_text: "content.question_text", pembahasan: "content.explanation", explanation: "content.explanation", clue: "metadata.clue", estimate_minutes: "metadata.estimate_minutes",
  pilihan_jawaban: "responses.raw_options + staged option/category rows", pilihan_kategori: "responses.raw_categories + staged category rows", kunci_jawaban: "responses.raw_answer_key + staged answers",
  question_status: "source_only.question_status (never activate)", version_status: "source_only.version_status (never activate)", is_current: "source_only.is_current (never activate)", version_number: "identity.source_version", content_hash: "source_only.content_hash (not trusted for dedup)", source_type: "provenance.source_type", source_reference: "provenance.source_reference", usage_right: "source_only.usage_right (unverified)", referensi_url: "provenance.reference_urls (not fetched)", media_url: "content.media_url (not fetched)", strategy: "metadata.strategy", check: "metadata.check", cognitive_level: "metadata.cognitive_level", level_kognitif: "metadata.source_cognitive_level", bukti_hots: "metadata.hots_evidence", telaah_hots: "metadata.hots_review", ulasan_opsi: "metadata.option_review_raw", alasan_hots: "metadata.hots_reason", signature: "metadata.source_signature",
  option_code: "identity.option_code", option_text: "content.option_text", is_correct: "responses.is_correct", item_number: "identity.item_number", item_text: "content.item_text", correct_category: "responses.correct_category"
});

export function analyzeWyogapWorkbook(workbook, fileName = "workbook.xlsx") {
  const issues = [], entities = [];
  const issue = (sheet, row, message) => issues.push({ severity: "ERROR", sheet, row, message });
  const sheets = workbook.SheetNames.map((name, sheetIndex) => {
    const s = workbook.Sheets[name];
    const ref = s["!ref"];
    const range = ref ? XLSX.utils.decode_range(ref) : null;
    // Absolute range preserves leading blanks, offsets and source row numbers.
    const matrix = range ? XLSX.utils.sheet_to_json(s, { header: 1, raw: true, defval: null, blankrows: true, range: { s: { r: 0, c: 0 }, e: range.e } }) : [];
    const headers = matrix[0] || [];
    const cells = Object.entries(s).filter(([a]) => !a.startsWith("!")).map(([address, cell]) => ({ address, ...cell }));
    const relational = ["SOAL", "QUESTIONS", "QUESTION_VERSIONS", "QUESTION_OPTIONS", "QUESTION_CATEGORY_ITEMS"].includes(name);
    if (relational) {
      try { validateHeaders(headers.map(text)); } catch (e) { issue(name, 1, e.message); }
      if (headers.some(h => !text(h))) issue(name, 1, "Header kosong pada sheet relasional; data tetap diarsipkan.");
      if (cells.some(c => c.f)) issue(name, 1, "Formula pada sheet relasional harus diganti nilai terverifikasi; formula tetap diarsipkan dan tidak dieksekusi.");
    }
    const columns = headers.map((header, column) => {
      const values = matrix.slice(1).map(r => r[column]);
      return { column: column + 1, header, nonempty: values.filter(nonempty).length, types: [...new Set(values.filter(nonempty).map(v => typeof v))], formulas: cells.filter(c => c.f && XLSX.utils.decode_cell(c.address).c === column).length, target: relational ? (WYOGAP_FIELD_TARGETS[text(header)] || "extension.source_fields (preserved; no live mapping)") : "archive/report (not question DB)" };
    });
    return { name, sheetIndex, range: ref || null, headers, rows: matrix.slice(1).map((values, i) => ({ sourceRowNumber: i + 2, values })), cells, properties: Object.fromEntries(Object.entries(s).filter(([k]) => k.startsWith("!"))), columns, role: relational ? "relational staging + archive" : "archive/report", matrix };
  });
  const rows = name => {
    const s = sheets.find(s => s.name === name);
    return (s?.rows || []).filter(r => r.values.some(nonempty)).map(r => ({ row: r.sourceRowNumber, data: Object.fromEntries(s.headers.map((h, i) => [text(h), r.values[i] ?? null])) }));
  };
  const add = (kind, k, parentKind, parentKey, sheet, row, data) => entities.push({ kind, key: k, parentKind, parentKey, sheet, row, data, workflow: "DRAFT", isCurrent: false });
  if (workbook.Sheets.QUESTIONS) {
    try { parseOriginalWorkbook(workbook); } catch (e) { issue("QUESTIONS", 1, e.message); }
    for (const { data, row } of rows("QUESTIONS")) add("question", key(data.question_code), null, null, "QUESTIONS", row, data);
    for (const [sheet, kind, child] of [["QUESTION_VERSIONS", "version", null], ["QUESTION_OPTIONS", "option", "option_code"], ["QUESTION_CATEGORY_ITEMS", "category", "item_number"]]) {
      for (const { data, row } of rows(sheet)) {
        const version = Number(data.version_number);
        if (!Number.isSafeInteger(version) || version < 1) issue(sheet, row, "version_number harus integer positif.");
        const pk = kind === "version" ? key(data.question_code) : key(data.question_code, version);
        add(kind, child ? key(data.question_code, version, data[child]) : key(data.question_code, version), kind === "version" ? "question" : "version", pk, sheet, row, data);
        if (child && !text(data[child])) issue(sheet, row, `Identitas ${child} kosong.`);
        if (kind === "option" && data.is_correct != null && ![true, false, 0, 1, "true", "false", "TRUE", "FALSE", "0", "1"].includes(data.is_correct)) issue(sheet, row, "is_correct bukan boolean yang dikenali.");
      }
    }
  } else if (workbook.Sheets.SOAL) {
    const required = ["question_code", "question_type", "pertanyaan", "pilihan_jawaban", "kunci_jawaban"];
    for (const h of required) if (!sheets.find(s => s.name === "SOAL").headers.includes(h)) issue("SOAL", 1, `Kolom wajib ${h} tidak ditemukan.`);
    for (const { data, row } of rows("SOAL")) {
      const code = text(data.question_code), vk = key(code, 1);
      add("question", key(code), null, null, "SOAL", row, data);
      add("version", vk, "question", key(code), "SOAL", row, { ...data, version_number: 1 });
      if (!code || !text(data.pertanyaan)) issue("SOAL", row, "Kode/pertanyaan wajib diisi.");
      if (!["PG_TUNGGAL", "PGK_MA", "PGK_KATEGORI"].includes(data.question_type)) issue("SOAL", row, "Jenis soal belum didukung untuk pemetaan relasional.");
      const lines = text(data.pilihan_jawaban).split(/\r?\n/).filter(Boolean);
      const options = lines.map(line => /^([A-Z])[.)]\s*([\s\S]+)$/.exec(line));
      if (options.length < 2 || options.some(o => !o)) { issue("SOAL", row, "Format pilihan wajib satu baris per kode A. teks; nilai mentah tetap diarsipkan."); continue; }
      const codes = options.map(o => o[1]);
      if (data.question_type === "PGK_KATEGORI") {
        const labels = text(data.pilihan_kategori).split(/\r?\n/).filter(Boolean);
        const pairs = text(data.kunci_jawaban).split(/[;\r\n]+/).filter(Boolean).map(p => /^\s*([A-Z])\s*[:=]\s*(.+?)\s*$/.exec(p));
        if (pairs.some(p => !p) || pairs.length !== codes.length || new Set(pairs.filter(Boolean).map(p => p[1])).size !== codes.length || pairs.some(p => p && (!codes.includes(p[1]) || !labels.includes(p[2])))) issue("SOAL", row, "Kunci kategori tidak lengkap/cocok dengan kode dan label.");
        const answers = new Map(pairs.filter(Boolean).map(p => [p[1], p[2]]));
        options.forEach((o, i) => add("category", key(code, 1, o[1]), "version", vk, "SOAL", row, { item_number: i + 1, option_code: o[1], item_text: o[2], categories: labels, correct_category: answers.get(o[1]) ?? null }));
      } else {
        const answers = text(data.kunci_jawaban).split(/[,;\s]+/).filter(Boolean);
        if (!answers.length || answers.some(a => !codes.includes(a)) || new Set(answers).size !== answers.length || (data.question_type === "PG_TUNGGAL" && answers.length !== 1)) issue("SOAL", row, "Kunci jawaban tidak cocok dengan pilihan.");
        options.forEach(o => add("option", key(code, 1, o[1]), "version", vk, "SOAL", row, { option_code: o[1], option_text: o[2], is_correct: answers.includes(o[1]) }));
      }
      if (data.estimate_minutes != null && (!Number.isFinite(Number(data.estimate_minutes)) || Number(data.estimate_minutes) <= 0)) issue("SOAL", row, "estimate_minutes harus positif.");
    }
  } else issue("WORKBOOK", 1, "Format workbook asli tidak dikenali.");
  const seen = new Set();
  for (const e of entities) {
    const id = key(e.kind, e.key);
    if (seen.has(id)) issue(e.sheet, e.row, `Identitas ${e.kind} duplikat: ${e.key}`);
    seen.add(id);
  }
  for (const e of entities) if (e.parentKey && !seen.has(key(e.parentKind, e.parentKey))) issue(e.sheet, e.row, `Relasi ${e.kind} tanpa induk.`);
  const counts = Object.fromEntries(["question", "version", "option", "category"].map(k => [k, entities.filter(e => e.kind === k).length]));
  return { contract: WYOGAP_CONTRACT, fileName, counts, issues, sheets: sheets.map(({ matrix: _matrix, ...s }) => s), entities, workbookProperties: { Props: workbook.Props || {}, Custprops: workbook.Custprops || {}, Workbook: workbook.Workbook || {} }, warnings: ["Seluruh sheet/kolom disimpan; sheet laporan bukan soal operasional.", "Status sumber, hak penggunaan, hash sumber dan is_current tidak dipercaya untuk aktivasi. Semua hasil staging DRAFT nonaktif.", "Kolom extension tetap tersimpan tetapi belum dipetakan ke engine live. Tidak ada URL/formula yang dijalankan."] };
}

export function parseWyogapFull(bytes, fileName) {
  return analyzeWyogapWorkbook(readWyogapWorkbook(bytes), fileName);
}
