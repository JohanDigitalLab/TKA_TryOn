"use client";

import { useEffect, useRef, useState } from "react";
import { inputClass } from "./portal";

const actionClass = "w-full sm:w-auto min-h-11 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 enabled:hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-40";
const primaryClass = "min-h-11 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white enabled:hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-40";

// The workspace RPC already restricts students to the authorized school.
export default function AssignmentStudentDialog({ students, busy, error, onAdd, onClose }) {
  const dialog = useRef(null);
  const [query, setQuery] = useState("");
  const [searched, setSearched] = useState(null);
  useEffect(() => {
    const element = dialog.current;
    const previous = document.activeElement;
    element.showModal();
    return () => { element.close(); previous?.focus(); };
  }, []);
  const results = searched === null ? null : students.filter(student =>
    `${student.full_name} ${student.nisn || ""}`.toLocaleLowerCase("id").includes(searched)
  );
  return <dialog ref={dialog} aria-labelledby="assignment-student-title" aria-describedby="assignment-student-help" onCancel={event => { event.preventDefault(); onClose(); }} className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-5xl overflow-y-auto rounded-xl border-0 bg-white p-6 text-slate-800 shadow-2xl backdrop:bg-slate-950/60">
    <header className="mb-4 flex items-start justify-between gap-4 [&>button]:w-auto [&>button]:shrink-0"><h2 id="assignment-student-title" className="text-xl font-bold">Cari Siswa</h2><button type="button" className={actionClass} onClick={onClose} aria-label="Tutup popup cari siswa">Tutup</button></header>
    <p id="assignment-student-help" className="mb-4">Cari nama atau NISN siswa sekolah ini. Penambahan penerima langsung disimpan.</p>
    {error && <p role="alert" className="mb-4 text-red-700">{error}</p>}
    <form onSubmit={event => { event.preventDefault(); setSearched(query.trim().toLocaleLowerCase("id")); }} className="mb-4 flex flex-col items-end gap-3 sm:flex-row sm:items-end">
      <label className="min-w-0 w-full flex-1" htmlFor="assignment-student-query">Nama / NISN<input autoFocus id="assignment-student-query" className={inputClass} value={query} onChange={event => { setQuery(event.target.value); setSearched(null); }} /></label>
      <button type="submit" disabled={busy} className={primaryClass}>Cari</button>
    </form>
    {busy && <p role="status">Menyimpan perubahan penerima…</p>}
    {results === null ? <p role="status">Tekan Cari untuk menampilkan siswa.</p> : <div className="min-w-0 max-w-full overflow-x-auto"><table className="w-full text-left text-sm" aria-busy={busy}>
      <caption className="sr-only">Hasil pencarian siswa</caption>
      <thead><tr>{["#", "Nama Siswa", "NISN", "Aksi"].map(label => <th scope="col" className="border-b p-3" key={label}>{label === "Aksi" ? <span className="sr-only">Aksi</span> : label}</th>)}</tr></thead>
      <tbody>{results.map((student, index) => <tr key={student.id}><td className="p-3">{index + 1}</td><td className="p-3">{student.full_name}</td><td className="p-3">{student.nisn || "—"}</td><td className="p-3 text-right"><button type="button" className={primaryClass} disabled={busy || student.assigned} onClick={() => { if (!busy && !student.assigned) onAdd(student.id); }} aria-label={`${student.assigned ? "Sudah ditambahkan" : "Tambah"} ${student.full_name}`}>{student.assigned ? "Sudah ditambahkan" : "Tambah"}</button></td></tr>)}
      {!results.length && <tr><td colSpan={4} className="p-5">Tidak ada siswa yang cocok.</td></tr>}</tbody>
    </table></div>}
  </dialog>;
}
