"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, Dumbbell } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { buildSubjectReview, levelMeta, mergeResultAttempts, resolveLevel } from "@/lib/m/student-data.mjs";
import useCompetencyLevels from "@/components/m/use-competency-levels";
import useStartExercise from "@/components/m/use-start-exercise";
import { Card, LevelChip, Notice, SectionTitle, Toast } from "@/components/m/ui";

function LineChart({ title, color, points, empty }) {
  const last = points.at(-1);
  const previous = points.at(-2);
  const delta = last && previous ? last.score - previous.score : null;
  const coords = points.map((point, index) => {
    const x = points.length === 1 ? 50 : 6 + (index / (points.length - 1)) * 88;
    const y = 36 - (Math.min(100, Math.max(0, point.score)) / 100) * 32;
    return { x, y, ...point };
  });
  return (
    <Card>
      <div className="flex items-center justify-between">
        <h3 className="m-chart-title text-xs font-extrabold" style={{ color }}>{title}</h3>
        <span className="text-[11px] text-slate-500">{points.length} sesi terakhir</span>
      </div>
      {points.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-3 text-xs text-slate-500">{empty}</p>
      ) : (
        <>
          <svg viewBox="0 0 100 40" role="img" aria-label={`${title}: ${points.map((p) => `${p.label} ${p.score}`).join(", ")}`} className="mt-2 h-24 w-full">
            {[4, 20, 36].map((y) => (
              <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="#e2e8f0" strokeWidth="0.4" />
            ))}
            {coords.length > 1 && (
              <polyline fill="none" stroke={color} strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round" points={coords.map((c) => `${c.x},${c.y}`).join(" ")} />
            )}
            {coords.map((c) => (
              <circle key={c.attemptId} cx={c.x} cy={c.y} r="1.6" fill={color} />
            ))}
          </svg>
          <div className="flex justify-between text-[10px] text-slate-500">
            {points.map((point) => (
              <span key={point.attemptId}>{point.label}</span>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span>
              Terakhir <b>{last.score}</b>
            </span>
            {delta !== null && (
              <span className={`rounded-lg px-2 py-0.5 font-bold ${delta >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
                {delta >= 0 ? "▲ +" : "▼ "}
                {delta}
              </span>
            )}
          </div>
        </>
      )}
    </Card>
  );
}

function ThemeCard({ theme, exercise }) {
  const { start, busyKey } = exercise;
  return (
    <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
      <header className="flex items-center justify-between bg-slate-100 px-3.5 py-2.5">
        <h3 className="text-sm font-extrabold">{theme.title}</h3>
        <span className="text-[11px] text-slate-500">{theme.topics.length} topik</span>
      </header>
      <ul>
        {theme.topics.map((topic) => {
          const pct = topic.answered > 0 ? Math.min(100, (topic.correct / topic.answered) * 100) : 0;
          const bar = { KUAT: "bg-emerald-500", CUKUP: "bg-amber-500", KURANG: "bg-rose-500" }[topic.level] || "bg-slate-300";
  return (
            <li key={topic.topic} className="space-y-1.5 border-t border-slate-100 px-3.5 py-2.5 first:border-t-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold">{topic.topic}</p>
                  <p className="text-[11px] text-slate-500">
                    {topic.answered > 0 ? `Dikerjakan ${topic.answered} · Benar ${topic.correct}` : "Belum dikerjakan"}
                  </p>
                </div>
                <span className="flex shrink-0 items-center gap-2">
                  <LevelChip level={topic.level} />
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => start(topic)}
                    aria-label={`Latihan Soal: ${theme.title}, ${topic.topic}`}
                    title="Latihan Soal"
                    className="grid size-9 place-items-center rounded-full bg-indigo-600 text-white disabled:opacity-60"
                  >
                    <Dumbbell size={16} aria-hidden="true" />
                  </button>
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100" aria-label={`Ketepatan ${Math.round(pct)}%`}>
                <div className={`h-full rounded-full ${bar}`} style={{ width: `${pct}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </article>
  );
}

function ReviewContent() {
  const subject = useSearchParams().get("subject") || "";
  const [state, setState] = useState({ loading: true, payload: null, error: "" });
  const [subjectHintDismissed, setSubjectHintDismissed] = useState(false);
  const exercise = useStartExercise();
  const { notice, dismiss } = exercise;

  useEffect(() => {
    let active = true;
    async function load() {
      // get_student_results_v2(p_user_id, p_subject, p_limit): p_limit = maksimal attempt
      // terbaru PER bucket PER mata pelajaran (default fungsi 5). Karena p_subject sudah
      // membatasi satu mapel, tiap bucket (tryouts/exercises/gamifications) berisi 5 terbaru.
      const { data, error } = await supabase.rpc("get_student_results_v2", {
        p_subject: subject || null,
        p_limit: 5,
      });
      if (!active) return;
      if (error) setState({ loading: false, payload: null, error: error.message || "Review belum berhasil dimuat." });
      else {
        // v2 tidak lagi mengirim attempts datar: gabungkan tiga bucket menjadi attempts,
        // dan gunakan subject_label dari competency sebagai nama mapel bila subjects kosong.
        setState({
          loading: false,
          payload: data
            ? {
                ...data,
                attempts: mergeResultAttempts(data),
                subjects: Array.isArray(data.subjects) ? data.subjects : [],
                competency: Array.isArray(data.competency) ? data.competency : [],
              }
            : {},
          error: "",
        });
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [subject]);

  const review = useMemo(
    () => (state.payload && subject ? buildSubjectReview(state.payload, subject) : null),
    [state.payload, subject],
  );

  const reviewScores = useMemo(() => [review?.score ?? null], [review]);
  const levels = useCompetencyLevels(reviewScores);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link href="/m/beranda" className="flex min-h-11 items-center gap-1 text-sm font-bold text-indigo-600 dark:text-white">
          <ChevronLeft size={18} aria-hidden="true" />
          {review?.name || "Review"}
        </Link>
        {review && (
          <span className="text-xs text-slate-500">
            Skor {review.score ?? "—"} / 100 · {levelMeta(resolveLevel(levels[review.score], review.level)).label}
          </span>
        )}
      </div>
      {state.loading && <p role="status" className="py-8 text-center text-sm text-slate-500">Memuat review…</p>}
      {state.error && (
        <Toast tone="error" onDismiss={() => setState((current) => ({ ...current, error: "" }))}>
          {state.error}
        </Toast>
      )}
      {!state.loading && !state.error && !review && !subjectHintDismissed && (
        <Toast tone="warn" onDismiss={() => setSubjectHintDismissed(true)}>
          Mata pelajaran tidak ditemukan.
        </Toast>
      )}
      {review && (
        <>
          <LineChart title="Skor Simulasi TKA" color="#7C3AED" points={review.tryout} empty="Belum ada simulasi selesai pada mata pelajaran ini." />
          <LineChart title="Skor Latihan Soal & Tugas Sekolah" color="#2563EB" points={review.exam} empty="Belum ada latihan atau tugas selesai pada mata pelajaran ini." />
          <SectionTitle>Kompetensi per Tema</SectionTitle>
          {review.themes.length === 0 ? (
            <Notice tone="info">Kompetensi belum tersedia. Selesaikan latihan atau simulasi terlebih dahulu.</Notice>
          ) : (
            review.themes.map((theme) => <ThemeCard key={theme.title} theme={theme} exercise={exercise} />)
          )}
          {notice && (
            <Toast tone={notice.tone === "error" ? "error" : "warn"} onDismiss={dismiss}>
              {notice.text}{" "}
              {notice.href && (
                <Link href={notice.href} className="font-bold underline">
                  {notice.label || "Lanjutkan"}
                </Link>
              )}
            </Toast>
          )}
        </>
      )}
    </div>
  );
}

export default function MobileReview() {
  return (
    <Suspense fallback={<p role="status" className="py-8 text-center text-sm text-slate-500">Memuat review…</p>}>
      <ReviewContent />
    </Suspense>
  );
}
