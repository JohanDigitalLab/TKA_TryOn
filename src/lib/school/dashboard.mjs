import { assertSchoolMembership, schoolRpc } from "./rpc-contract.mjs";

// Reads only audited contracts. A stale generation must not start another read.
export async function loadSchoolDashboard(client, user, current) {
  if (!user.email_confirmed_at) throw new Error("Verifikasi email diperlukan untuk membuka dashboard sekolah.");
  const context = await schoolRpc(client, "school_portal_context");
  if (!current()) return null;
  const { data: profile, error } = await client.from("profiles")
    .select("full_name, account_type, school_id").eq("id", user.id).maybeSingle();
  if (!current()) return null;
  if (error) throw error;
  const result = { user, profile, context, school: null, students: [], topics: [] };
  if (profile?.account_type !== "SCHOOL" || !profile.school_id) return result;
  assertSchoolMembership(context, profile.school_id);
  const data = await schoolRpc(client, "get_school_students");
  if (!current()) return null;
  if (data.school.id !== profile.school_id) throw new Error("SCHOOL_SCOPE_MISMATCH: Sekolah respons tidak cocok dengan pemetaan akun.");
  const topics = await schoolRpc(client, "get_school_subject_topics");
  if (!current()) return null;
  return { ...result, school: data.school, students: data.students, topics };
}
