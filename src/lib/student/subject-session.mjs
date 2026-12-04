// Selectively reconciled from b86823f:src/lib/student/subject-session.js.
// Legacy summaries do not prove absence of schedule scope: never auto-resume.
export function getSubjectSessionConflict(data) {
  if (data?.status !== "SUBJECT_SESSION_ACTIVE") return null;
  const session = data.existing_session;
  if (data.reason === "GAME_SESSION_ACTIVE") return { message: "Masih ada sesi game aktif. Buka game asal dan selesaikan sesi tersebut; progres tidak perlu dihapus.", href: null };
  const schedule = session?.schedule_id;
  const validSchedule = typeof schedule === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(schedule);
  return {
    message: "Masih ada sesi mata pelajaran yang belum selesai. Lanjutkan dari Agenda sekolah, Tugas sekolah, atau Hasil dan Evaluasi sesuai sesi asal. Jika tidak ditemukan, minta pengelola memeriksa kontrak ringkasan tanpa menghapus progres.",
    href: session?.can_resume === true && validSchedule ? `/student/challenge?scheduledId=${encodeURIComponent(schedule)}` : null,
  };
}
export function getSubjectSessionError(error, fallback) {
  if (/Finish or resume (?:the )?existing subject session/i.test(error?.message || "")) return "Masih ada sesi aktif. Buka Agenda sekolah, Tugas sekolah, Hasil dan Evaluasi, atau game asal. Minta pengelola memeriksa kontrak konflik jika sesi tidak ditemukan; jangan hapus progres.";
  return error?.message || fallback;
}
