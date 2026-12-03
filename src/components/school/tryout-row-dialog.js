"use client";

import { useEffect, useRef, useState } from "react";
import { Field, rpc } from "./portal";
import { tryoutError } from "@/lib/school/tryout-editor.mjs";
import { QuestionsTable } from "./assignment-tables";

const actionClass = "w-full sm:w-auto min-h-11 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 enabled:hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-40";
const primaryClass = "min-h-11 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white enabled:hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-40";

// Mounted only while adding rows: reopening always starts with an empty search.
export default function AssignmentRowDialog({ type, subject, topics, remaining, selected, onRandom, onQuestion, onClose }) {
  const dialog = useRef(null);
  const request = useRef(0);
  const searching = useRef(false);
  const [row, setRow] = useState({ theme: "", topic: "", no_of_questions: 1 });
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const element = dialog.current;
    const previous = document.activeElement;
    element.showModal();
    return () => {
      request.current += 1;
      element.close();
      previous?.focus();
    };
  }, []);
  function changeQuery(value) {
    request.current += 1;
    searching.current = false;
    setBusy(false); setQuery(value); setResults(null); setError("");
  }
  async function search() {
    if (searching.current) return;
    searching.current = true;
    const token = ++request.current;
    setResults(null); setBusy(true); setError("");
    try {
      const result = await rpc("school_tryouts_workspace", { p_subject: subject, p_search: query });
      if (token === request.current) setResults(result.questions);
    } catch (e) {
      if (token === request.current) setError(tryoutError(e));
    } finally {
      if (token === request.current) { searching.current = false; setBusy(false); }
    }
  }
  function submit(event) {
    event.preventDefault();
    if (type === "SET") { search(); return; }
    const count = Number(row.no_of_questions);
    if (!Number.isInteger(count) || count < 1 || count > remaining || !topics.some(t => t.theme === row.theme && t.topic === row.topic)) {
      setError("Pilih tema/topik yang valid dan jumlah sesuai sisa pertanyaan."); return;
    }
    onRandom({ ...row, no_of_questions: count });
    onClose();
  }
  return <dialog ref={dialog} aria-labelledby="assignment-row-title" aria-describedby="assignment-row-help" onCancel={event => { event.preventDefault(); onClose(); }} className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-5xl overflow-y-auto rounded-xl border-0 bg-white p-6 text-slate-800 shadow-2xl backdrop:bg-slate-950/60">
    <header className="mb-4 flex items-start justify-between gap-4 [&>button]:w-auto [&>button]:shrink-0"><h2 id="assignment-row-title" className="text-xl font-bold">Tambah Baris {type}</h2><button type="button" className={actionClass} onClick={onClose} aria-label="Tutup popup tambah baris">Tutup</button></header>
    <p id="assignment-row-help" className="mb-4">Sisa kapasitas: {remaining} pertanyaan.</p>
    {error && <p role="alert" className="mb-4 text-red-700">{error}</p>}
    <form onSubmit={submit} className="min-w-0 space-y-4 [&>button]:block [&>button]:ml-auto">
      {type === "RANDOM" ? <>
        <Field label="Tema" name="row_theme" required options={[...new Set(topics.map(t => t.theme))].map(value => ({ value, label: value }))} value={row.theme} onChange={e => { setError(""); setRow(old => ({ ...old, theme: e.target.value, topic: "" })); }} />
        <Field label="Topik" name="row_topic" required disabled={!row.theme} options={topics.filter(t => t.theme === row.theme).map(t => ({ value: t.topic, label: t.topic }))} value={row.topic} onChange={e => setRow(old => ({ ...old, topic: e.target.value }))} />
        <Field label="Jumlah Pertanyaan" name="row_count" type="number" required min={1} max={remaining} value={row.no_of_questions} onChange={e => setRow(old => ({ ...old, no_of_questions: e.target.value }))} />
        <button type="submit" className={primaryClass} disabled={remaining < 1}>Tambah Baris</button>
      </> : <>
        <Field label="Cari kode atau teks soal" name="question_search" value={query} onChange={e => changeQuery(e.target.value)} />
        <button type="submit" disabled={busy} className={primaryClass}>Cari</button>
      </>}
    </form>
    {type === "SET" && <div className="mt-4 space-y-3" aria-busy={busy}>
      {busy ? <p role="status">Mencari soal…</p> : results === null ? <p role="status">Tekan Cari untuk menampilkan hasil bank soal.</p> : <QuestionsTable caption="Hasil Pencarian Bank Soal SET" rows={results} actionLabel="Tambah" disabled={q => remaining < 1 || selected.some(x => x.id === q.id)} onAction={onQuestion} />}
    </div>}
  </dialog>;
}
