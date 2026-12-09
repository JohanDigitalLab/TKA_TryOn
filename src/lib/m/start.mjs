// Logika murni layar mulai Simulasi/Latihan mobile.

export const EXERCISE_COUNTS = [10, 20, 30];

export function durationLabel(minutes) {
  const total = Number(minutes);
  if (!Number.isFinite(total) || total <= 0) return "—";
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours === 0) return `${rest} menit`;
  return rest === 0 ? `${hours} jam` : `${hours} jam ${rest} menit`;
}

/** Ringkasan konfigurasi TKA satu mapel (dari get_student_subjects). */
export function tryoutSummary(subject) {
  const configuration = subject?.configuration;
  const questionCount = Number(configuration?.total_questions || 0);
  const duration = Number(configuration?.duration_minutes || 0);
  const code = configuration?.tka_code || "";
  return {
    questionCount,
    duration,
    durationText: configuration ? durationLabel(duration) : "—",
    tkaCode: code,
    ready: Boolean(subject && configuration && code && questionCount > 0 && duration > 0),
  };
}

export function isValidQuestionCount(value) {
  return Number.isInteger(value) && value > 0 && value <= 100;
}

/** Argumen RPC start_student_exercise. */
export function exerciseArgs(subjectCode, questionCount) {
  if (!subjectCode) throw new Error("Pilih mata pelajaran.");
  if (!isValidQuestionCount(questionCount)) throw new Error("Jumlah soal tidak valid.");
  return { p_subject_code: subjectCode, p_question_count: questionCount };
}
