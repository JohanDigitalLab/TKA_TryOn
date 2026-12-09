"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { getSubjectSessionConflict, getSubjectSessionError } from "@/lib/student/subject-session";
import { toMobileExamHref } from "@/lib/m/cbt.mjs";
import { EXERCISE_COUNTS, exerciseArgs, tryoutSummary } from "@/lib/m/start.mjs";
import AccessGate from "@/components/m/access-gate";
import { Card, Notice } from "@/components/m/ui";

const COPY = {
  simulasi: { title: "Simulasi TKA", cta: "Mulai Simulasi", busy: "Menyiapkan sesi…", fallback: "Gagal memulai simulasi. Silakan coba kembali." },
  latihan: { title: "Latihan Soal", cta: "Mulai Latihan", busy: "Menyiapkan latihan…", fallback: "Latihan gagal dimulai." },
};

function StartForm({ mode }) {
  const router = useRouter();
  const copy = COPY[mode];
  const [subjects, setSubjects] = useState({ loading: true, rows: [], error: "" });
  const [selected, setSelected] = useState(null);
  const [count, setCount] = useState(20);
  const [starting, setStarting] = useState(false);
  const [message, setMessage] = useState("");
  const [conflict, setConflict] = useState(null);
  const lock = useRef(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data, error } = await supabase.rpc("get_student_subjects");
      if (!active) return;
      if (error) setSubjects({ loading: false, rows: [], error: error.message || "Gagal memuat mata pelajaran." });
      else setSubjects({ loading: false, rows: Array.isArray(data) ? data : [], error: "" });
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const subject = subjects.rows.find((item) => item.subject_code === selected);
  const summary = tryoutSummary(subject);
  const ready = mode === "simulasi" ? summary.ready : Boolean(subject);

  async function start() {
    if (lock.current || !ready) return;
    lock.current = true;
    setStarting(true);
    setMessage("");
    setConflict(null);
    try {
      const { data, error } =
        mode === "simulasi"
          ? await supabase.rpc("start_tka_tryout", { p_tka_code: summary.tkaCode })
          : await supabase.rpc("start_student_exercise", exerciseArgs(subject.subject_code, count));
      if (error) throw error;
      const found = getSubjectSessionConflict(data);
      if (found) {
        setConflict({ ...found, href: toMobileExamHref(found.href) });
        return;
      }
      if (!data?.attempt_id) throw new Error(mode === "simulasi" ? "Server tidak mengembalikan sesi tryout." : "Sesi latihan tidak tersedia.");
      router.push(`/m/ujian?attemptId=${encodeURIComponent(data.attempt_id)}`);
    } catch (caught) {
      setMessage(getSubjectSessionError(caught, copy.fallback));
    } finally {
      lock.current = false;
      setStarting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-extrabold">Mata pelajaran</p>
        <p className="text-xs text-slate-500">Pilih satu mata pelajaran.</p>
      </div>
      {subjects.loading && <p role="status" className="text-sm text-slate-500">Memuat mata pelajaran…</p>}
      {subjects.error && <Notice tone="error">{subjects.error}</Notice>}
      {!subjects.loading && !subjects.error && subjects.rows.length === 0 && <Notice tone="warn">Data mata pelajaran belum diterima.</Notice>}
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Mata pelajaran">
        {subjects.rows.map((item) => (
          <button
            key={item.subject_code}
            type="button"
            role="radio"
            aria-checked={selected === item.subject_code}
            onClick={() => {
              setSelected(item.subject_code);
              setMessage("");
              setConflict(null);
            }}
            className={`min-h-10 rounded-xl px-3.5 text-sm font-bold ${selected === item.subject_code ? "bg-indigo-600 text-white" : "bg-indigo-100 text-indigo-700"}`}
          >
            {item.name}
          </button>
        ))}
      </div>

      {mode === "latihan" && (
        <div className="space-y-2">
          <p className="text-sm font-extrabold">Jumlah soal</p>
          <div className="flex gap-2" role="radiogroup" aria-label="Jumlah soal">
            {EXERCISE_COUNTS.map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={count === value}
                onClick={() => setCount(value)}
                className={`min-h-10 min-w-14 rounded-xl px-3.5 text-sm font-bold ${count === value ? "bg-indigo-600 text-white" : "bg-indigo-100 text-indigo-700"}`}
              >
                {value}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-500">Soal dipilih adaptif berdasarkan kompetensimu. Tanpa batas waktu.</p>
        </div>
      )}

      {mode === "simulasi" && (
        <>
          <Card>
            <p className="text-xs font-bold text-slate-500">Ringkasan</p>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center">
              <div><p className="text-[11px] text-slate-500">Mapel</p><p className="text-sm font-extrabold">{subject?.name || "—"}</p></div>
              <div><p className="text-[11px] text-slate-500">Soal</p><p className="text-sm font-extrabold">{subject && summary.ready ? summary.questionCount : "—"}</p></div>
              <div><p className="text-[11px] text-slate-500">Durasi</p><p className="text-sm font-extrabold">{summary.durationText}</p></div>
            </div>
            {subject && !summary.ready && <p className="mt-2 text-xs text-amber-700">Konfigurasi TKA belum tersedia untuk mata pelajaran ini.</p>}
          </Card>
          <div className="rounded-3xl border border-amber-200 bg-amber-50 p-3.5">
            <p className="text-sm font-extrabold">🔒 Mode ujian ketat ringan</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-slate-700">
              <li>Screenshot dan rekam layar diblokir.</li>
              <li>Keluar aplikasi maksimal 3 kali; keluar ke-3 mengunci sesi dan jawaban dikirim otomatis.</li>
              <li>Setiap keluar aplikasi dicatat.</li>
            </ul>
          </div>
        </>
      )}

      {conflict && (
        <Notice tone="warn">
          {conflict.message}{" "}
          {conflict.href && (
            <Link href={conflict.href} className="font-bold underline">
              {conflict.label || "Lanjutkan"}
            </Link>
          )}
        </Notice>
      )}
      {message && <Notice tone="error">{message}</Notice>}
      <button
        type="button"
        disabled={!ready || starting}
        onClick={start}
        className="w-full rounded-full bg-indigo-600 px-5 py-3.5 text-base font-bold text-white disabled:bg-slate-300"
      >
        {starting ? copy.busy : copy.cta}
      </button>
    </div>
  );
}

export default function StartSession({ mode }) {
  return (
    <div className="space-y-4">
      <div>
        <Link href="/m/aktivitas" className="flex min-h-11 items-center gap-1 text-sm font-bold text-indigo-600">
          <ChevronLeft size={18} aria-hidden="true" />
          {COPY[mode].title}
        </Link>
      </div>
      <AccessGate>
        <StartForm mode={mode} />
      </AccessGate>
    </div>
  );
}
