const attemptIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const allowedTypes = new Set(["TRYOUT", "EXERCISE", "ASSIGNMENT"]);

// Never trust a legacy start/specific-resume response based on attempt_type alone.
// The canonical dispatcher checks private game links, including legacy CBT tags.
// Missing RPC, denied access, or malformed responses must fail closed: no fallback.
export async function requireSafeCbtSession(client, candidate) {
  if (!attemptIdPattern.test(candidate?.attempt_id || "")) {
    throw new Error("Sesi ujian tidak valid. Mulai kembali dari halaman asalnya.");
  }
  const { data, error } = await client.rpc("resume_exam_attempt", {
    p_attempt_id: candidate.attempt_id,
  });
  if (error) {
    throw new Error("Sesi belum dapat diverifikasi sebagai sesi CBT yang aman. Buka kembali game jika masih aktif, atau hubungi pengelola untuk memeriksa RPC sesi.", { cause: error });
  }
  if (data?.attempt_id !== candidate.attempt_id || !allowedTypes.has(data?.attempt_type)
      || !Array.isArray(data.questions) || data.questions.length === 0) {
    throw new Error("Server tidak mengembalikan sesi CBT yang valid. Buka sesi melalui halaman asalnya.");
  }
  return { ...data, resumed: candidate.resumed };
}
