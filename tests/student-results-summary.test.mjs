import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { calculateSummaryScore } from "../src/lib/student/results-summary.mjs";

const rows = (scores) => scores.map((score) => ({ score }));
// Nonnumeric/nonfinite values are empty/invalid, not explicit measured zero.
// They contribute zero only when another row establishes a measured score.
const invalid = [null, undefined, "", "  ", "invalid", NaN, Infinity, -Infinity, "Infinity", false, true, [], {}, Symbol("score"), 1n];

test("seluruh baris kompetensi menjadi denominator: 80,null,-5,0 menghasilkan 20", () => {
  assert.equal(calculateSummaryScore({ competency: rows([80, null, -5, 0]), attempts: rows([100]) }), 20);
});

test("kompetensi 80,60,0 menghasilkan 46.6667 tanpa memakai attempt", () => {
  const score = calculateSummaryScore({ competency: rows([80, 60, 0]), attempts: rows([100]) });
  assert.equal(score.toFixed(4), "46.6667");
});

test("nol dan negatif eksplisit menunjukkan adanya skor, negatif dihitung nol", () => {
  for (const scores of [[0, "0", 0], [-5, "-20"], [null, -5], ["", 0]]) {
    assert.equal(calculateSummaryScore({ competency: rows(scores), attempts: rows([90]) }), 0);
  }
});

test("kosong, nonnumerik dan nonfinite tetap masuk denominator sebagai nol", () => {
  for (const value of invalid) {
    assert.equal(calculateSummaryScore({ competency: rows([80, value]) }), 40);
    assert.equal(calculateSummaryScore({ competency: rows([value]), attempts: rows([80]) }), null);
  }
  assert.equal(calculateSummaryScore({ competency: rows([80, ...invalid, 0]) }), 80 / (invalid.length + 2));
});

test("semua kosong atau tanpa baris menghasilkan null meskipun attempt 80 atau 0", () => {
  assert.equal(calculateSummaryScore({}), null);
  for (const attempts of [rows([80]), rows([0])]) {
    for (const competency of [[], rows([null, ""]), rows(invalid)]) {
      assert.equal(calculateSummaryScore({ competency, attempts }), null);
    }
    assert.equal(calculateSummaryScore({ attempts }), null);
  }
});

test("skor eksplisit invalid tidak diselamatkan oleh counter atau alias", () => {
  const competency = invalid.map((score) => ({ score, average_score: 100, percentage: 100, no_of_questions: 10, correct_answers: 8 }));
  assert.equal(calculateSummaryScore({ competency }), null);
  assert.equal(calculateSummaryScore({ competency, attempts: rows([60]) }), null);
});

test("alias skor tetap didukung tetapi tidak ada fallback counter legacy", () => {
  assert.equal(calculateSummaryScore({ competency: [{ average_score: "80" }, { percentage: 0 }, {}] }), 80 / 3);
  assert.equal(calculateSummaryScore({ competency: [{ average_score: -5 }, { percentage: null }] }), 0);
  const counters = [
    { no_of_questions: 10, correct_answers: 8 },
    { no_of_questions: "10", correct_answers: "0" },
    { no_of_questions: 0, correct_answers: 0 },
  ];
  assert.equal(calculateSummaryScore({ competency: counters, attempts: rows([80]) }), null);
  assert.equal(calculateSummaryScore({ competency: [{ score: 80 }, ...counters] }), 20);
});

test("string numerik finite diterima dan rata-rata finite tidak overflow", () => {
  assert.equal(calculateSummaryScore({ competency: rows(["80", " 40 ", "-5", null]) }), 30);
  assert.equal(calculateSummaryScore({ competency: rows([Number.MAX_VALUE, Number.MAX_VALUE]) }), Number.MAX_VALUE);
});

test("halaman mengirim seluruh kompetensi saja dan membedakan null dari nol", async () => {
  const page = await readFile(new URL("../src/app/student/results/page.js", import.meta.url), "utf8");
  assert.match(page, /import \{ calculateSummaryScore \} from "@\/lib\/student\/results-summary\.mjs"/);
  assert.match(page, /summaryScore: calculateSummaryScore\(\{ competency: section\.competency \}\)/);
  assert.match(page, /section\.summaryScore === null/);
  assert.match(page, /Belum ada skor/);
  assert.match(page, /section\.summaryScore\.toFixed\(2\)/);
});
