"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { MAX_EXITS, parseGuardState, registerExit } from "@/lib/m/cbt.mjs";
import { logExit, flushExamEvents } from "@/lib/m/exam-events";
import { onAppActiveChange } from "@/lib/m/native";

const key = (attemptId) => `m-exam-guard:${attemptId}`;

function readState(attemptId) {
  try {
    return parseGuardState(localStorage.getItem(key(attemptId)));
  } catch {
    return { exits: 0, locked: false };
  }
}

function writeState(attemptId, state) {
  try {
    localStorage.setItem(key(attemptId), JSON.stringify(state));
  } catch {
    // Best-effort; penghitung memori tetap berjalan pada sesi ini.
  }
}

/**
 * Mode ujian Ringan: hitung keluar-aplikasi (app ke latar). Keluar ke-MAX_EXITS mengunci sesi.
 * Hitungan disimpan lokal per attempt agar tidak bisa direset dengan menutup app, dan setiap
 * kejadian dikirim ke server (antrean lokal bila offline).
 */
export default function useExamGuard({ attemptId, active, getQuestionNumber, onLock }) {
  const [exits, setExits] = useState(0);
  const [warning, setWarning] = useState(false);
  const lastLeave = useRef(0);
  const stateRef = useRef({ exits: 0, locked: false });
  const callbacks = useRef({ getQuestionNumber, onLock });

  useEffect(() => {
    callbacks.current = { getQuestionNumber, onLock };
  }, [getQuestionNumber, onLock]);

  /** Muat hitungan tersimpan (dipanggil setelah attempt dimuat). Mengembalikan state tersimpan. */
  const sync = useCallback((id) => {
    const saved = readState(id);
    stateRef.current = saved;
    setExits(saved.exits);
    return saved;
  }, []);

  const leave = useCallback(() => {
    const now = Date.now();
    if (now - lastLeave.current < 1500) return; // visibilitychange + appStateChange bisa terpicu bersamaan
    lastLeave.current = now;
    const next = registerExit(stateRef.current);
    stateRef.current = next;
    writeState(attemptId, next);
    setExits(next.exits);
    setWarning(true);
    void logExit(supabase, {
      attemptId,
      exitNumber: next.exits,
      questionNumber: callbacks.current.getQuestionNumber?.() ?? null,
      locked: next.locked,
    });
    if (next.locked) callbacks.current.onLock?.();
  }, [attemptId]);

  useEffect(() => {
    if (!active || !attemptId) return undefined;
    const onVisibility = () => {
      if (document.hidden) leave();
      else void flushExamEvents(supabase);
    };
    document.addEventListener("visibilitychange", onVisibility);
    let removeNative = () => {};
    let cancelled = false;
    onAppActiveChange((isActive) => {
      if (!isActive) leave();
    }).then((remove) => {
      if (cancelled) remove();
      else removeNative = remove;
    });
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      removeNative();
    };
  }, [active, attemptId, leave]);

  return { exits, maxExits: MAX_EXITS, warning, dismissWarning: () => setWarning(false), sync };
}
