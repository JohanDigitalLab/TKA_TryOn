"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { startDeepeningExercise } from "@/lib/student/deepening.mjs";
import { getSubjectSessionError } from "@/lib/student/subject-session";
import { toMobileExamHref } from "@/lib/m/cbt.mjs";

/** Mulai latihan topik (RPC start_student_exercise) dengan penguncian klik ganda dan pesan konflik sesi. */
export default function useStartExercise() {
  const router = useRouter();
  const [busyKey, setBusyKey] = useState(null);
  const [notice, setNotice] = useState(null);
  const lock = useRef(false);

  // Pesan (mis. "Masih ada latihan pada mata pelajaran ini") hanya berlaku sementara; hapus saat halaman disembunyikan/ditutup.
  useEffect(() => () => setNotice(null), []);

  async function start(item) {
    if (lock.current) return;
    lock.current = true;
    setBusyKey(`${item.subject}|${item.theme}|${item.topic}`);
    setNotice(null);
    try {
      const result = await startDeepeningExercise(supabase, item);
      if (result.conflict) {
        setNotice({ tone: "warn", text: result.conflict.message, href: toMobileExamHref(result.conflict.href), label: result.conflict.label });
      } else {
        router.push(toMobileExamHref(result.href));
      }
    } catch (error) {
      setNotice({ tone: "error", text: getSubjectSessionError(error, "Latihan belum berhasil dimulai.") });
    } finally {
      lock.current = false;
      setBusyKey(null);
    }
  }

  const dismiss = useCallback(() => setNotice(null), []);

  return { start, busyKey, notice, dismiss };
}
