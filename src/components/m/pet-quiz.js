"use client";

import { useState } from "react";
import Link from "next/link";
import ExamQuestion from "@/components/m/exam-question";
import { Notice } from "@/components/m/ui";
import { nextAnswer } from "@/lib/m/cbt.mjs";
import { adaptQuestion } from "@/lib/m/pet.mjs";
import {
  buildAnswers,
  clearDrafts,
  isVirtualpetAnswerComplete,
  loadDrafts,
  mergeAnswers,
  missingVirtualpetAnswers,
  saveDrafts,
} from "@/lib/student/virtualpet-client";

const TITLES = { KUIZ: "Kuis", HOTS: "Kuis HOTS", PENYELAMATAN: "Misi Penyelamatan" };

/** Kuis Sahabat Virtual: tanpa batas waktu, lulus minimal 80%, draf jawaban disimpan lokal per attempt. */
export default function PetQuiz({ session, run, busy, error }) {
  const attemptId = session.attempt_id;
  const [saved] = useState(() => loadDrafts(attemptId));
  const [answers, setAnswers] = useState(() => mergeAnswers(session, saved));
  const [cursor, setCursor] = useState(() => Math.min(saved?.cursor ?? 0, session.questions.length - 1));
  const [notice, setNotice] = useState("");

  const raw = session.questions[cursor];
  const question = adaptQuestion(raw);
  const last = cursor === session.questions.length - 1;
  const answered = session.questions.filter((item) => isVirtualpetAnswerComplete(item, answers[item.id])).length;

  function go(next) {
    setCursor(next);
    saveDrafts(attemptId, { answers, cursor: next });
  }

  function choose(choice) {
    const next = { ...answers, [raw.id]: nextAnswer(question, answers[raw.id], choice) };
    setAnswers(next);
    saveDrafts(attemptId, { answers: next, cursor });
    setNotice("");
  }

  async function finish() {
    const missing = missingVirtualpetAnswers(session, answers);
    if (missing.length) {
      setNotice(`Lengkapi jawaban soal ${missing.map((index) => index + 1).join(", ")} sebelum menyelesaikan kuis.`);
      return;
    }
    const data = await run("finish", { attempt_id: attemptId, answers: buildAnswers(session, answers) });
    if (data) clearDrafts(attemptId);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Link href="/m/aktivitas" className="min-h-11 py-3 text-xs font-bold text-indigo-600">← Keluar (kuis bisa dilanjutkan)</Link>
        <span className="text-xs font-bold text-slate-500">{answered}/{session.questions.length} terjawab</span>
      </div>
      <div>
        <h1 className="text-base font-extrabold">{TITLES[session.scenario] || "Kuis"} · Soal {cursor + 1}/{session.questions.length}</h1>
        <p className="text-[11px] text-slate-500">Tanpa batas waktu · Lulus minimal 80%</p>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-indigo-600" style={{ width: `${(answered / session.questions.length) * 100}%` }} />
      </div>
      <ExamQuestion key={raw.id} question={question} answer={answers[raw.id]} onChoose={choose} disabled={busy} />
      {notice && <Notice tone="warn">{notice}</Notice>}
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex gap-2 pb-2">
        <button type="button" disabled={cursor === 0 || busy} onClick={() => go(cursor - 1)} className="min-h-12 flex-1 rounded-full border-2 border-indigo-600 text-sm font-bold text-indigo-600 disabled:opacity-40">‹ Sebelum</button>
        {last ? (
          <button type="button" disabled={busy} onClick={finish} className="min-h-12 flex-1 rounded-full bg-indigo-600 text-sm font-bold text-white disabled:opacity-60">{busy ? "Mengirim…" : "Selesai"}</button>
        ) : (
          <button type="button" disabled={busy} onClick={() => go(cursor + 1)} className="min-h-12 flex-1 rounded-full bg-indigo-600 text-sm font-bold text-white disabled:opacity-60">Lanjut ›</button>
        )}
      </div>
    </div>
  );
}
