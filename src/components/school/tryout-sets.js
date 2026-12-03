"use client";
import { Field } from "./portal";
import { QuestionsTable } from "./assignment-tables";
export default function TryoutSets({ codes, active, onActive, onCodes, questions, onQuestions, readOnly, action, buttonClass }) {
  function select(index) {
    const code = codes[(index + codes.length) % codes.length];
    onActive(code);
    document.getElementById(`tryout-tab-${codes.indexOf(code)}`)?.focus();
  }
  return <section className="min-w-0 space-y-4">
    <div role="tablist" aria-label="Set pertanyaan" className="flex max-w-full flex-wrap gap-2">{codes.map((code, index) => <button key={index} id={`tryout-tab-${index}`} type="button" role="tab" aria-selected={active === code} aria-controls={`tryout-panel-${index}`} tabIndex={active === code ? 0 : -1} className={buttonClass} onClick={() => onActive(code)} onKeyDown={e => { if (["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) { e.preventDefault(); select(e.key === "Home" ? 0 : e.key === "End" ? codes.length - 1 : index + (e.key === "ArrowRight" ? 1 : -1)); } }}>{code || "Set tanpa kode"}</button>)}</div>
    {!readOnly && <button type="button" className={buttonClass} onClick={() => { let n = 1; while (codes.includes(`SET-${n}`)) n++; const code = `SET-${n}`; onCodes([...codes, code]); onActive(code); }}>Tambah Set</button>}
    {codes.map((code, index) => <div key={index} role="tabpanel" id={`tryout-panel-${index}`} aria-labelledby={`tryout-tab-${index}`} hidden={active !== code} tabIndex={0} className="min-w-0 space-y-3">
      <Field label="Kode Set" name={`set_code_${index}`} required maxLength={50} readOnly={readOnly} value={code} onChange={e => { const next = e.target.value; if (codes.some((c, i) => i !== index && c.trim() === next.trim())) return; onCodes(codes.map((c, i) => i === index ? next : c)); onQuestions(questions.map(q => q.set_code === code ? { ...q, set_code: next } : q)); onActive(next); }} />
      {!readOnly && <button type="button" className="rounded-lg bg-red-600 px-4 py-2 text-white disabled:opacity-40" disabled={codes.length <= 1} onClick={() => { if (!window.confirm(`Hapus set ${code} beserta seluruh soalnya?`)) return; onCodes(codes.filter(c => c !== code)); onQuestions(questions.filter(q => q.set_code !== code)); onActive(codes.find(c => c !== code)); }}>Hapus Set</button>}
      <QuestionsTable caption={`Soal Set ${code}`} captionAction={action} rows={questions.filter(q => q.set_code === code)} actionLabel="Hapus" onAction={readOnly ? undefined : q => onQuestions(questions.filter(x => !(x.id === q.id && x.set_code === code)))} />
    </div>)}
  </section>;
}
