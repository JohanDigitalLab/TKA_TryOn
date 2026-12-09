import assert from "node:assert/strict";
import test from "node:test";
import { durationLabel, exerciseArgs, isValidQuestionCount, tryoutSummary } from "../src/lib/m/start.mjs";

test("durationLabel", () => {
  assert.equal(durationLabel(90), "1 jam 30 menit");
  assert.equal(durationLabel(120), "2 jam");
  assert.equal(durationLabel(45), "45 menit");
  assert.equal(durationLabel(0), "—");
  assert.equal(durationLabel("x"), "—");
});

test("tryoutSummary memerlukan konfigurasi lengkap", () => {
  const subject = { configuration: { tka_code: "MAT-12", total_questions: 30, duration_minutes: 90 } };
  assert.deepEqual(tryoutSummary(subject), { questionCount: 30, duration: 90, durationText: "1 jam 30 menit", tkaCode: "MAT-12", ready: true });
  assert.equal(tryoutSummary({ configuration: { tka_code: "", total_questions: 30, duration_minutes: 90 } }).ready, false);
  assert.equal(tryoutSummary({}).ready, false);
  assert.equal(tryoutSummary(undefined).durationText, "—");
});

test("exerciseArgs dan validasi jumlah soal", () => {
  assert.deepEqual(exerciseArgs("MAT", 20), { p_subject_code: "MAT", p_question_count: 20 });
  assert.throws(() => exerciseArgs("", 20), /mata pelajaran/);
  assert.throws(() => exerciseArgs("MAT", 0), /tidak valid/);
  assert.equal(isValidQuestionCount(10), true);
  assert.equal(isValidQuestionCount(1.5), false);
  assert.equal(isValidQuestionCount(101), false);
});
