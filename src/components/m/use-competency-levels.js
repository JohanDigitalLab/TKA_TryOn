"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { distinctScores } from "@/lib/m/student-data.mjs";

/**
 * Label level kompetensi dari RPC get_competency_level(p_score) (sumber kebenaran di database).
 * Mengembalikan peta { skor: "KUAT" | "CUKUP" | "KURANG" | "NA" }; selama belum tersedia/gagal,
 * pemanggil memakai level lokal sebagai cadangan (resolveLevel).
 */
export default function useCompetencyLevels(scores) {
  const [levels, setLevels] = useState({});
  const key = useMemo(() => distinctScores(scores).join(","), [scores]);

  useEffect(() => {
    if (!key) return undefined;
    let active = true;
    const list = key.split(",").map(Number);
    Promise.all(
      list.map(async (score) => {
        try {
          const { data, error } = await supabase.rpc("get_competency_level", { p_score: score });
          return [score, error ? null : data];
        } catch {
          return [score, null];
        }
      }),
    ).then((entries) => {
      if (active) setLevels(Object.fromEntries(entries.filter(([, value]) => value)));
    });
    return () => {
      active = false;
    };
  }, [key]);

  return levels;
}
