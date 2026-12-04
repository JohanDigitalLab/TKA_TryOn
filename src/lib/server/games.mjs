import { gameById, unavailableGame } from "../student/games.mjs";
import { jsonResponse } from "./http.mjs";

// Status-only endpoint. Deliberately no RPC, cookie bridge, mutation or injectable gameplay backend.
export function createGameHandlers({ getBearerToken, getUser }, game) {
  if (!gameById(game)) throw new Error("Unknown game");
  async function handle(request) {
    try {
      const token = getBearerToken(request);
      if (!token) return jsonResponse({ error: "Silakan login kembali." }, 401);
      const identity = await getUser(token);
      if (!identity?.user?.id || !identity.supabase) return jsonResponse({ error: "Sesi tidak valid." }, 401);
      // Explicit server-derived scope; no identity, role or account fields from body/query.
      const { data: profile, error } = await identity.supabase.from("profiles")
        .select("id,account_type,account_status").eq("id", identity.user.id).maybeSingle();
      if (error) return jsonResponse({ error: "Status akun belum dapat diverifikasi. Coba lagi atau hubungi administrator." }, 503);
      if (!profile || profile.id !== identity.user.id || profile.account_status !== "active" || String(profile.account_type).trim().toUpperCase() !== "STUDENT") return jsonResponse({ error: "Game memerlukan akun siswa aktif." }, 403);
      // Do not parse or forward POST input: every mutation remains unavailable, including bootstrap/settings.
      return jsonResponse(unavailableGame(game), request.method === "GET" ? 200 : 503);
    } catch {
      return jsonResponse({ error: "Verifikasi layanan gagal. Coba lagi atau hubungi administrator; gameplay tetap diblokir." }, 503);
    }
  }
  return { GET: handle, POST: handle };
}
