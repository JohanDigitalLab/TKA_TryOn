
import test from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";

import { parseOriginalWorkbook } from "../src/lib/import/original-workbook.js";

function makeWorkbook({
  questions = [],
  versions = [],
  options = [],
  categories = [],
} = {}) {
  const workbook = XLSX.utils.book_new();

  const sheets = {
    PETUNJUK: [["Isi", "Keterangan"], ["Petunjuk", "Uji parser"]],
    QUESTIONS: [
      [
        "question_code",
        "education_level_id",
        "grade",
        "subject_code",
        "question_type",
        "question_text",
      ],
      ...questions,
    ],
    QUESTION_VERSIONS: [
      [
        "question_code",
        "version_number",
        "question_text",
        "version_status",
        "is_current",
        "content_hash",
      ],
      ...versions,
    ],
    QUESTION_OPTIONS: [
      [
        "question_code",
        "version_number",
        "option_code",
        "option_text",
      ],
      ...options,
    ],
    QUESTION_CATEGORY_ITEMS: [
      [
        "question_code",
        "version_number",
        "item_number",
        "item_text",
      ],
      ...categories,
    ],
    RINGKASAN_TOPIK: [
      ["jenjang", "grade", "subject_name", "theme", "topic"],
      ["SD", 6, "Matematika", "", "Bilangan"],
    ],
    VALIDASI: [
      ["check", "value"],
      ["status", "OK"],
    ],
  };

  for (const [name, rows] of Object.entries(sheets)) {
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.aoa_to_sheet(rows),
      name
    );
  }

  return workbook;
}

const question = [
  "TEST-SD-0001",
  "sd",
  6,
  "matematika",
  "PG_TUNGGAL",
  "Berapakah hasil 2 + 3?",
];

const version = [
  "TEST-SD-0001",
  1,
  "Berapakah hasil 2 + 3?",
  "PUBLISHED",
  true,
  "hash-test-001",
];

const options = [
  ["TEST-SD-0001", 1, "A", "4"],
  ["TEST-SD-0001", 1, "B", "5"],
];

test("parser membaca seluruh sheet dan relasi soal", () => {
  const result = parseOriginalWorkbook(
    makeWorkbook({
      questions: [question],
      versions: [version],
      options,
    })
  );

  assert.equal(result.counts.questions, 1);
  assert.equal(result.counts.versions, 1);
  assert.equal(result.counts.options, 2);
  assert.equal(result.questions[0].question_code, "TEST-SD-0001");
  assert.equal(result.questions[0].versions[0].options.length, 2);
  assert.equal(result.source, "ORIGINAL_WORKBOOK");
});

test("parser menolak question_code duplikat", () => {
  assert.throws(
    () =>
      parseOriginalWorkbook(
        makeWorkbook({
          questions: [question, question],
          versions: [version],
        })
      ),
    /duplikat/i
  );
});

test("parser menolak versi tanpa soal induk", () => {
  const orphanVersion = [
    "SOAL-TIDAK-ADA",
    1,
    "Pertanyaan",
    "PUBLISHED",
    true,
    "hash-orphan",
  ];

  assert.throws(
    () =>
      parseOriginalWorkbook(
        makeWorkbook({
          questions: [question],
          versions: [orphanVersion],
        })
      ),
    /tanpa soal induk/i
  );
});

test("parser menolak sheet wajib yang hilang", () => {
  const workbook = makeWorkbook({
    questions: [question],
    versions: [version],
  });

  delete workbook.Sheets.QUESTION_OPTIONS;

  assert.throws(
    () => parseOriginalWorkbook(workbook),
    /sheet wajib tidak ditemukan/i
  );
});
