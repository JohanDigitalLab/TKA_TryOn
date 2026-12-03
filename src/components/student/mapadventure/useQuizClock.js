"use client";

import { useEffect, useRef, useState } from "react";
import { questionSecondsLeft } from "@/lib/student/mapadventure-client";

export default function useQuizClock(session, run, busy) {
  const timed = session.stage === "sidequest" && !!session.deadline_at;
  const [seconds, setSeconds] = useState(() => timed ? questionSecondsLeft(session) ?? 0 : null);
  const sent = useRef(false);
  useEffect(() => {
    if (!timed) return;
    const received = session.clock_received_at ?? performance.now();
    const tick = () => setSeconds(questionSecondsLeft(session, performance.now() - received) ?? 0);
    tick();
    const interval = setInterval(tick, 250);
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(interval); window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [session, timed]);
  useEffect(() => {
    if (!timed || seconds !== 0 || session.feedback || busy || sent.current) return;
    // One automatic dispatch per mounted slot, including StrictMode effect replay.
    sent.current = true;
    void run("timeout", { attempt_id: session.attempt_id, question_id: session.question.id });
  }, [timed, seconds, session, busy, run]);
  const totalSeconds = Math.max(1, Math.ceil(Number(session.total_seconds) || Number(session.question?.estimate_minutes) * 60 || 120));
  return { timed, seconds: timed ? seconds : null, totalSeconds, percent: Math.max(0, Math.min(100, (seconds ?? 0) / totalSeconds * 100)) };
}
