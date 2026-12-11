import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as XLSX from "xlsx";
import {
  formatExportStatus,
  normalizeEducationLevel,
  normalizeQuestionStatus,
  resolveActiveSubject,
  parseChoiceOptions,
  parseCategoryItems,
  parseBankImportWorkbook,
  buildBankExportWorkbook,
} from "../src/lib/admin/question-import.mjs";

const MOCK_SUBJECTS = [
  {
    id: "1",
    subject_code: "SD-BIND",
    name: "Bahasa Indonesia",
    education_level_id: "sd",
    grade: 6,
    school_type: "SD/MI",
    is_active: true,
  },
  {
    id: "2",
    subject_code: "SMP-MAT-OLD",
    name: "Matematika",
    education_level_id: "smp",
    grade: 9,
    school_type: "SMP/MTs",
    is_active: false,
  },
  {
    id: "3",
    subject_code: "SMP-MAT",
    name: "Matematika",
    education_level_id: "smp",
    grade: 9,
    school_type: "SMP/MTs",
    is_active: true,
  },
];

test("normalizeEducationLevel and normalizeQuestionStatus", () => {
  assert.equal(normalizeEducationLevel("SD"), "sd");
  assert.equal(normalizeEducationLevel("SMP/MTs Kelas 9"), "smp");
  // PENDING_REVIEW tidak berubah makna; NEED_REVIEW/NEEDS_REVISION dibakukan.
  assert.equal(normalizeQuestionStatus("PENDING_REVIEW"), "PENDING_REVIEW");
  assert.equal(normalizeQuestionStatus("NEED_REVIEW"), "REVISION_NEEDED");
  assert.equal(normalizeQuestionStatus("NEEDS_REVIEW"), "REVISION_NEEDED");
  assert.equal(normalizeQuestionStatus("NEEDS_REVISION"), "REVISION_NEEDED");
  assert.equal(normalizeQuestionStatus("REVISION_NEEDED"), "REVISION_NEEDED");
  assert.equal(normalizeQuestionStatus("DRAFT"), "DRAFT");
  assert.equal(normalizeQuestionStatus("PUBLISHED"), "PUBLISHED");
});

test("formatExportStatus menulis status database apa adanya (round-trip aman)", () => {
  assert.equal(formatExportStatus("DRAFT"), "DRAFT");
  assert.equal(formatExportStatus("PENDING_REVIEW"), "PENDING_REVIEW");
  assert.equal(formatExportStatus("REVISION_NEEDED"), "REVISION_NEEDED");
  assert.equal(formatExportStatus("APPROVED"), "APPROVED");
  assert.equal(formatExportStatus("PUBLISHED"), "PUBLISHED");
  // Status tak tersimpan di questions (mis. SUPERSEDED/ARCHIVED) turun ke DRAFT.
  assert.equal(formatExportStatus("SUPERSEDED"), "DRAFT");
  assert.equal(formatExportStatus(undefined), "DRAFT");
  // Alias lama dibakukan sebelum ditulis ke sheet.
  assert.equal(formatExportStatus("NEEDS_REVISION"), "REVISION_NEEDED");
});

test("resolveActiveSubject ignores inactive subjects", () => {
  const sdBind = resolveActiveSubject(MOCK_SUBJECTS, "SD", "Bahasa Indonesia");
  assert.equal(sdBind?.subject_code, "SD-BIND");

  const smpMat = resolveActiveSubject(MOCK_SUBJECTS, "SMP", "Matematika");
  assert.equal(smpMat?.subject_code, "SMP-MAT");

  const missing = resolveActiveSubject(MOCK_SUBJECTS, "SMA", "Fisika");
  assert.equal(missing, null);
});

test("parseChoiceOptions handles PG_TUNGGAL and PGK_MA", () => {
  const single = parseChoiceOptions("A. Satu\nB. Dua\nC. Tiga\nD. Empat", "B", "PG_TUNGGAL");
  assert.equal(single.length, 4);
  assert.equal(single[1].is_correct, true);
  assert.equal(single.filter((o) => o.is_correct).length, 1);

  assert.throws(
    () => parseChoiceOptions("A. Satu\nB. Dua", "A,B", "PG_TUNGGAL"),
    /tepat 1 kunci/
  );

  const multi = parseChoiceOptions("A. Satu\nB. Dua\nC. Tiga", "A, C", "PGK_MA");
  assert.equal(multi.filter((o) => o.is_correct).length, 2);
});

test("parseCategoryItems handles PGK_KATEGORI", () => {
  const parsed = parseCategoryItems(
    "1. Pernyataan pertama.\n2. Pernyataan kedua.",
    "Benar, Salah",
    "Benar; Salah"
  );
  assert.equal(parsed.categoryLabel, "Benar / Salah");
  assert.equal(parsed.items.length, 2);
  assert.equal(parsed.items[0].correct_category, "Benar");
  assert.equal(parsed.items[1].correct_category, "Salah");
});

test("parseBankImportWorkbook skips Panduan and validates rows", () => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([["PANDUAN"], ["Kolom 1"]]),
    "Panduan"
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([
      [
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
      ],
      [
        "Q-001",
        "SD",
        "Bahasa Indonesia",
        "Teks Fiksi",
        "Tokoh",
        "MUDAH",
        "PG_TUNGGAL",
        "Teks bacaan.",
        "Siapa tokoh utama?",
        "A. Budi\nB. Ani\nC. Cici\nD. Dodi",
        "",
        "A",
        "Budi adalah tokoh utama.",
        "Baca paragraf 1.",
        "2",
        "NEED_REVIEW",
      ],
      [
        "Q-002",
        "SMP",
        "Matematika",
        "Aljabar",
        "Persamaan",
        "SEDANG",
        "PGK_KATEGORI",
        "",
        "Tentukan benar atau salah.",
        "1. 2+2=4\n2. 3+3=7",
        "Benar, Salah",
        "Benar; Salah",
        "2+2=4 benar.",
        "Hitung penjumlahan.",
        "3",
        "PUBLISHED",
      ],
    ]),
    "SOAL_TEST"
  );

  const result = parseBankImportWorkbook(wb, MOCK_SUBJECTS);
  assert.equal(result.sheets.length, 1);
  assert.equal(result.summary.total, 2);
  assert.equal(result.summary.valid, 2);
  assert.equal(result.rows[0].subject_code, "SD-BIND");
  assert.equal(result.rows[0].question_status, "REVISION_NEEDED");
  assert.equal(result.rows[1].subject_code, "SMP-MAT");
  assert.equal(result.rows[1].category_items.length, 2);
});

test("buildBankExportWorkbook preserves Panduan sheet and round-trips through parseBankImportWorkbook", () => {
  const templateBuf = fs.readFileSync(
    new URL("../public/templates/template-exim-bank-soal.xlsx", import.meta.url)
  );
  const questions = [
    {
      question_code: "EXP-SD-01",
      education_level_id: "sd",
      subject_name: "Bahasa Indonesia",
      theme: "Teks Fiksi",
      topic: "Tokoh",
      difficulty: "MUDAH",
      question_type: "PG_TUNGGAL",
      question_status: "PENDING_REVIEW",
      material: "Cerita",
      sub_material: "Tokoh",
      competency: "Memahami teks",
      indicator: "Menentukan tokoh",
      element: "Pemahaman literal",
      question_versions: [
        {
          version_number: 1,
          question_text: "Siapa tokoh utama?",
          explanation: "Budi adalah tokoh utama.",
          clue: "Baca paragraf pertama.",
          estimate_minutes: 2,
          question_stimuli: {
            stimulus_code: "STIM-01",
            title: "STIM-01",
            stimulus_type: "TEKS",
            content_text: "Budi pergi ke pasar.",
          },
          question_options: [
            { option_code: "A", option_text: "Budi", option_order: 1, is_correct: true },
            { option_code: "B", option_text: "Ani", option_order: 2, is_correct: false },
          ],
        },
      ],
    },
    {
      question_code: "EXP-SMP-02",
      education_level_id: "smp",
      subject_name: "Matematika",
      theme: "Aljabar",
      topic: "Persamaan",
      difficulty: "SEDANG",
      question_type: "PGK_KATEGORI",
      question_status: "PUBLISHED",
      question_versions: [
        {
          version_number: 1,
          question_text: "Tentukan benar atau salah.",
          explanation: "2+2=4.",
          clue: "Hitung penjumlahan.",
          estimate_minutes: 3,
          question_category_items: [
            { item_number: 1, item_text: "2+2=4", category_label: "Benar / Salah", correct_category: "Benar" },
            { item_number: 2, item_text: "3+3=7", category_label: "Benar / Salah", correct_category: "Salah" },
          ],
        },
      ],
    },
  ];

  const wb = buildBankExportWorkbook(questions, templateBuf);
  assert.ok(wb.SheetNames.includes("Panduan"));
  assert.ok(wb.SheetNames.includes("Bank Soal"));

  const reimported = parseBankImportWorkbook(wb, MOCK_SUBJECTS);
  assert.equal(reimported.summary.total, 2);
  assert.equal(reimported.summary.valid, 2);
  assert.equal(reimported.rows[0].question_code, "EXP-SD-01");
  assert.equal(reimported.rows[0].subject_code, "SD-BIND");
  assert.equal(reimported.rows[0].question_status, "PENDING_REVIEW");
  assert.equal(reimported.rows[0].options.filter((o) => o.is_correct).length, 1);
  assert.equal(reimported.rows[1].question_code, "EXP-SMP-02");
  assert.equal(reimported.rows[1].subject_code, "SMP-MAT");
  assert.equal(reimported.rows[1].category_items.length, 2);
});
