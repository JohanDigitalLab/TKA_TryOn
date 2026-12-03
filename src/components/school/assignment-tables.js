import { inputClass } from "./portal";
import styles from "./assignment-workspace.module.css";

const primaryClass = "min-h-11 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white enabled:hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-40";
const destructiveClass = "rounded-lg border border-red-700 bg-red-600 px-3 py-2 text-sm font-semibold text-white enabled:hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:opacity-40";

export function AssignmentTable({ caption, captionAction, headers, children, empty, count, compactNumber = false }) {
  const fixedWidth = headers.includes("Aksi") ? "3ch + 7rem" : "3ch";
  const totalWeight = headers.reduce((sum, h) => sum + (h === "#" || h === "Aksi" ? 0 : h === "Teks Pertanyaan" ? 2 : 1), 0);
  return <div className="w-full min-w-0 max-w-full rounded-lg border border-slate-200">
    {captionAction && <div className="bg-slate-50 p-3">{captionAction}</div>}
    <div role="region" aria-label={caption} tabIndex={0} className="w-full min-w-0 max-w-full overflow-x-auto"><table className={`${compactNumber ? styles.selectedQuestions : ""} w-full min-w-[40rem] table-fixed text-left text-sm [&_td]:break-words [&_td]:[overflow-wrap:anywhere] [&_input]:min-w-0 [&_input]:max-w-full [&_select]:min-w-0 [&_select]:max-w-full`}>
    <caption className={captionAction ? "sr-only" : "bg-slate-50 p-3 text-left font-bold"}>{caption}</caption>
    {compactNumber && <colgroup>{headers.map(h => {
      const weight = h === "Teks Pertanyaan" ? 2 : 1;
      // Query the immediate scroll viewport; preserve the table's mobile minimum.
      const width = h === "#" ? "3ch" : h === "Aksi" ? "7rem" : `calc((max(40rem, 100cqw) - (${fixedWidth})) * ${weight} / ${totalWeight})`;
      return <col key={h} className={h === "#" ? styles.numberColumn : undefined} style={{ width }} />;
    })}</colgroup>}
    <thead className="bg-slate-100"><tr>{headers.map(h => <th key={h} scope="col" className="border-b p-3">{h === "Aksi" ? <span className="sr-only">Aksi</span> : h}</th>)}</tr></thead>
    <tbody>{count ? children : <tr><td colSpan={headers.length} className="p-5 text-slate-600">{empty}</td></tr>}</tbody>
  </table></div></div>;
}

export function RandomTable({ rows, topics = [], limit, onChange, captionAction }) {
  const editable = Boolean(onChange);
  return <AssignmentTable compactNumber caption="Soal RANDOM Terpilih" captionAction={captionAction} headers={["#", "Tema", "Topik", "Jumlah Pertanyaan", ...(editable ? ["Aksi"] : [])]} count={rows.length} empty="Belum ada konfigurasi RANDOM. Pilih mata pelajaran lalu tambah baris.">
    {rows.map((row, index) => <tr key={row.assignment_config_id || index} className="border-b align-top">
      <td className="p-3">{index + 1}</td>
      <td className="p-3">{editable ? <select aria-label={`Tema baris ${index + 1}`} className={inputClass} required value={row.theme} onChange={e => onChange(rows.map((r, i) => i === index ? { ...r, theme: e.target.value, topic: "" } : r))}><option value="">Pilih tema</option>{[...new Set(topics.map(t => t.theme))].map(theme => <option key={theme} value={theme}>{theme}</option>)}</select> : row.theme}</td>
      <td className="p-3">{editable ? <select aria-label={`Topik baris ${index + 1}`} className={inputClass} required disabled={!row.theme} value={row.topic} onChange={e => onChange(rows.map((r, i) => i === index ? { ...r, topic: e.target.value } : r))}><option value="">Pilih topik</option>{topics.filter(t => t.theme === row.theme).map(t => <option key={t.topic} value={t.topic}>{t.topic}</option>)}</select> : row.topic}</td>
      <td className="p-3">{editable ? <input aria-label={`Jumlah pertanyaan baris ${index + 1}`} className={inputClass} type="number" min={1} max={Math.max(1, Number(limit) - rows.reduce((n, r, i) => n + (i === index ? 0 : Number(r.no_of_questions || 0)), 0))} required value={row.no_of_questions} onChange={e => onChange(rows.map((r, i) => i === index ? { ...r, no_of_questions: Number(e.target.value) } : r))} /> : row.no_of_questions}</td>
      {editable && <td className="p-3 text-right"><button type="button" className={destructiveClass} aria-label={`Hapus baris ${index + 1}`} onClick={() => {
        if (window.confirm(`Hapus baris ${index + 1} dari konfigurasi pertanyaan RANDOM?`))
          onChange(rows.filter((_, i) => i !== index));
      }}>Hapus</button></td>}
    </tr>)}
  </AssignmentTable>;
}

export function QuestionsTable({ rows, caption, captionAction, onAction, actionLabel, disabled = () => false }) {
  return <AssignmentTable compactNumber caption={caption} captionAction={captionAction} headers={["#", "Kode Pertanyaan", "Tema", "Topik", "Teks Pertanyaan", ...(onAction ? ["Aksi"] : [])]} count={rows.length} empty={actionLabel === "Tambah" ? "Tidak ada hasil bank soal. Pilih mata pelajaran atau ubah pencarian." : "Belum ada soal SET terpilih."}>
    {rows.map((q, index) => <tr key={q.id} className="border-b align-top"><td className="p-3">{index + 1}</td><td className="p-3 font-semibold">{q.question_code}</td><td className="p-3">{q.theme || "—"}</td><td className="p-3">{q.topic || "—"}</td><td className="whitespace-pre-wrap break-words p-3 [overflow-wrap:anywhere]">{q.question_text}</td>{onAction && <td className="p-3 text-right"><button type="button" className={actionLabel === "Hapus" ? destructiveClass : primaryClass} disabled={disabled(q)} aria-label={`${actionLabel} ${q.question_code}`} onClick={() => {
      if (disabled(q)) return;
      if (actionLabel !== "Hapus" || window.confirm(`Hapus pertanyaan ${q.question_code} dari soal SET terpilih?`)) onAction(q);
    }}>{actionLabel}</button></td>}</tr>)}
  </AssignmentTable>;
}
