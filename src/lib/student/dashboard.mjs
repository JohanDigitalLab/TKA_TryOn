import { studentHistoryRequest, normalizeStudentHistory } from "./rpc-contract.mjs";

export const DASHBOARD_PROFILE_COLUMNS = "account_type, is_managed, is_subscribed, full_name, education_level, profile_completed";
const types = new Set(["TRYOUT", "EXERCISE", "ASSIGNMENT"]);
export function studentContext(profile) {
  return {
    missing: !profile,
    student: String(profile?.account_type || "").toUpperCase() === "STUDENT",
    managed: profile?.is_managed === true,
    showPlans: profile?.is_subscribed === false,
    canEditProfile: String(profile?.account_type || "").toUpperCase() === "STUDENT" && profile?.is_managed === false,
  };
}

// Deliberately project summary fields: dashboard never needs question/review keys.
export function dashboardHistory(data) {
  return normalizeStudentHistory(data).map(row => ({
    attempt_id: row.attempt_id, started_at: row.started_at, submitted_at: row.submitted_at,
    attempt_type: row.attempt_type, subject_name: row.subject_name, score: row.score,
    status: row.status, total_questions: row.total_questions, correct_answers: row.correct_answers,
  }));
}
export function activeAttemptSummaries(data) {
  if (!Array.isArray(data)) throw new Error("Respons sesi aktif tidak valid.");
  return data.map(row => {
    if (!row || typeof row.attempt_id !== "string" || !row.attempt_id) throw new Error("Identitas sesi aktif tidak valid.");
    const scheduleId = row.schedule_id ?? row.scheduled_tryout_id ?? null;
    return {
      attempt_id: row.attempt_id, attempt_type: row.attempt_type,
      subject_name: row.subject_name ?? row.subject ?? "Mata pelajaran",
      deadline_at: row.deadline_at ?? null, schedule_id: scheduleId,
      // Known schedules return through Agenda's capability/membership-checked start.
      href: scheduleId ? `/student/challenge?scheduledId=${encodeURIComponent(scheduleId)}`
        : types.has(row.attempt_type) ? `/student/challenge?attemptId=${encodeURIComponent(row.attempt_id)}` : null,
    };
  });
}
export async function loadDashboardHistory(client, all = false) {
  const request = studentHistoryRequest({ dashboard: true, limit: all ? 0 : 5 });
  const { data, error } = await client.rpc(request.name, request.args);
  if (error) throw error;
  return dashboardHistory(data);
}
export async function loadStudentDashboard(client, user) {
  const { data: profile, error } = await client.from("profiles").select(DASHBOARD_PROFILE_COLUMNS).eq("id", user.id).maybeSingle();
  if (error) throw error;
  const context = studentContext(profile);
  if (!context.student) return { profile, context, activeAttempts: [], history: [], errors: [] };
  // Independent failures must not hide saved progress, school links or subscription UI.
  const results = await Promise.allSettled([
    client.rpc("get_student_active_attempts").then(({ data, error }) => { if (error) throw error; return activeAttemptSummaries(data); }),
    loadDashboardHistory(client),
  ]);
  return { profile, context,
    activeAttempts: results[0].status === "fulfilled" ? results[0].value : [],
    history: results[1].status === "fulfilled" ? results[1].value : [],
    errors: results.flatMap((result, index) => result.status === "rejected" ? [`${index ? "Riwayat" : "Sesi aktif"}: ${result.reason.message || "belum tersedia"}`] : []),
  };
}
