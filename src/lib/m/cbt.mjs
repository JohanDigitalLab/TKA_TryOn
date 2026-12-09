// Logika murni CBT mobile (/m/ujian). Kontrak backend sama dengan /student/challenge.
import { getCategoryOptions, hasAnswer, normalizePayload, normalizeType } from "../student/exam.js";

export const MAX_EXITS = 3;
export const WARN_SECONDS = 300;
export const CRITICAL_SECONDS = 60;

const RPC = {
  TRYOUT: { save: "save_tka_answer", submit: "submit_tka_attempt" },
  EXERCISE: { save: "save_exercise_answer", submit: "submit_exercise_attempt" },
  ASSIGNMENT: { save: "save_exercise_answer", submit: "submit_exercise_attempt" },
};

/** Ubah tautan sesi web (/student/challenge?...) menjadi layar ujian mobile (/m/ujian?...). */
export function toMobileExamHref(href) {
  if (typeof href !== "string") return href ?? null;
  return href.replace(/^\/student\/challenge(?=\?|$)/, "/m/ujian");
}

/** RPC belum terpasang di database (PostgREST 404 / Postgres undefined_function). */
export function isMissingRpc(error) {
  const code = String(error?.code || "");
  return code === "42883" || code === "PGRST202" || /could not find the function|does not exist/i.test(String(error?.message || ""));
}

/** Gabungkan hasil lock_exam_attempt dengan review bila skor belum ada (sesi sudah final sebelumnya). */
export function mergeLockResult(lock, review) {
  const base = lock && typeof lock === "object" ? lock : {};
  if (base.score !== undefined && base.score !== null) return base;
  if (!review || typeof review !== "object") return base;
  const total = Number(review.total_questions ?? review.questions?.length ?? 0);
  const correct = Number(review.correct_answers ?? 0);
  return { ...base, score: review.score, correct_answers: correct, total_questions: total, incorrect_or_unanswered: Math.max(0, total - correct) };
}

export function rpcNames(attemptType) {
  return RPC[attemptType] || { save: "save_exam_answer", submit: "submit_exam_attempt" };
}

/** Mode ujian Ringan hanya untuk Simulasi TKA. */
export function isStrictMode(attemptType) {
  return attemptType === "TRYOUT";
}

/** Validasi & normalisasi respons resume_exam_attempt / start_*. */
export function normalizeAttempt(data) {
  if (!data || !data.attempt_id || !Array.isArray(data.questions) || data.questions.length === 0) {
    throw new Error("Sesi ujian tidak tersedia.");
  }
  const attemptType = String(data.attempt_type || "").toUpperCase();
  if (!["TRYOUT", "EXERCISE", "ASSIGNMENT"].includes(attemptType)) {
    throw new Error("Jenis sesi tidak didukung di aplikasi.");
  }
  const questions = data.questions
    .slice()
    .sort((a, b) => Number(a.question_order || 0) - Number(b.question_order || 0))
    .map((question) => {
      const type = normalizeType(question.question_type);
      const items = Array.isArray(question.category_items) ? question.category_items : [];
      const stimulus = question.stimulus;
      return {
        id: question.question_id,
        type,
        text: question.question_text || "",
        stimulus: stimulus ? stimulus.content_text || stimulus.title || "" : "",
        stimulusImage: stimulus?.file_url || "",
        options: Array.isArray(question.options) ? question.options : [],
        items,
        categoryOptions: getCategoryOptions(items),
      };
    });
  const answers = {};
  for (const question of questions) {
    answers[question.id] = normalizePayload(data.answers?.[question.id]);
  }
  const remaining = data.remaining_seconds;
  return {
    attemptId: data.attempt_id,
    attemptType,
    subjectName: data.subject_name || "Ujian",
    durationMinutes: Number(data.duration_minutes || 0),
    remainingSeconds: attemptType === "TRYOUT" && Number.isFinite(Number(remaining)) ? Math.max(0, Number(remaining)) : null,
    questions,
    answers,
  };
}

/** Hasilkan payload jawaban baru. `choice` = option_code (PG/PGK_MA) atau { item, category } (PGK_KATEGORI). */
export function nextAnswer(question, current, choice) {
  const base = normalizePayload(current);
  if (question.type === "PGK_KATEGORI") {
    return { option_codes: [], category_answers: { ...base.category_answers, [String(choice.item)]: choice.category } };
  }
  if (question.type === "PGK_MA") {
    const set = new Set(base.option_codes);
    if (set.has(choice)) set.delete(choice);
    else set.add(choice);
    return { option_codes: [...set], category_answers: {} };
  }
  return { option_codes: [choice], category_answers: {} };
}

export function summarize(questions, answers, marked = []) {
  const flagged = new Set(marked);
  let answered = 0;
  let flaggedCount = 0;
  questions.forEach((question, index) => {
    if (hasAnswer(answers[question.id], question.type)) answered += 1;
    if (flagged.has(index)) flaggedCount += 1;
  });
  return { total: questions.length, answered, unanswered: questions.length - answered, flagged: flaggedCount };
}

/** Status kotak nomor: current | flagged | answered | empty. */
export function questionStatus(index, question, answers, marked, currentIndex) {
  if (index === currentIndex) return "current";
  if (marked.includes(index)) return "flagged";
  return hasAnswer(answers[question.id], question.type) ? "answered" : "empty";
}

export function remainingFrom(deadlineMs, now = Date.now()) {
  return Math.max(0, Math.ceil((deadlineMs - now) / 1000));
}

export function timerTone(seconds) {
  if (seconds <= CRITICAL_SECONDS) return "critical";
  if (seconds <= WARN_SECONDS) return "warn";
  return "normal";
}

/** Penghitung keluar-aplikasi: keluar ke-MAX_EXITS mengunci sesi. */
export function registerExit(state) {
  const exits = (state?.exits || 0) + 1;
  return { exits, locked: exits >= MAX_EXITS };
}

export function parseGuardState(raw) {
  try {
    const parsed = JSON.parse(raw || "null");
    const exits = Number.isInteger(parsed?.exits) && parsed.exits >= 0 ? parsed.exits : 0;
    return { exits, locked: exits >= MAX_EXITS || parsed?.locked === true };
  } catch {
    return { exits: 0, locked: false };
  }
}

/** Payload log keluar-aplikasi untuk server. */
export function buildExitEvent({ attemptId, exitNumber, questionNumber, locked, at = new Date() }) {
  return {
    p_attempt_id: attemptId,
    p_event_type: locked ? "EXAM_LOCKED" : "APP_EXIT",
    p_details: { exit_number: exitNumber, question_number: questionNumber, max_exits: MAX_EXITS, occurred_at: at.toISOString() },
  };
}
