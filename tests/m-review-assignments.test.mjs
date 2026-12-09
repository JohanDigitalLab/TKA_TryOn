import assert from "node:assert/strict";
import test from "node:test";
import { categoryState, filterIndexes, optionState, reviewStatus, reviewSummary } from "../src/lib/m/review.mjs";
import { assignmentHref, homeAssignments, prepareAssignments } from "../src/lib/m/assignments.mjs";

const questions = [
  {
    question_id: "q1",
    question_type: "PG_TUNGGAL",
    is_correct: true,
    answer_payload: { option_codes: ["A"] },
    options: [{ option_code: "A", is_correct: true }, { option_code: "B", is_correct: false }],
  },
  {
    question_id: "q2",
    question_type: "PG_TUNGGAL",
    is_correct: false,
    answer_payload: { option_codes: ["B"] },
    options: [{ option_code: "A", is_correct: true }, { option_code: "B", is_correct: false }],
  },
  { question_id: "q3", question_type: "PGK_MA", is_correct: false, answer_payload: {}, options: [{ option_code: "A", is_correct: true }] },
  {
    question_id: "q4",
    question_type: "PGK_MA",
    is_correct: false,
    answer_payload: { option_codes: ["B"] },
    options: [{ option_code: "A", is_correct: true }, { option_code: "B", is_correct: false }],
  },
  {
    question_id: "q5",
    question_type: "PGK_KATEGORI",
    is_correct: false,
    answer_payload: { category_answers: { 1: "benar" } },
    category_items: [{ item_number: 1, correct_category: "BENAR" }, { item_number: 2, correct_category: "SALAH" }],
  },
];

test("reviewStatus dan reviewSummary", () => {
  assert.deepEqual(questions.map(reviewStatus), ["correct", "wrong", "unanswered", "wrong", "wrong"]);
  const summary = reviewSummary({ score: 20, total_questions: 5, correct_answers: 1, questions });
  assert.deepEqual(summary.counts, { correct: 1, wrong: 3, unanswered: 1 });
  assert.equal(summary.answered, 4);
  assert.equal(summary.total, 5);
});

test("filterIndexes", () => {
  assert.deepEqual(filterIndexes(questions, "all"), [0, 1, 2, 3, 4]);
  assert.deepEqual(filterIndexes(questions, "wrong"), [1, 3, 4]);
  assert.deepEqual(filterIndexes(questions, "unanswered"), [2]);
  assert.deepEqual(filterIndexes(null, "all"), []);
});

test("optionState: kunci, salah, dan kunci PGK_MA yang terlewat", () => {
  const [q1, q2, , q4] = questions;
  assert.deepEqual(optionState(q1, q1.options[0]), { tone: "key", selected: true, isKey: true });
  assert.deepEqual(optionState(q2, q2.options[0]), { tone: "key", selected: false, isKey: true });
  assert.deepEqual(optionState(q2, q2.options[1]), { tone: "wrong", selected: true, isKey: false });
  assert.equal(optionState(q4, q4.options[0]).tone, "wrong");
  assert.equal(optionState(q4, q4.options[0]).isKey, true);
  assert.equal(optionState(q1, q1.options[1]).tone, "neutral");
});

test("categoryState membandingkan tanpa peduli huruf besar", () => {
  const item = questions[4];
  assert.deepEqual(categoryState(item, item.category_items[0]), { student: "BENAR", key: "BENAR", correct: true });
  assert.deepEqual(categoryState(item, item.category_items[1]), { student: "Belum dijawab", key: "SALAH", correct: false });
});

const now = Date.parse("2026-12-09T10:00:00Z");
const base = { status: "published", duration_minutes: 30, opens_at: "2026-12-09T00:00:00Z" };
const items = [
  { ...base, id: "late", due_at: "2026-12-12T00:00:00Z" },
  { ...base, id: "soon", due_at: "2026-12-10T00:00:00Z" },
  { ...base, id: "done", due_at: "2026-12-09T20:00:00Z", attempt_status: "SUBMITTED" },
  { ...base, id: "ended", due_at: "2026-12-09T09:00:00Z" },
  { ...base, id: "resume", due_at: "2026-12-11T00:00:00Z", attempt_status: "IN_PROGRESS", attempt_id: "a1" },
  { ...base, id: "future", opens_at: "2026-12-10T00:00:00Z", due_at: "2026-12-20T00:00:00Z" },
];

test("prepareAssignments mengurutkan yang bisa dikerjakan lebih dulu", () => {
  const list = prepareAssignments(items, now);
  assert.deepEqual(list.slice(0, 3).map((item) => item.id), ["soon", "resume", "late"]);
  assert.equal(list.find((item) => item.id === "resume").availability.label, "Lanjutkan");
  assert.equal(list.find((item) => item.id === "done").availability.canStart, false);
});

test("homeAssignments: yang bisa dikerjakan lalu yang terjadwal, dibatasi", () => {
  assert.deepEqual(homeAssignments(items, now, 2).map((item) => item.id), ["soon", "resume"]);
  assert.deepEqual(homeAssignments(items, now).map((item) => item.id), ["soon", "resume", "late"]);
  assert.deepEqual(homeAssignments(items, now, 10).map((item) => item.id), ["soon", "resume", "late", "future"]);
  assert.deepEqual(homeAssignments([], now), []);
  assert.equal(assignmentHref({ id: "x y" }), "/m/ujian?assignmentId=x%20y");
});
