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
const level = v => text(v).toLowerCase();
const grade = v => Number(text(v).replace(/^kelas\s*/i, ""));

export function normalizeWyogapMapping(input = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).some(k => !["education_level_id", "subject_code", "grade"].includes(k))) throw new Error("Mapping akademik tidak valid.");
  const mapping = Object.fromEntries(Object.entries(input).filter(([, v]) => v !== "" && v != null));
  if (mapping.education_level_id != null) mapping.education_level_id = level(mapping.education_level_id);
  if (mapping.grade != null) mapping.grade = Number(mapping.grade);
  if (mapping.subject_code != null && !WYOGAP_SUBJECTS.some(s => s.code === mapping.subject_code)) throw new Error("Kode mapel mapping tidak dikenal.");
  if (mapping.education_level_id != null && !["sd", "smp", "sma"].includes(mapping.education_level_id)) throw new Error("Jenjang mapping tidak dikenal.");
  if (mapping.grade != null && ![6, 9, 12].includes(mapping.grade)) throw new Error("Kelas mapping harus 6, 9, atau 12.");
  return mapping;
}

export function prepareWyogapDraft(result, input = {}) {
  const mapping = normalizeWyogapMapping(input), issues = [...result.issues];
  const fail = (e, message) => issues.push({ severity: "ERROR", sheet: e.sheet, row: e.row, message });
  const questions = result.entities.filter(e => e.kind === "question").map(e => {
    const d = e.data;
    const sourceLevel = level(d.education_level_id || d.jenjang);
    const sourceGrade = text(d.grade || d.kelas) ? grade(d.grade || d.kelas) : null;
    const sourceSubject = text(d.subject_code);
    const academic = { education_level_id: sourceLevel || mapping.education_level_id, grade: sourceGrade || mapping.grade, subject_code: sourceSubject || mapping.subject_code };
    const subject = WYOGAP_SUBJECTS.find(s => s.code === academic.subject_code);
    if (!subject || subject.level !== academic.education_level_id || subject.grade !== academic.grade || (text(d.subject_name) && text(d.subject_name) !== subject.name)) fail(e, "Lengkapi mapping jenjang/mapel/kelas yang cocok dengan sumber dan katalog.");
    for (const [k, v] of Object.entries(mapping)) if (academic[k] !== v) fail(e, `Mapping ${k} bertentangan dengan sumber; tidak boleh menimpa.`);
    const versions = result.entities.filter(v => v.kind === "version" && v.parentKey === e.key).map(v => {
      const data = v.data;
      const estimate = text(data.estimate_minutes) ? Number(data.estimate_minutes) : 2;
      if (!Number.isFinite(estimate) || estimate <= 0 || estimate > 120) fail(v, "Estimasi harus positif dan maksimal 120 menit.");
      const options = result.entities.filter(c => c.kind === "option" && c.parentKey === v.key).map((c, i) => ({ option_code: text(c.data.option_code), option_text: text(c.data.option_text), option_order: i + 1, is_correct: bool(c.data.is_correct), explanation: text(c.data.explanation) || null }));
      const categories = result.entities.filter(c => c.kind === "category" && c.parentKey === v.key).map(c => ({ item_number: Number(c.data.item_number), item_text: text(c.data.item_text), category_label: text(c.data.category_label) || (Array.isArray(c.data.categories) ? JSON.stringify(c.data.categories) : ""), correct_category: text(c.data.correct_category), explanation: text(c.data.explanation) || null }));
      const type = text(d.question_type);
      if (type === "PGK_KATEGORI" ? (options.length || categories.length < 1 || categories.some(c => !c.category_label || !c.correct_category || !c.item_text || !Number.isSafeInteger(c.item_number) || c.item_number < 1 || !(c.category_label.startsWith("[") ? JSON.parse(c.category_label) : c.category_label.split("/")).includes(c.correct_category))) : (categories.length || options.length < 2 || !options.some(o => o.is_correct) || (type === "PG_TUNGGAL" && options.filter(o => o.is_correct).length !== 1))) fail(v, "Pilihan/kategori tidak cocok dengan jenis soal atau kuncinya tidak lengkap.");
      if (options.some(o => !o.option_text || !/^[A-Z]$/.test(o.option_code))) fail(v, "Kode/teks opsi tidak valid.");
      const questionText = text(data.question_text || data.pertanyaan);
      if (!questionText) fail(v, "Teks versi soal wajib diisi.");
      return { version_number: Number(data.version_number), question_text: questionText, explanation: text(data.explanation || data.pembahasan), clue: text(data.clue) || null, estimate_minutes: estimate, stimulus: text(data.stimulus), options, categories };
    });
    if (!versions.length) fail(e, "Soal wajib mempunyai versi.");
    const cognitive = text(d.cognitive_level || d.level_kognitif);
    // Only exact live enum values are mapped. Bloom codes remain in the archive.
    return { question_code: text(d.question_code), ...academic, subject_name: subject?.name, school_type: text(d.school_type) || null, theme: text(d.theme) || null, topic: text(d.topic) || null, difficulty: text(d.difficulty) || null, cognitive_level: ["PEMAHAMAN", "APLIKASI", "PENALARAN"].includes(cognitive) ? cognitive : null, question_type: text(d.question_type), source_reference: text(d.source_reference) || null, versions };
  });
  for (const q of questions) {
    if (!q.question_code || q.question_code.length > 200 || !["PG_TUNGGAL", "PGK_MA", "PGK_KATEGORI"].includes(q.question_type) || (q.difficulty && !["MUDAH", "SEDANG", "SULIT"].includes(q.difficulty))) issues.push({ severity: "ERROR", sheet: "WORKBOOK", row: 1, message: "Kode, jenis, atau kesulitan soal tidak valid." });
  }
  return { contract: WYOGAP_DRAFT_CONTRACT, mapping, questions, issues, counts: result.counts };
}
