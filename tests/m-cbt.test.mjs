import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_EXITS,
  buildExitEvent,
  incompleteMessage,
  initialQuestionIndex,
  isAnswered,
  isStrictMode,
  isMissingRpc,
  mergeLockResult,
  nextAnswer,
  normalizeAttempt,
  parseGuardState,
  questionStatus,
  registerExit,
  remainingFrom,
  rpcNames,
  summarize,
  timerTone,
  toMobileExamHref,
  unansweredNumbers,
} from "../src/lib/m/cbt.mjs";

const raw = {
  attempt_id: "att-1",
  attempt_type: "TRYOUT",
  subject_name: "Matematika",
  duration_minutes: 90,
  remaining_seconds: 600,
  answers: { q2: { option_codes: ["A", "C"] } },
  questions: [
    { question_id: "q2", question_order: 2, question_type: "PGK_MA", question_text: "<p>Dua</p>", options: [{ option_code: "A", option_text: "a" }, { option_code: "C", option_text: "c" }] },
    { question_id: "q1", question_order: 1, question_type: "PG_TUNGGAL", question_text: "Satu", stimulus: { title: "Judul", content_text: "Bacaan" }, options: [{ option_code: "A", option_text: "a" }] },
    {
      question_id: "q3",
      question_order: 3,
      question_type: "PGK_KATEGORI",
      question_text: "Tiga",
      category_items: [
        { item_number: 1, item_text: "x", category_label: "Benar/Salah" },
        { item_number: 2, item_text: "y", category_label: "Benar/Salah" },
      ],
    },
  ],
};

test("normalizeAttempt mengurutkan soal, memetakan stimulus dan jawaban tersimpan", () => {
  const exam = normalizeAttempt(raw);
  assert.deepEqual(exam.questions.map((q) => q.id), ["q1", "q2", "q3"]);
  assert.equal(exam.questions[0].stimulus, "Bacaan");
  assert.deepEqual(exam.answers.q2.option_codes, ["A", "C"]);
  assert.deepEqual(exam.answers.q1, { option_codes: [], category_answers: {} });
  assert.equal(exam.remainingSeconds, 600);
  assert.deepEqual(exam.questions[2].categoryOptions, ["Benar", "Salah"]);
});

test("normalizeAttempt menolak data tidak valid dan tipe tak dikenal; timer hanya TRYOUT", () => {
  assert.throws(() => normalizeAttempt(null), /tidak tersedia/);
  assert.throws(() => normalizeAttempt({ ...raw, attempt_type: "GAMIFICATION" }), /tidak didukung/);
  assert.equal(normalizeAttempt({ ...raw, attempt_type: "EXERCISE" }).remainingSeconds, null);
});

test("nextAnswer untuk tiap tipe soal", () => {
  const exam = normalizeAttempt(raw);
  const [single, multi, category] = exam.questions;
  assert.deepEqual(nextAnswer(single, undefined, "B").option_codes, ["B"]);
  assert.deepEqual(nextAnswer(single, { option_codes: ["B"] }, "A").option_codes, ["A"]);
  assert.deepEqual(nextAnswer(multi, { option_codes: ["A"] }, "C").option_codes, ["A", "C"]);
  assert.deepEqual(nextAnswer(multi, { option_codes: ["A", "C"] }, "A").option_codes, ["C"]);
  const first = nextAnswer(category, undefined, { item: 1, category: "Benar" });
  const second = nextAnswer(category, first, { item: 2, category: "Salah" });
  assert.deepEqual(second.category_answers, { 1: "Benar", 2: "Salah" });
  assert.deepEqual(second.option_codes, []);
});

test("PGK_KATEGORI sebagian terisi dianggap belum dijawab", () => {
  const exam = normalizeAttempt(raw);
  const category = exam.questions[2];
  const partial = { option_codes: [], category_answers: { 1: "Benar" } };
  assert.equal(isAnswered(category, partial), false);
  assert.equal(isAnswered(category, nextAnswer(category, partial, { item: 2, category: "Salah" })), true);
  assert.deepEqual(unansweredNumbers(exam.questions, { ...exam.answers, q3: partial }), [1, 3]);
});

test("perjalanan selesai: diblokir saat ada yang kosong, terbuka kembali setelah semua terjawab", () => {
  const exam = normalizeAttempt(raw);
  const [single, multi, category] = exam.questions;
  let answers = { ...exam.answers };

  // q2 sudah terisi dari resume; q1 dan q3 kosong -> gerbang menolak.
  assert.deepEqual(unansweredNumbers(exam.questions, answers), [1, 3]);

  // Jawab sebagian -> masih menolak, menyebut nomor yang kosong.
  answers = {
    ...answers,
    q1: nextAnswer(single, answers.q1, "A"),
    q3: { option_codes: [], category_answers: { 1: "Benar" } },
  };
  assert.deepEqual(unansweredNumbers(exam.questions, answers), [3]);

  // Lengkapi semuanya -> gerbang membuka (tidak ada nomor kosong lagi).
  answers = {
    ...answers,
    q2: nextAnswer(multi, answers.q2, "C"),
    q3: nextAnswer(category, answers.q3, { item: 2, category: "Salah" }),
  };
  assert.deepEqual(unansweredNumbers(exam.questions, answers), []);
});

test("initialQuestionIndex: sesi baru ke soal pertama, resume ke soal pertama yang belum terjawab", () => {
  const exam = normalizeAttempt(raw);
  const kosong = {
    q1: { option_codes: [], category_answers: {} },
    q2: { option_codes: [], category_answers: {} },
    q3: { option_codes: [], category_answers: {} },
  };
  assert.equal(initialQuestionIndex(exam.questions, kosong), 0);
  // Resume: q1 terjawab, q2 dan q3 kosong -> soal pertama yang belum terjawab adalah q2 (indeks 1).
  assert.equal(initialQuestionIndex(exam.questions, { ...kosong, q1: { option_codes: ["A"], category_answers: {} } }), 1);
  // Semua terjawab lengkap -> kembali ke soal pertama.
  const lengkap = {
    q1: { option_codes: ["A"], category_answers: {} },
    q2: { option_codes: ["A", "C"], category_answers: {} },
    q3: { option_codes: [], category_answers: { 1: "Benar", 2: "Salah" } },
  };
  assert.equal(initialQuestionIndex(exam.questions, lengkap), 0);
});

test("incompleteMessage mencantumkan nomor soal yang belum lengkap", () => {
  assert.equal(incompleteMessage([1, 3]), "Belum bisa selesai: soal nomor 1, 3 belum dijawab lengkap.");
  assert.match(incompleteMessage(Array.from({ length: 7 }, (_, i) => i + 1)), /dan 1 lainnya/);
});

test("summarize dan questionStatus", () => {
  const exam = normalizeAttempt(raw);
  const summary = summarize(exam.questions, exam.answers, [0]);
  assert.deepEqual(summary, { total: 3, answered: 1, unanswered: 2, flagged: 1 });
  assert.equal(questionStatus(0, exam.questions[0], exam.answers, [0], 2), "flagged");
  assert.equal(questionStatus(1, exam.questions[1], exam.answers, [], 2), "answered");
  assert.equal(questionStatus(2, exam.questions[2], exam.answers, [], 2), "current");
  assert.equal(questionStatus(0, exam.questions[0], exam.answers, [], 2), "empty");
});

test("rpcNames, mode ketat, dan href mobile", () => {
  assert.deepEqual(rpcNames("TRYOUT"), { save: "save_tka_answer", submit: "submit_tka_attempt" });
  assert.equal(rpcNames("ASSIGNMENT").save, "save_exercise_answer");
  assert.equal(isStrictMode("TRYOUT"), true);
  assert.equal(isStrictMode("ASSIGNMENT"), false);
  assert.equal(isStrictMode("EXERCISE"), false);
  assert.equal(toMobileExamHref("/student/challenge?attemptId=x"), "/m/ujian?attemptId=x");
  assert.equal(toMobileExamHref(null), null);
});

test("isMissingRpc dan mergeLockResult", () => {
  assert.equal(isMissingRpc({ code: "PGRST202" }), true);
  assert.equal(isMissingRpc({ code: "42883" }), true);
  assert.equal(isMissingRpc({ message: "Could not find the function public.lock_exam_attempt" }), true);
  assert.equal(isMissingRpc({ code: "42501", message: "Attempt unavailable" }), false);
  assert.equal(isMissingRpc(null), false);
  const scored = { score: 70, locked: true };
  assert.equal(mergeLockResult(scored, { score: 1 }), scored);
  assert.deepEqual(mergeLockResult({ locked: true, already_final: true }, { score: 55, correct_answers: 11, total_questions: 20 }), {
    locked: true,
    already_final: true,
    score: 55,
    correct_answers: 11,
    total_questions: 20,
    incorrect_or_unanswered: 9,
  });
  assert.deepEqual(mergeLockResult({ locked: true }, null), { locked: true });
  assert.deepEqual(mergeLockResult(null, null), {});
});

test("timer dari tenggat", () => {
  assert.equal(remainingFrom(10_000, 4_500), 6);
  assert.equal(remainingFrom(10_000, 20_000), 0);
  assert.equal(timerTone(400), "normal");
  assert.equal(timerTone(300), "warn");
  assert.equal(timerTone(60), "critical");
});

test("keluar ke-3 mengunci sesi", () => {
  let state = { exits: 0, locked: false };
  state = registerExit(state);
  assert.deepEqual(state, { exits: 1, locked: false });
  state = registerExit(state);
  assert.equal(state.locked, false);
  state = registerExit(state);
  assert.deepEqual(state, { exits: MAX_EXITS, locked: true });
});

test("parseGuardState tahan data rusak", () => {
  assert.deepEqual(parseGuardState(null), { exits: 0, locked: false });
  assert.deepEqual(parseGuardState("{bad"), { exits: 0, locked: false });
  assert.deepEqual(parseGuardState('{"exits":2}'), { exits: 2, locked: false });
  assert.equal(parseGuardState('{"exits":5}').locked, true);
  assert.equal(parseGuardState('{"exits":-1}').exits, 0);
});

test("buildExitEvent sesuai kontrak log_exam_event", () => {
  const event = buildExitEvent({ attemptId: "att-1", exitNumber: 3, questionNumber: 14, locked: true, at: new Date("2026-12-09T10:00:00Z") });
  assert.equal(event.p_attempt_id, "att-1");
  assert.equal(event.p_event_type, "EXAM_LOCKED");
  assert.deepEqual(event.p_details, { exit_number: 3, question_number: 14, max_exits: 3, occurred_at: "2026-12-09T10:00:00.000Z" });
  assert.equal(buildExitEvent({ attemptId: "a", exitNumber: 1, questionNumber: 1, locked: false }).p_event_type, "APP_EXIT");
});
