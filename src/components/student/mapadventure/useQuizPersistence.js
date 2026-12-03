"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Only exact payload confirmation can release navigation. A reconciliation response
// containing an older server draft is not acknowledgement of the latest local edit.
export function sameAnswer(left, right) {
  const normalize = value => JSON.stringify({
    options: [...(value?.option_codes || [])].sort(),
    categories: Object.entries(value?.category_answers || {}).sort(([a], [b]) => a.localeCompare(b)),
  });
  return normalize(left) === normalize(right);
}

export default function useQuizPersistence({ session, run, readOnly }) {
  const [draft, setDraft] = useState(() => session.answer_payload || {});
  const [status, setStatus] = useState("");
  const [unsaved, setUnsaved] = useState(false);
  const [navigating, setNavigating] = useState(false);
  const navigationLock = useRef(false);
  const pending = useRef(null), flight = useRef(null), active = useRef(false);
  const retry = useRef(null), failures = useRef(0);
  const latest = useRef({ session, run, readOnly });
  useEffect(() => { latest.current = { session, run, readOnly }; }, [session, run, readOnly]);
  const flush = useCallback(async function savePending() {
    clearTimeout(retry.current);
    if (flight.current) return flight.current;
    if (!pending.current) return true;
    if (latest.current.readOnly) {
      const { session: current, run: request } = latest.current;
      const saved = await request("bootstrap", { attempt_id: current.attempt_id });
      if (!active.current) return false;
      if (saved?.session?.attempt_id === current.attempt_id && saved.session.question?.id === current.question.id && saved.session.feedback) {
        pending.current = null; setUnsaved(false);
        setStatus("Waktu habis sebelum perubahan terakhir tersimpan. Hanya jawaban terkonfirmasi di server yang digunakan.");
        return true;
      }
      return false;
    }
    const work = async () => {
      while (active.current && pending.current && !latest.current.readOnly) {
        const value = pending.current;
        const { session: current, run: request } = latest.current;
        let saved = null;
        try { saved = await request("answer", { attempt_id: current.attempt_id, question_id: current.question.id, answer_payload: value }); } catch { /* Retain draft and retry below. */ }
        if (!active.current) return false;
        if (saved?.session?.attempt_id === current.attempt_id && saved.session.question?.id === current.question.id && sameAnswer(saved.session.answer_payload, value)) {
          failures.current = 0;
          if (pending.current === value) { pending.current = null; setUnsaved(false); setStatus(""); }
        } else {
          setStatus("Jawaban belum tersimpan. Koneksi akan dicoba kembali otomatis; jangan tutup halaman.");
          const delay = Math.min(30000, 1000 * 2 ** Math.min(failures.current++, 5));
          retry.current = setTimeout(() => { void savePending(); }, delay);
          return false;
        }
      }
      return !pending.current;
    };
    flight.current = work();
    try { return await flight.current; } finally { flight.current = null; }
  }, []);
  useEffect(() => {
    active.current = true;
    const recover = () => { if (pending.current) void flush(); };
    const warn = event => { if (pending.current) { event.preventDefault(); event.returnValue = ""; } };
    window.addEventListener("beforeunload", warn);
    window.addEventListener("online", recover);
    window.addEventListener("focus", recover);
    return () => {
      active.current = false; clearTimeout(retry.current);
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("online", recover);
      window.removeEventListener("focus", recover);
    };
  }, [flush]);
  function changeDraft(value) {
    if (latest.current.readOnly || navigationLock.current) return;
    // The transient "Menyimpan jawaban…" notice is intentionally not shown; only
    // failures (and the expired-time reconciliation) surface status text.
    pending.current = value; setDraft(value); setUnsaved(true);
    void flush();
  }
  async function navigate(action, payload) {
    if (navigationLock.current) return null;
    navigationLock.current = true; setNavigating(true);
    try {
      if (await flush()) return await latest.current.run(action, payload);
      return null;
    } finally {
      navigationLock.current = false;
      if (active.current) setNavigating(false);
    }
  }
  return { draft, status, unsaved, navigating, changeDraft, navigate };
}
