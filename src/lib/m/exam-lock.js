import { isMissingRpc, mergeLockResult } from "./cbt.mjs";

/**
 * Kunci sesi Simulasi di server: menilai jawaban tersimpan lalu menandai attempt EXPIRED.
 * Mengembalikan hasil (skor dll.) atau null bila RPC belum terpasang (pemanggil memakai submit biasa).
 */
export async function lockOnServer(supabase, attemptId) {
  const { data, error } = await supabase.rpc("lock_exam_attempt", { p_attempt_id: attemptId });
  if (error) {
    if (isMissingRpc(error)) return null;
    throw error;
  }
  if (data?.score !== undefined && data?.score !== null) return data;
  const review = await supabase.rpc("get_exam_attempt_review", { p_attempt_id: attemptId });
  return mergeLockResult(data, review.error ? null : review.data);
}
