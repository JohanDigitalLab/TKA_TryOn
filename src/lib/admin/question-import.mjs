import * as XLSX from "xlsx";

const SKIP_SHEET_PREFIXES = [
  "PANDUAN",
  "PETUNJUK",
  "AUDIT_",
  "PETA_",
  "CHECKLIST_",
  "RUJUKAN_",
  "LOG_",
  "MASTER_",
  "DUPLIKASI_",
  "KEMIRIPAN_",
];

const clean = (value) => String(value ?? "").trim();
const upper = (value) => clean(value).toUpperCase();

export function isQuestionSheetName(name) {
  const normalized = upper(name);
  if (!normalized) return false;
  return !SKIP_SHEET_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

export function normalizeEducationLevel(jenjang) {
  const raw = upper(jenjang);
  if (raw.startsWith("SD") || raw.includes("MI")) return "sd";
  if (raw.startsWith("SMP") || raw.includes("MTS")) return "smp";
  if (raw.startsWith("SMA") || raw === "MA") return "sma";
  if (raw.startsWith("SMK")) return "smk";
  return clean(jenjang).toLowerCase();
}

export function normalizeDifficulty(value) {
  const raw = upper(value);
  if (raw === "SUSAH") return "SULIT";
  return raw;
}

export function normalizeQuestionType(value) {
  const raw = upper(value);
  if (raw === "PG_KOMPLEKS" || raw === "PGK MCMA") return "PGK_MA";
  if (raw === "PILIHAN GANDA (PG)") return "PG_TUNGGAL";
  if (raw === "PGK KATEGORI") return "PGK_KATEGORI";
  return raw;
}

// Nilai status yang sah untuk kolom questions.question_status (ejaan baku hasil
// migration-rename-needs-revision.sql).
export const IMPORTABLE_STATUSES = ["DRAFT", "PENDING_REVIEW", "REVISION_NEEDED", "APPROVED", "PUBLISHED"];

export function normalizeQuestionStatus(value) {
  const raw = upper(value);
  // PENDING_REVIEW tetap berarti "menunggu review".
  if (raw === "PENDING_REVIEW") return "PENDING_REVIEW";
  // Ejaan lama/alias yang dibakukan menjadi REVISION_NEEDED.
  if (raw === "NEED_REVIEW" || raw === "NEEDS_REVIEW" || raw === "NEEDS_REVISION") {
    return "REVISION_NEEDED";
  }
  return raw;
}

export function resolveActiveSubject(subjects, jenjang, subjectName) {
  const level = normalizeEducationLevel(jenjang);
  const targetName = clean(subjectName).toLowerCase();
  if (!level || !targetName || !Array.isArray(subjects)) return null;

  return (
    subjects.find(
      (s) =>
        s.is_active !== false &&
        clean(s.education_level_id).toLowerCase() === level &&
        clean(s.name).toLowerCase() === targetName
    ) || null
  );
}

export function parseChoiceOptions(optionsText, answerKeyText, questionType) {
  const lines = clean(optionsText).split(/\r?\n/);
  const options = [];

  for (const line of lines) {
    const match = line.match(/^\s*([A-Z])[.)]\s+(.+)$/);
    if (match) {
      options.push({
        option_code: match[1],
        option_text: match[2].trim(),
        option_order: options.length + 1,
        is_correct: false,
      });
    } else if (options.length > 0 && line.trim()) {
      options[options.length - 1].option_text += `\n${line.trim()}`;
    } else if (line.trim()) {
      throw new Error("Pilihan jawaban harus diawali label A., B., C., dst.");
    }
  }

  if (options.length < 2) {
    throw new Error("Minimal harus ada 2 pilihan jawaban.");
  }

  const codes = new Set(options.map((o) => o.option_code));
  if (codes.size !== options.length) {
    throw new Error("Kode pilihan jawaban (A/B/C/D) tidak boleh duplikat.");
  }

  const keyTokens = upper(answerKeyText)
    .split(/[,;\s/|]+/)
    .map((t) => t.replace(/[.)]+$/, ""))
    .filter(Boolean);

  if (keyTokens.length === 0) {
    throw new Error("Kunci jawaban wajib diisi.");
  }

  const unknownKeys = keyTokens.filter((k) => !codes.has(k));
  if (unknownKeys.length > 0) {
    throw new Error(`Kunci jawaban (${unknownKeys.join(", ")}) tidak cocok dengan pilihan.`);
  }

  const keySet = new Set(keyTokens);
  for (const opt of options) {
    opt.is_correct = keySet.has(opt.option_code);
  }

  if (questionType === "PG_TUNGGAL" && keySet.size !== 1) {
    throw new Error("PG_TUNGGAL harus memiliki tepat 1 kunci jawaban.");
  }
  if (questionType === "PGK_MA" && keySet.size < 1) {
    throw new Error("PGK_MA harus memiliki minimal 1 kunci jawaban.");
  }

  return options;
}

export function parseCategoryItems(itemsText, categoriesText, answerKeyText) {
  const categories = clean(categoriesText)
    .split(/[,/|]+/)
    .map((c) => c.trim())
    .filter(Boolean);

  if (categories.length < 2) {
    throw new Error("Kolom Pilihan Kategori wajib berisi minimal 2 kategori dipisah koma (mis. Benar, Salah).");
  }

  const categoryLabel = categories.join(" / ");
  const lines = clean(itemsText).split(/\r?\n/);
  const items = [];

  for (const line of lines) {
    const match = line.match(/^\s*(?:\d+|[A-Z])[.)]\s+(.+)$/);
    if (match) {
      items.push({
        item_number: items.length + 1,
        item_text: match[1].trim(),
        category_label: categoryLabel,
        correct_category: "",
      });
    } else if (items.length > 0 && line.trim()) {
      items[items.length - 1].item_text += `\n${line.trim()}`;
    } else if (line.trim()) {
      items.push({
        item_number: items.length + 1,
        item_text: line.trim(),
        category_label: categoryLabel,
        correct_category: "",
      });
    }
  }

  if (items.length < 1) {
    throw new Error("PGK_KATEGORI minimal harus memiliki 1 pernyataan.");
  }

  const rawAnswers = clean(answerKeyText)
    .split(clean(answerKeyText).includes(";") ? ";" : /\r?\n|,/)
    .map((part) => part.replace(/^\s*(?:\d+|[A-Z])[.)]\s*/, "").trim())
    .filter(Boolean);

  if (rawAnswers.length !== items.length) {
    throw new Error(
      `Jumlah kunci jawaban (${rawAnswers.length}) tidak sama dengan jumlah pernyataan (${items.length}).`
    );
  }

  const catMap = new Map(categories.map((c) => [c.toLowerCase(), c]));
  items.forEach((item, index) => {
    const matched = catMap.get(rawAnswers[index].toLowerCase());
    if (!matched) {
      throw new Error(
        `Kunci jawaban "${rawAnswers[index]}" pada pernyataan ${index + 1} tidak ada di Pilihan Kategori (${categories.join(", ")}).`
      );
    }
    item.correct_category = matched;
  });

  return { categories, categoryLabel, items };
}

export function parseBankImportWorkbook(workbook, activeSubjects = []) {
  if (!workbook || !Array.isArray(workbook.SheetNames)) {
    throw new Error("Workbook XLSX tidak valid.");
  }

  const rows = [];
  const sheets = [];
  const seenCodes = new Set();

  for (const sheetName of workbook.SheetNames) {
    if (!isQuestionSheetName(sheetName)) continue;
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;

    const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "", raw: false });
    const headerIndex = matrix.findIndex(
      (row) => row.some((cell) => clean(cell) === "ID Soal") && row.some((cell) => clean(cell) === "Pertanyaan")
    );
    if (headerIndex === -1) continue;

    const headers = matrix[headerIndex].map(clean);
    let sheetCount = 0;

    for (let i = headerIndex + 1; i < matrix.length; i++) {
      const values = matrix[i];
      if (!values || !values.some((v) => clean(v) !== "")) continue;

      sheetCount++;
      const raw = {};
      headers.forEach((h, idx) => {
        if (h) raw[h] = clean(values[idx]);
      });
      raw._sheet = sheetName;
      raw._row = i + 1;

      const rowErrors = [];
      const questionCode = clean(raw["ID Soal"]);
      const jenjang = clean(raw["Jenjang"]);
      const subjectName = clean(raw["Mata Pelajaran"]);
      const level = normalizeEducationLevel(jenjang);
      const difficulty = normalizeDifficulty(raw["Tingkat Kesulitan"]);
      const questionType = normalizeQuestionType(raw["Bentuk Soal"]);
      const questionStatus = normalizeQuestionStatus(raw["Status"] || "DRAFT");
      const questionText = clean(raw["Pertanyaan"]);
      const theme = clean(raw["Tema"] || raw["Tema / Cakupan"]);
      const topic = clean(raw["Topik"] || raw["Topik / Submateri"]);
      const clue = clean(raw["Petunjuk"]);
      const estimateRaw = clean(raw["Estimasi Pengerjaan (Menit)"]);
      const estimateMinutes = estimateRaw ? Number(estimateRaw) : 2;

      if (!questionCode) rowErrors.push("ID Soal wajib diisi.");
      else if (seenCodes.has(questionCode)) rowErrors.push(`ID Soal "${questionCode}" duplikat di workbook.`);
      if (questionCode) seenCodes.add(questionCode);

      if (!questionText) rowErrors.push("Pertanyaan wajib diisi.");
      if (!["MUDAH", "SEDANG", "SULIT"].includes(difficulty)) {
        rowErrors.push(`Tingkat Kesulitan "${raw["Tingkat Kesulitan"]}" harus MUDAH, SEDANG, atau SULIT.`);
      }
      if (!["PG_TUNGGAL", "PGK_MA", "PGK_KATEGORI"].includes(questionType)) {
        rowErrors.push(`Bentuk Soal "${raw["Bentuk Soal"]}" harus PG_TUNGGAL, PGK_MA, atau PGK_KATEGORI.`);
      }
      if (!IMPORTABLE_STATUSES.includes(questionStatus)) {
        rowErrors.push(`Status "${raw["Status"]}" harus ${IMPORTABLE_STATUSES.join(", ")}.`);
      }
      if (!Number.isFinite(estimateMinutes) || estimateMinutes <= 0) {
        rowErrors.push("Estimasi Pengerjaan (Menit) harus berupa angka > 0.");
      }

      const subject = resolveActiveSubject(activeSubjects, jenjang, subjectName);
      if (activeSubjects.length > 0 && !subject) {
        rowErrors.push(`Mata pelajaran aktif tidak ditemukan untuk Jenjang "${jenjang}" dan Mapel "${subjectName}".`);
      }

      let options = [];
      let categoryItems = [];
      if (["PG_TUNGGAL", "PGK_MA"].includes(questionType)) {
        try {
          options = parseChoiceOptions(raw["Pilihan Jawaban"], raw["Kunci Jawaban"], questionType);
        } catch (err) {
          rowErrors.push(err.message);
        }
      } else if (questionType === "PGK_KATEGORI") {
        try {
          const parsed = parseCategoryItems(
            raw["Pilihan Jawaban"],
            raw["Pilihan Kategori"],
            raw["Kunci Jawaban"]
          );
          categoryItems = parsed.items;
        } catch (err) {
          rowErrors.push(err.message);
        }
      }

      rows.push({
        sheet: sheetName,
        rowNumber: i + 1,
        question_code: questionCode,
        education_level_id: subject?.education_level_id || level,
        grade: subject?.grade || (level === "sd" ? 6 : level === "smp" ? 9 : 12),
        school_type: subject?.school_type || (level === "sd" ? "SD/MI" : level === "smp" ? "SMP/MTs" : "SMA/MA"),
        subject_code: subject?.subject_code || "",
        subject_name: subject?.name || subjectName,
        theme,
        topic,
        material: clean(raw["Materi"] || theme),
        sub_material: clean(raw["Submateri"] || topic),
        competency: clean(raw["Kompetensi Membaca TKA"]),
        indicator: clean(raw["Indikator / Subkompetensi"]),
        element: clean(raw["Fokus Proses Membaca"]),
        difficulty,
        question_type: questionType,
        question_status: questionStatus,
        stimulus_code: clean(raw["ID Stimulus"]),
        stimulus_type: clean(raw["Jenis Stimulus"]),
        stimulus_text: clean(raw["Stimulus"]),
        question_text: questionText,
        explanation: clean(raw["Pembahasan"]),
        clue,
        estimate_minutes: Number.isFinite(estimateMinutes) && estimateMinutes > 0 ? estimateMinutes : 2,
        options,
        category_items: categoryItems,
        raw,
        valid: rowErrors.length === 0,
        error: rowErrors.join(" "),
      });
    }

    sheets.push({ name: sheetName, count: sheetCount });
  }

  const validCount = rows.filter((r) => r.valid).length;
  return {
    sheets,
    rows,
    summary: {
      total: rows.length,
      valid: validCount,
      invalid: rows.length - validCount,
    },
  };
}

export const EXPORT_HEADERS = Object.freeze([
  "ID Soal",
  "Jenjang",
  "Mata Pelajaran",
  "Tema",
  "Topik",
  "Tingkat Kesulitan",
  "Bentuk Soal",
  "Stimulus",
  "Pertanyaan",
  "Pilihan Jawaban",
  "Pilihan Kategori",
  "Kunci Jawaban",
  "Pembahasan",
  "Petunjuk",
  "Estimasi Pengerjaan (Menit)",
  "Status",
  "Catatan",
  "ID Stimulus",
  "Jenis Stimulus",
  "Kompetensi Membaca TKA",
  "Materi",
  "Submateri",
  "Indikator / Subkompetensi",
  "Fokus Proses Membaca",
]);

export function formatExportEducationLevel(levelId) {
  const raw = upper(levelId);
  if (raw === "SD") return "SD";
  if (raw === "SMP") return "SMP";
  if (raw === "SMA") return "SMA";
  if (raw === "SMK") return "SMK";
  return raw || "";
}

// Ekspor memakai status database apa adanya agar round-trip ekspor -> impor tidak
// mengubah makna status. Status tak dikenal (mis. SUPERSEDED/ARCHIVED) diturunkan
// menjadi DRAFT agar tidak menulis nilai yang ditolak validator impor.
export function formatExportStatus(status) {
  const raw = normalizeQuestionStatus(status);
  return IMPORTABLE_STATUSES.includes(raw) ? raw : "DRAFT";
}

export function mapQuestionToExportRow(question) {
  const versions = Array.isArray(question?.question_versions)
    ? [...question.question_versions].sort((a, b) => (b.version_number || 0) - (a.version_number || 0))
    : [];
  const version = versions[0] || {};
  const stimulus = version.question_stimuli || null;
  const type = normalizeQuestionType(question?.question_type || "PG_TUNGGAL");
  const difficulty = normalizeDifficulty(question?.difficulty || "");

  let choicesText = "";
  let categoriesText = "";
  let answerKeyText = "";

  if (type === "PGK_KATEGORI") {
    const items = Array.isArray(version.question_category_items)
      ? [...version.question_category_items].sort((a, b) => (a.item_number || 0) - (b.item_number || 0))
      : [];
    choicesText = items
      .map((item, idx) => `${item.item_number || idx + 1}. ${clean(item.item_text)}`)
      .join("\n");
    const label = clean(items[0]?.category_label || "Benar / Salah");
    categoriesText = label
      .split(/\s*\/\s*/)
      .map((s) => s.trim())
      .filter(Boolean)
      .join(", ");
    answerKeyText = items.map((item) => clean(item.correct_category)).join("; ");
  } else {
    const options = Array.isArray(version.question_options)
      ? [...version.question_options].sort((a, b) => (a.option_order || 0) - (b.option_order || 0))
      : [];
    choicesText = options
      .map((opt, idx) => `${clean(opt.option_code) || String.fromCharCode(65 + idx)}. ${clean(opt.option_text)}`)
      .join("\n");
    answerKeyText = options
      .filter((opt) => opt.is_correct === true)
      .map((opt, idx) => clean(opt.option_code) || String.fromCharCode(65 + idx))
      .join(", ");
  }

  return [
    clean(question?.question_code),
    formatExportEducationLevel(question?.education_level_id),
    clean(question?.subject_name),
    clean(question?.theme),
    clean(question?.topic),
    difficulty,
    type,
    clean(stimulus?.content_text),
    clean(version.question_text),
    choicesText,
    categoriesText,
    answerKeyText,
    clean(version.explanation),
    clean(version.clue),
    version.estimate_minutes ?? "",
    formatExportStatus(question?.question_status || version.version_status),
    "",
    clean(stimulus?.title || stimulus?.stimulus_code),
    clean(stimulus?.stimulus_type),
    clean(question?.competency),
    clean(question?.material),
    clean(question?.sub_material),
    clean(question?.indicator),
    clean(question?.element),
  ];
}

export function buildBankExportWorkbook(questions = [], templateBuffer = null) {
  const wb = templateBuffer
    ? XLSX.read(templateBuffer, { type: "array" })
    : XLSX.utils.book_new();

  const aoa = [EXPORT_HEADERS, ...questions.map(mapQuestionToExportRow)];
  const sheetName = wb.SheetNames.includes("Bank Soal") ? "Bank Soal" : "Bank Soal";
  const dataSheet = XLSX.utils.aoa_to_sheet(aoa);

  if (wb.Sheets[sheetName]?.["!cols"]) {
    dataSheet["!cols"] = wb.Sheets[sheetName]["!cols"];
  }

  if (wb.SheetNames.includes(sheetName)) {
    wb.Sheets[sheetName] = dataSheet;
  } else {
    XLSX.utils.book_append_sheet(wb, dataSheet, sheetName);
  }

  return wb;
}

