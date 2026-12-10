// Cache RAM kecil untuk pre-load data halaman /m dari Beranda (stale-while-revalidate).
// In-memory saja: cukup selama sesi SPA/Capacitor hidup; halaman tujuan tetap revalidasi ke server.
const store = new Map();

export const PRELOAD_KEYS = {
  aktivitasResults: "m-aktivitas:results",
  riwayatHistory: "m-riwayat:history",
};

const DEFAULT_MAX_AGE_MS = 5 * 60_000;

export function setPreload(key, value) {
  if (value === null || value === undefined) return;
  store.set(key, { value, at: Date.now() });
}

/** Nilai cache bila masih segar; null bila belum ada atau sudah kedaluwarsa. */
export function getPreload(key, maxAgeMs = DEFAULT_MAX_AGE_MS) {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > maxAgeMs) {
    store.delete(key);
    return null;
  }
  return entry.value;
}

export function clearPreload(key) {
  if (key === undefined) store.clear();
  else store.delete(key);
}
