// Logika murni layar pembahasan (get_exam_attempt_review).
import { hasAnswer, normalizePayload, normalizeType } from "../student/exam.js";

export function isUnanswered(item) {
  return !hasAnswer(item?.answer_payload, normalizeType(item?.question_type));
}

/** correct | wrong | unanswered */
export function reviewStatus(item) {
  if (isUnanswered(item)) return "unanswered";
  return item?.is_correct === true ? "correct" : "wrong";
}

export const STATUS_LABEL = { correct: "Benar", wrong: "Salah", unanswered: "Kosong" };

export function reviewSummary(review) {
  const questions = Array.isArray(review?.questions) ? review.questions : [];
  const counts = { correct: 0, wrong: 0, unanswered: 0 };
  for (const item of questions) counts[reviewStatus(item)] += 1;
  return {
    score: Number(review?.score || 0),
    total: Number(review?.total_questions ?? questions.length),
    correct: Number(review?.correct_answers ?? counts.correct),
    answered: questions.length - counts.unanswered,
    counts,
  };
}

export const REVIEW_FILTERS = [
  { id: "all", label: "Semua" },
  { id: "wrong", label: "Salah" },
  { id: "correct", label: "Benar" },
  { id: "unanswered", label: "Kosong" },
];

/** Indeks soal (pada daftar asli) yang lolos filter. */
export function filterIndexes(questions, filter) {
  const list = Array.isArray(questions) ? questions : [];
  return list.map((item, index) => ({ item, index })).filter(({ item }) => filter === "all" || reviewStatus(item) === filter).map(({ index }) => index);
}

/** Keadaan satu pilihan: key (kunci benar & dipilih/PG), missed (kunci PGK_MA terlewat), wrong (dipilih salah), neutral. */
export function optionState(item, option) {
  const type = normalizeType(item?.question_type);
  const selected = normalizePayload(item?.answer_payload).option_codes.includes(option.option_code);
  const missed = type === "PGK_MA" && option.is_correct === true && !selected;
  if (option.is_correct && !missed) return { tone: "key", selected, isKey: true };
  if (selected || missed) return { tone: "wrong", selected, isKey: option.is_correct === true };
  return { tone: "neutral", selected: false, isKey: false };
}

/** Keadaan satu pernyataan kategori. */
export function categoryState(item, category) {
  const student = String(normalizePayload(item?.answer_payload).category_answers[String(category.item_number)] || "").toUpperCase();
  const key = String(category.correct_category || "").toUpperCase();
  return { student: student || "Belum dijawab", key: key || "-", correct: Boolean(student) && student === key };
}

export function reviewTypeLabel(type) {
  const value = String(type || "").toUpperCase();
  return value === "TRYOUT" ? "Simulasi TKA" : value === "ASSIGNMENT" ? "Tugas Sekolah" : "Latihan Soal";
}
