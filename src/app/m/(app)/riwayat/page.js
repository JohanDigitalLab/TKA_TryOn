"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { filterCompletedHistoryRows, getHistoryTypeLabel } from "@/lib/student/history.mjs";
import { groupHistoryByDay } from "@/lib/m/student-data.mjs";
import { PRELOAD_KEYS, getPreload, loadCached } from "@/lib/m/preload.mjs";
import { Card, Notice } from "@/components/m/ui";

const FILTERS = [
  { id: "all", label: "Semua", match: () => true },
  { id: "tryout", label: "Simulasi", match: (row) => row.attempt_type === "TRYOUT" },
  { id: "exercise", label: "Latihan", match: (row) => !["TRYOUT", "ASSIGNMENT", "GAMIFICATION"].includes(row.attempt_type) },
  { id: "assignment", label: "Tugas", match: (row) => row.attempt_type === "ASSIGNMENT" },
  { id: "game", label: "Game", match: (row) => row.attempt_type === "GAMIFICATION" },
];

const ICONS = { TRYOUT: "⏱️", ASSIGNMENT: "📝", GAMIFICATION: "🎮" };

function HistorySkeleton() {
  return (
    <div role="status" aria-label="Memuat riwayat" className="space-y-2">
      <div className="h-3 w-20 animate-pulse rounded bg-slate-200" />
      <div className="h-36 animate-pulse rounded-3xl bg-slate-100" />
    </div>
  );
}

// Pengelompokan "Hari ini"/"Kemarin" membaca waktu sekarang, jadi komponen ini harus berada di dalam <Suspense> induknya.
function HistoryList({ rows, loading, error }) {
  const groups = useMemo(() => groupHistoryByDay(rows), [rows]);
  if (loading) return <HistorySkeleton />;
  if (error) return <Notice tone="error">{error}</Notice>;
  if (groups.length === 0) return <Notice tone="info">Belum ada riwayat.</Notice>;
  return groups.map((group) => (
    <section key={group.key} className="space-y-2" aria-label={group.title}>
      <h2 className="text-xs font-bold text-slate-500">{group.title}</h2>
      <Card className="divide-y divide-slate-100 !px-3.5 !py-1">
        {group.rows.map((row) => (
          <Link
            key={row.attempt_id}
            href={`/m/pembahasan?attemptId=${encodeURIComponent(row.attempt_id)}`}
            className="flex items-center gap-3 py-2.5 active:bg-slate-50"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-indigo-100 text-lg" aria-hidden="true">
              {ICONS[row.attempt_type] || "✏️"}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">
                {getHistoryTypeLabel(row)}
                {row.subject_name ? ` · ${row.subject_name}` : ""}
              </p>
              <p className="text-[11px] text-slate-500">
                {new Date(row.submitted_at || row.started_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
            {row.score !== null && row.score !== undefined && (
              <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-extrabold">{row.score}</span>
            )}
          </Link>
        ))}
      </Card>
    </section>
  ));
}

export default function MobileHistory() {
  // Riwayat dibatasi 500 entri terakhir; pre-load Beranda dipakai dulu sambil revalidasi.
  const [state, setState] = useState(() => {
    const cached = getPreload(PRELOAD_KEYS.riwayatHistory);
    return { loading: cached === null, rows: cached ? filterCompletedHistoryRows(cached).slice(0, 500) : [], error: "" };
  });
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    let active = true;
    async function load() {
      // Cache/permintaan Beranda dipakai bersama agar riwayat tampil tanpa menunggu RPC ulang.
      const { data, error } = await loadCached(PRELOAD_KEYS.riwayatHistory, () =>
        supabase.rpc("get_student_history", { p_limit: 500 }),
      );
      if (!active) return;
      if (error) setState((current) => (current.rows.length ? { ...current, error: "" } : { loading: false, rows: [], error: error.message || "Riwayat belum berhasil dimuat." }));
      else setState({ loading: false, rows: filterCompletedHistoryRows(data).slice(0, 500), error: "" });
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const rows = useMemo(() => {
    const current = FILTERS.find((item) => item.id === filter) || FILTERS[0];
    return state.rows.filter(current.match);
  }, [state.rows, filter]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold">Riwayat Aktivitas</h1>
      <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Filter riwayat">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={filter === item.id}
            onClick={() => setFilter(item.id)}
            className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold ${filter === item.id ? "bg-indigo-600 text-white" : "bg-indigo-100 text-indigo-700"}`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <Suspense fallback={<HistorySkeleton />}>
        <HistoryList rows={rows} loading={state.loading} error={state.error} />
      </Suspense>
    </div>
  );
}
