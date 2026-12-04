import { gameStatusResponse, unavailableGame } from "./games.mjs";

// Auth changes invalidate pending results, even when the same account refreshes its token.
// Supabase work is scheduled outside the auth callback to avoid its auth lock.
export function watchGameStatus({ client, game, publish, fetcher = fetch, timeoutMs = 10000 }) {
  let active = true;
  let generation = 0;
  let timer;
  let controller;
  function check() {
    if (!active) return;
    const version = ++generation;
    clearTimeout(timer);
    controller?.abort();
    publish({ state: "checking", playable: false });
    timer = setTimeout(async () => {
      const current = () => active && version === generation;
      controller = new AbortController();
      const local = controller;
      let timeout;
      try {
        const deadline = new Promise((_, reject) => {
          timeout = setTimeout(() => {
            local.abort();
            reject(Object.assign(new Error("timeout"), { name: "AbortError" }));
          }, timeoutMs);
        });
        const operation = async () => {
          const { data, error } = await client.auth.getSession();
          if (!current() || local.signal.aborted) return null;
          if (error || !data?.session?.access_token) throw new Error("Sesi berakhir. Silakan login kembali.");
          const response = await fetcher(`/api/${game}`, { cache: "no-store", signal: local.signal, headers: { Authorization: `Bearer ${data.session.access_token}` } });
          const body = await response.json();
          if (!response.ok) throw new Error("Status akun atau layanan belum dapat diverifikasi. Coba lagi atau hubungi administrator.");
          return gameStatusResponse(body, game);
        };
        const result = await Promise.race([operation(), deadline]);
        if (current() && result) publish(result);
      } catch (error) {
        if (current()) publish({ ...unavailableGame(game), state: "error", message: error?.name === "AbortError" ? "Verifikasi status melewati batas waktu. Coba lagi; gameplay tetap diblokir." : "Status akun atau layanan belum dapat diverifikasi. Coba lagi atau login kembali; gameplay tetap diblokir." });
      } finally { clearTimeout(timeout); }
    }, 0);
  }
  const { data: { subscription } } = client.auth.onAuthStateChange(check);
  check();
  return () => { active = false; generation++; clearTimeout(timer); controller?.abort(); subscription.unsubscribe(); };
}
