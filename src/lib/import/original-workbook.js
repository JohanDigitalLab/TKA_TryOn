
import * as XLSX from "xlsx";
import { validateHeaders } from "./spreadsheet.js";

const REQUIRED_SHEETS = [
  "PETUNJUK",
  "QUESTIONS",
  "QUESTION_VERSIONS",
  "QUESTION_OPTIONS",
  "QUESTION_CATEGORY_ITEMS",
  "RINGKASAN_TOPIK",
  "VALIDASI",
];

const REQUIRED_HEADERS = {
  QUESTIONS: [
    "question_code",
    "education_level_id",
    "grade",
    "subject_code",
    "question_type",
    "question_text",
  ],
  QUESTION_VERSIONS: [
    "question_code",
    "version_number",
    "question_text",
    "version_status",
    "is_current",
    "content_hash",
  ],
  QUESTION_OPTIONS: [
    "question_code",
    "version_number",
    "option_code",
    "option_text",
  ],
  QUESTION_CATEGORY_ITEMS: [
    "question_code",
    "version_number",
    "item_number",
    "item_text",
  ],
};

const clean = (value) =>
  value === null || value === undefined ? "" : String(value).trim();

function readRows(workbook, sheetName) {
  const sheet = workbook.Sheets[sheetName];

  if (!sheet) {
    throw new Error(`Sheet ${sheetName} tidak ditemukan.`);
  }

  const matrix = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: null,
    raw: true,
    blankrows: false,
  });

  if (!matrix.length) {
    throw new Error(`Sheet ${sheetName} kosong.`);
  }

  const headers = (matrix[0] || []).map(clean);

  validateHeaders(headers);

  const missing = (REQUIRED_HEADERS[sheetName] || []).filter(
    (header) => !headers.includes(header)
  );

  if (missing.length) {
    throw new Error(
      `Sheet ${sheetName} kehilangan kolom: ${missing.join(", ")}`
    );
  }

  const rows = matrix.slice(1).map((values, index) => {
    const data = Object.create(null);

    headers.forEach((header, columnIndex) => {
      if (header) data[header] = values[columnIndex] ?? null;
    });

    return {
      rowNumber: index + 2,
      data,
    };
  }).filter(({ data }) =>
    Object.values(data).some(
      (value) => value !== null && clean(value) !== ""
    )
  );

  return { headers, rows };
}

function relationKey(questionCode, versionNumber) {
  return `${clean(questionCode)}::${Number(versionNumber)}`;
}

function assertUniqueQuestionCodes(questions) {
  const seen = new Set();

  for (const question of questions) {
    const code = clean(question.question_code);

    if (!code) {
      throw new Error("Ditemukan question_code kosong.");
    }

    if (seen.has(code)) {
      throw new Error(`question_code duplikat: ${code}`);
    }

    seen.add(code);
  }
}

function groupByVersion(rows) {
  const grouped = new Map();

  for (const { data } of rows) {
    const key = relationKey(
      data.question_code,
      data.version_number
    );

    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(data);
  }

  return grouped;
}

function buildVersionMap(rows) {
  const map = new Map();

  for (const { data, rowNumber } of rows) {
    const key = relationKey(
      data.question_code,
      data.version_number
    );

    if (map.has(key)) {
      throw new Error(
        `Versi soal duplikat pada baris ${rowNumber}: ${key}`
      );
    }

    map.set(key, data);
  }

  return map;
}

function validateRelations(questionMap, versionMap, options, categories) {
  const errors = [];

  for (const [key, version] of versionMap) {
    if (!questionMap.has(clean(version.question_code))) {
      errors.push(`Versi tanpa soal induk: ${key}`);
    }
  }

  for (const [key] of options) {
    if (!versionMap.has(key)) {
      errors.push(`Pilihan jawaban tanpa versi soal: ${key}`);
    }
  }

  for (const [key] of categories) {
    if (!versionMap.has(key)) {
      errors.push(`Butir kategori tanpa versi soal: ${key}`);
    }
  }

  if (errors.length) {
    throw new Error(
      `Relasi workbook tidak valid:\n${errors.slice(0, 30).join("\n")}`
    );
  }
}

/**
 * Membaca workbook asli TKA TryOn.
 *
 * Fungsi ini hanya membaca dan memvalidasi.
 * Tidak melakukan operasi database.
 */
export function parseOriginalWorkbook(workbook) {
  const missingSheets = REQUIRED_SHEETS.filter(
    (name) => !workbook.Sheets[name]
  );

  if (missingSheets.length) {
    throw new Error(
      `Sheet wajib tidak ditemukan: ${missingSheets.join(", ")}`
    );
  }

  const sheets = Object.fromEntries(
    REQUIRED_SHEETS.map((name) => [
      name,
      readRows(workbook, name),
    ])
  );

  const questions = sheets.QUESTIONS.rows.map(
    ({ data }) => data
  );

  const versions = sheets.QUESTION_VERSIONS.rows.map(
    ({ data }) => data
  );

  const questionMap = new Map();

  assertUniqueQuestionCodes(questions);

  for (const question of questions) {
    questionMap.set(clean(question.question_code), {
      ...question,
      versions: [],
    });
  }

  const versionMap = buildVersionMap(
    sheets.QUESTION_VERSIONS.rows
  );

  const options = groupByVersion(
    sheets.QUESTION_OPTIONS.rows
  );

  const categories = groupByVersion(
    sheets.QUESTION_CATEGORY_ITEMS.rows
  );

  validateRelations(
    questionMap,
    versionMap,
    options,
    categories
  );

  for (const [key, version] of versionMap) {
    const question = questionMap.get(
      clean(version.question_code)
    );

    question.versions.push({
      ...version,
      options: options.get(key) || [],
      category_items: categories.get(key) || [],
    });
  }

  for (const question of questionMap.values()) {
    question.versions.sort(
      (a, b) => Number(a.version_number) - Number(b.version_number)
    );
  }

  return {
    source: "ORIGINAL_WORKBOOK",
    schemaVersion: 1,

    counts: {
      questions: questionMap.size,
      versions: versionMap.size,
      options: sheets.QUESTION_OPTIONS.rows.length,
      categoryItems: sheets.QUESTION_CATEGORY_ITEMS.rows.length,
      topicSummaries: sheets.RINGKASAN_TOPIK.rows.length,
      validations: sheets.VALIDASI.rows.length,
    },

    questions: [...questionMap.values()],

    topicSummaries: sheets.RINGKASAN_TOPIK.rows.map(
      ({ data }) => data
    ),

    validations: sheets.VALIDASI.rows.map(
      ({ data }) => data
    ),

    instructions: sheets.PETUNJUK.rows.map(
      ({ data }) => data
    ),

    sourceSheets: REQUIRED_SHEETS.map((name) => ({
      name,
      rowCount: sheets[name].rows.length,
      headers: sheets[name].headers,
    })),
  };
}
