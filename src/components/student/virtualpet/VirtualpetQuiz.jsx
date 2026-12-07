"use client";

import { useRef, useState, useMemo } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { buildAnswers, clearDrafts, loadDrafts, mergeAnswers, missingVirtualpetAnswers, saveDrafts, virtualpetReviewRecords } from "@/lib/student/virtualpet-client";
import { BossFightChoices, BossFightReview } from "@/components/student/fightboss/BossFightQuestions";
import LearningMaterial from "@/components/learning-material";

function mediaUrl(value) {
  try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) ? url.href : null; } catch { return null; }
}

// Review hanya dari records otoritatif server (migrasi lokal-answers): kunci jawaban
// dan penilaian final tidak pernah dihitung atau dikirim di luar result beku.
export function VirtualpetAnswerReview({ records }) {
  return <BossFightReview records={virtualpetReviewRecords(records || [])} pvp={false} title="Review Hasil Kuis" navigationId="virtualpet-review-navigation" />;
}

export default function VirtualpetQuiz({ session, busy, error, onFinish, onNotify }) {
  // Kontrak jawaban lokal (KUIZ/HOTS/PENYELAMATAN): jawaban hanya di state + sessionStorage
  // ter-scoped attempt; SATU RPC finish berisi seluruh jawaban saat submit akhir.
  const local = Array.isArray(session.questions) && session.questions.length > 0;
  const cached = useMemo(() => (local ? loadDrafts(session.attempt_id) : null), [local, session.attempt_id]);
  const [drafts, setDrafts] = useState(() => (local ? mergeAnswers(session, cached) : {}));
  const [index, setIndex] = useState(() => {
    if (!local) return 0;
    const last = session.questions.length - 1;
    const remembered = cached?.cursor;
    return Math.min(Math.max(0, Number.isInteger(remembered) ? remembered : 0), last);
  });
  const finishing = useRef(false);
  const [validation, setValidation] = useState("");
  // Freeze the exact finish payload even on an ambiguous network failure.
  const [submitted, setSubmitted] = useState(null);
  const q = local ? session.questions[Math.min(index, session.questions.length - 1)] : session.questions[index];
  const draft = drafts[q.id] || { option_codes: [], category_answers: {} };
  const frozen = busy || !!submitted;
  const last = index === session.questions.length - 1;
  const link = mediaUrl(q.stimulus?.file_url);
  function persist(next, cursor = index) {
    if (local) saveDrafts(session.attempt_id, { answers: next, cursor });
  }
  function selectOption(code) {
    if (frozen) return;
    const selected = draft.option_codes || [];
    const option_codes = q.type === "PG_TUNGGAL" ? [code] : selected.includes(code) ? selected.filter(item => item !== code) : [...selected, code];
    const next = { ...drafts, [q.id]: { option_codes } };
    setDrafts(next);
    persist(next);
  }
  function navigate(next) { setIndex(next); setValidation(""); persist(drafts, next); }
  async function finish() {
    if (!last || busy || finishing.current) return;
    const missing = missingVirtualpetAnswers(session, drafts);
    if (!submitted && missing.length) {
      onNotify(`Lengkapi jawaban soal ${missing.map(i => i + 1).join(", ")} sebelum menyelesaikan kuis.`);
      setIndex(missing[0]);
      persist(drafts, missing[0]);
      return;
    }
    finishing.current = true;
    try {
      const payload = submitted || { attempt_id: session.attempt_id, answers: buildAnswers(session, drafts) };
      setSubmitted(payload);
      setValidation("");
      const saved = await onFinish(payload);
      // Finalisasi server terkonfirmasi: draft lokal dibersihkan. Kegagalan/pending
      // meninggalkan draft agar tahan refresh dan dapat dikirim ulang.
      if (saved) clearDrafts(session.attempt_id);
    } catch (failure) { setValidation(failure.message); }
    finally { finishing.current = false; }
  }
  return <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-5">
    <section role="dialog" aria-modal="true" aria-labelledby="vp-question-title" className="vp-panel vp-modal m-0 w-full max-w-3xl rounded-t-3xl! rounded-b-none! p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-3xl! sm:p-7">
      <p className="text-sm font-bold">{session.scenario} · Soal {index + 1}/{session.total} · Tanpa batas waktu</p>
      <p className="mt-1 text-xs vp-muted">{q.subject} · Lulus minimal 80%</p>
      {q.stimulus && <aside className="my-4 rounded-xl bg-[var(--soft)] p-4">
        {q.stimulus.content_text && <LearningMaterial value={q.stimulus.content_text} />}
        {q.stimulus.media_description && <p className="mt-2">{q.stimulus.media_description}</p>}
        {link && <a href={link} target="_blank" rel="noopener noreferrer" className="underline">Buka media stimulus</a>}
      </aside>}
      {q.instruction && <p className="my-3 whitespace-pre-wrap text-sm">{q.instruction}</p>}
      <div id="vp-question-title" className="my-4 text-lg font-bold">
        <LearningMaterial value={q.text} />
      </div>
      <fieldset disabled={frozen} className="space-y-3">
        <BossFightChoices
          question={{ ...q, optionDetails: q.options || [], options: (q.options || []).map(option => option.option_text) }}
          selection={(q.options || []).flatMap((option, i) => draft.option_codes?.includes(option.option_code) ? [i] : [])}
          selected={(q.options || []).findIndex(option => draft.option_codes?.includes(option.option_code))}
          categories={draft.category_answers || {}} disabled={frozen}
          onSelect={i => selectOption(q.options[i].option_code)}
          onCategory={(number, value) => { if (frozen) return; const next = { ...drafts, [q.id]: { category_answers: { ...draft.category_answers, [number]: value } } }; setDrafts(next); persist(next); }}
        />
      </fieldset>
      {(validation || error) && <p role="alert" className="mt-4 text-sm text-red-600">{validation || error}</p>}
      {submitted && <p className="mt-2 text-xs vp-muted">Jawaban dikunci untuk pengiriman ulang sesi yang sama. Hadiah hanya diputuskan server.</p>}
      <p className="mt-3 text-xs vp-muted">Jawaban tersimpan di perangkat sampai kuis dikirim; penilaian dilakukan server setelah submit akhir.</p>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="ml-auto flex items-center gap-2">
          <button aria-label="Sebelumnya" className="vp-btn bg-[var(--soft)]" disabled={index === 0 || busy} onClick={() => navigate(index - 1)}><ArrowLeft size={18} className="sm:hidden" /><span className="hidden sm:inline">Sebelumnya</span></button>
          {last ? <button className="vp-btn bg-[#73895d] text-white" disabled={busy} onClick={finish}>{busy ? "Mengirim…" : submitted ? "Kirim ulang" : <><span className="sm:hidden">Selesai</span><span className="hidden sm:inline">Selesaikan kuis</span></>}</button> : <button aria-label="Berikutnya" className="vp-btn bg-[var(--soft)]" disabled={busy} onClick={() => navigate(index + 1)}><span className="hidden sm:inline">Berikutnya</span><ArrowRight size={18} className="sm:hidden" /></button>}
        </div>
      </div>
    </section>
  </div>;
}
