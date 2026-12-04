// Academic choices are explicit; never derived from the filename.
export const WYOGAP_DRAFT_CONTRACT = "WYOGAP_BANK_DRAFT_V1";
export const WYOGAP_SUBJECTS = Object.freeze([
  { code: "MAT-SD", name: "Matematika", level: "sd", grade: 6 },
  { code: "BI-SD", name: "Bahasa Indonesia", level: "sd", grade: 6 },
  { code: "MAT-SMP", name: "Matematika", level: "smp", grade: 9 },
  { code: "BI-SMP", name: "Bahasa Indonesia", level: "smp", grade: 9 },
  { code: "MAT-SMA", name: "Matematika", level: "sma", grade: 12 },
  { code: "BI-SMA", name: "Bahasa Indonesia", level: "sma", grade: 12 },
  { code: "INGGRIS", name: "Bahasa Inggris", level: "sma", grade: 12 },
]);
const text = v => String(v ?? "").trim();
const bool = v => [true, 1, "1", "true", "TRUE"].includes(v);
const level = v => ({ "sd/mi": "sd", mi: "sd", "smp/mts": "smp", mts: "smp", "sma/ma": "sma", ma: "sma" }[text(v).toLowerCase()] || text(v).toLowerCase());
const validCategory = c => {
  let labels;
  try { labels = c.category_label.startsWith("[") ? JSON.parse(c.category_label) : c.category_label.split("/"); } catch { return false; }
  return Array.isArray(labels) && labels.length > 0 && labels.every(label => typeof label === "string" && label.trim()) && labels.includes(c.correct_category);
};
const grade = v => {
  const value = text(v).replace(/^kelas\s*/i, "").toUpperCase();
  return ({ VI: 6, IX: 9, XII: 12 })[value] ?? Number(value);
};

export function normalizeWyogapMapping(input = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).some(k => !["education_level_id", "subject_code", "grade"].includes(k))) throw new Error("Mapping akademik tidak valid.");
  const mapping = Object.fromEntries(Object.entries(input).filter(([, v]) => v !== "" && v != null));
  if (mapping.education_level_id != null) mapping.education_level_id = level(mapping.education_level_id);
  if (mapping.grade != null) mapping.grade = grade(mapping.grade);
  if (mapping.subject_code != null && !WYOGAP_SUBJECTS.some(s => s.code === mapping.subject_code)) throw new Error("Kode mapel mapping tidak dikenal.");
  if (mapping.education_level_id != null && !["sd", "smp", "sma"].includes(mapping.education_level_id)) throw new Error("Jenjang mapping tidak dikenal.");
  if (mapping.grade != null && ![6, 9, 12].includes(mapping.grade)) throw new Error("Kelas mapping harus 6, 9, atau 12.");
  return mapping;
}

export function prepareWyogapDraft(result, input = {}) {
  const mapping = normalizeWyogapMapping(input), issues = [...result.issues], notices = [];
  const fail = (e, message, details = {}) => issues.push({ severity: "ERROR", code: "CONTENT_INVALID", field: e.kind, expected: message, source: e.data, sheet: e.sheet, row: e.row, message, ...details });
  const questions = result.entities.filter(e => e.kind === "question").map(e => {
    const d = e.data;
    const raw = { education_level_id: text(d.education_level_id) ? d.education_level_id : d.jenjang, grade: text(d.grade) ? d.grade : d.kelas, subject_code: d.subject_code };
    const source = { education_level_id: level(raw.education_level_id), grade: text(raw.grade) ? grade(raw.grade) : null, subject_code: text(raw.subject_code) };
    const academic = {};
    for (const field of Object.keys(source)) {
      const present = !!text(raw[field]);
      academic[field] = present ? source[field] : mapping[field];
      if (present && mapping[field] != null && source[field] !== mapping[field]) fail(e, `Pilihan ${field} bertentangan dengan sumber; nilai sumber tidak ditimpa.`, { code: "ACADEMIC_CONFLICT", field, source: raw[field], chosen: mapping[field], expected: source[field], solution: "Kosongkan pilihan global untuk memakai sumber per soal, atau perbaiki sumber setelah verifikasi." });
      // Both source aliases must agree; never hide a contradictory secondary column.
      const alias = field === "education_level_id" ? "jenjang" : field === "grade" ? "kelas" : null;
      if (alias && text(d[field]) && text(d[alias]) && source[field] !== (field === "grade" ? grade(d[alias]) : level(d[alias]))) fail(e, `Kolom ${field} dan ${alias} pada sumber bertentangan.`, { code: "ACADEMIC_SOURCE_CONFLICT", field, source: { [field]: d[field], [alias]: d[alias] }, expected: "Nilai kedua kolom harus setara.", solution: "Verifikasi dan selaraskan kedua kolom sumber lalu unggah ulang." });
    }
    const missing = Object.keys(academic).filter(field => academic[field] == null || academic[field] === "");
    const subject = WYOGAP_SUBJECTS.find(s => s.code === academic.subject_code);
    if (missing.length) fail(e, "Metadata akademik wajib perlu dilengkapi; bukan kerusakan soal.", { code: "ACADEMIC_MISSING", field: missing.join(", "), source: Object.fromEntries(missing.map(field => [field, raw[field] ?? null])), expected: "Jenjang, mapel, dan kelas sesuai katalog", solution: "Pilih mata pelajaran sekali untuk melengkapi jenjang dan kelas. Untuk file campuran, lengkapi metadata per soal di sumber." });
    const invalid = (text(raw.education_level_id) && !["sd", "smp", "sma"].includes(source.education_level_id)) || (text(raw.grade) && ![6, 9, 12].includes(source.grade)) || (text(raw.subject_code) && !WYOGAP_SUBJECTS.some(s => s.code === source.subject_code));
    if (invalid || (!missing.length && (!subject || subject.level !== academic.education_level_id || subject.grade !== academic.grade)) || (subject && text(d.subject_name) && text(d.subject_name) !== subject.name)) fail(e, "Metadata akademik tidak cocok dengan katalog.", { code: "ACADEMIC_INVALID", field: "education_level_id, subject_code, grade, subject_name", source: { ...raw, subject_name: d.subject_name ?? null }, chosen: academic, expected: subject ? { education_level_id: subject.level, grade: subject.grade, subject_name: subject.name } : WYOGAP_SUBJECTS.map(s => s.code), solution: "Cocokkan nilai sumber dan pilihan dengan katalog; sumber yang terisi tidak boleh ditimpa." });
    const versions = result.entities.filter(v => v.kind === "version" && v.parentKey === e.key).map(v => {
      const data = v.data;
      const estimate = text(data.estimate_minutes) ? Number(data.estimate_minutes) : 2;
      if (!text(data.estimate_minutes)) notices.push({ code: "ESTIMATE_DEFAULT", sheet: v.sheet, row: v.row, message: "Estimasi kosong: menggunakan default sistem 2 menit per versi." });
      if (!Number.isFinite(estimate) || estimate <= 0 || estimate > 120) fail(v, "Estimasi harus positif dan maksimal 120 menit.", { code: "ESTIMATE_INVALID", field: "estimate_minutes", source: data.estimate_minutes, expected: "Angka > 0 dan <= 120 menit" });
      const options = result.entities.filter(c => c.kind === "option" && c.parentKey === v.key).map((c, i) => ({ option_code: text(c.data.option_code), option_text: text(c.data.option_text), option_order: i + 1, is_correct: bool(c.data.is_correct), explanation: text(c.data.explanation) || null }));
      const categories = result.entities.filter(c => c.kind === "category" && c.parentKey === v.key).map(c => ({ item_number: Number(c.data.item_number), item_text: text(c.data.item_text), category_label: text(c.data.category_label) || (Array.isArray(c.data.categories) ? JSON.stringify(c.data.categories) : ""), correct_category: text(c.data.correct_category), explanation: text(c.data.explanation) || null }));
      const type = text(d.question_type);
      if (type === "PGK_KATEGORI" ? (options.length || categories.length < 1 || categories.some(c => !c.category_label || !c.correct_category || !c.item_text || !Number.isSafeInteger(c.item_number) || c.item_number < 1 || !validCategory(c))) : (categories.length || options.length < 2 || !options.some(o => o.is_correct) || (type === "PG_TUNGGAL" && options.filter(o => o.is_correct).length !== 1))) fail(v, "Pilihan/kategori tidak cocok dengan jenis soal atau kuncinya tidak lengkap.", { code: "ANSWERS_INVALID", field: "options, categories, answer_key", source: { options, categories }, expected: "PG_TUNGGAL: >=2 opsi, tepat 1 benar; PGK_MA: >=2 opsi, >=1 benar; kategori: label dan kunci cocok", solution: "Perbaiki opsi/kategori dan kunci pada sumber; mapping metadata tidak dapat memperbaiki jawaban rusak." });
      if (options.some(o => !o.option_text || !/^[A-Z]$/.test(o.option_code))) fail(v, "Kode/teks opsi tidak valid.", { code: "OPTIONS_INVALID", field: "option_code, option_text", source: options, expected: "Kode A–Z dan teks opsi tidak kosong" });
      const questionText = text(data.question_text || data.pertanyaan);
      if (!questionText) fail(v, "Teks versi soal wajib diisi.", { code: "QUESTION_TEXT_MISSING", field: "question_text", source: data.question_text ?? data.pertanyaan ?? null, expected: "Teks pertanyaan tidak kosong" });
      return { version_number: Number(data.version_number), question_text: questionText, explanation: text(data.explanation || data.pembahasan), clue: text(data.clue) || null, estimate_minutes: estimate, stimulus: text(data.stimulus), options, categories };
    });
    if (!versions.length) fail(e, "Soal wajib mempunyai versi.", { code: "VERSION_MISSING", field: "versions", source: [], expected: "Minimal satu versi soal" });
    for (const [field, valid, expected] of [
      ["question_code", text(d.question_code) && text(d.question_code).length <= 200, "Kode soal tidak kosong, maksimal 200 karakter"],
      ["question_type", ["PG_TUNGGAL", "PGK_MA", "PGK_KATEGORI"].includes(text(d.question_type)), "PG_TUNGGAL, PGK_MA, atau PGK_KATEGORI"],
      ["difficulty", !text(d.difficulty) || ["MUDAH", "SEDANG", "SULIT"].includes(text(d.difficulty)), "Kosong, MUDAH, SEDANG, atau SULIT"],
    ]) if (!valid) fail(e, `Nilai ${field} tidak valid.`, { code: "QUESTION_METADATA_INVALID", field, source: d[field] ?? null, expected });
    const cognitive = text(d.cognitive_level || d.level_kognitif);
    // Only exact live enum values are mapped. Bloom codes remain in the archive.
    return { question_code: text(d.question_code), ...academic, subject_name: subject?.name, school_type: text(d.school_type) || null, theme: text(d.theme) || null, topic: text(d.topic) || null, difficulty: text(d.difficulty) || null, cognitive_level: ["PEMAHAMAN", "APLIKASI", "PENALARAN"].includes(cognitive) ? cognitive : null, question_type: text(d.question_type), source_reference: text(d.source_reference) || null, versions };
  });
  return { contract: WYOGAP_DRAFT_CONTRACT, mapping, questions, issues, notices, counts: result.counts };
}
