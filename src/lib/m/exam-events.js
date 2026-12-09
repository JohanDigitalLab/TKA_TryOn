import { buildExitEvent } from "./cbt.mjs";

const QUEUE_KEY = "m-exam-events";

function readQueue() {
  try {
    const parsed = JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeQueue(queue) {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue.slice(-100)));
  } catch {
    // Penyimpanan penuh/tidak tersedia: log hanya best-effort.
  }
}

/** Kirim antrean log ke server; yang gagal tetap disimpan untuk percobaan berikutnya. */
export async function flushExamEvents(supabase) {
  const queue = readQueue();
  if (!queue.length) return;
  const remaining = [];
  for (const event of queue) {
    try {
      const { error } = await supabase.rpc("log_exam_event", event);
      // Kegagalan otorisasi/validasi permanen tidak diulang; kegagalan jaringan/RPC belum terpasang diulang.
      if (error && !/42501|22023/.test(String(error.code || ""))) remaining.push(event);
    } catch {
      remaining.push(event);
    }
  }
  writeQueue(remaining);
}

/** Catat keluar-aplikasi: masuk antrean lokal dulu, lalu dikirim. */
export async function logExit(supabase, details) {
  writeQueue([...readQueue(), buildExitEvent(details)]);
  await flushExamEvents(supabase);
}
