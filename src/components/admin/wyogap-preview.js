"use client";
import { useMemo, useState } from "react";
import { prepareWyogapDraft, WYOGAP_SUBJECTS } from "@/lib/import/wyogap-draft";
import { normalizeWyogapPublication, WYOGAP_RIGHTS } from "@/lib/import/wyogap-publication";
import { changeWyogapMapping, summarizeWyogapIssues } from "@/lib/import/wyogap-issues";

function LazyDetails({ title, children }) {
  const [open, setOpen] = useState(false);
  return <details onToggle={e => setOpen(e.currentTarget.open)} className="rounded border border-line p-3"><summary>{title}</summary>{open && children()}</details>;
}

export default function WyogapPreview({ result, file, token }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [mode, setMode] = useState("DRAFT");
  const [rights, setRights] = useState({ usage_rights: "", source_reference: "", note: "", verified: false, metadata_verified: false });
  let publicationError = "";
  try { normalizeWyogapPublication(mode, mode === "DRAFT" ? {} : rights); } catch (e) { publicationError = e.message; }
  function changePublication(key, value) { setRights(previous => ({ ...previous, [key]: value })); setConfirmed(false); setMessage(""); }
  const [mapping, setMapping] = useState({ education_level_id: "", subject_code: "", grade: "" });
  const draft = useMemo(() => prepareWyogapDraft(result, mapping), [result, mapping]);
  const groups = useMemo(() => summarizeWyogapIssues(draft.issues), [draft]);
  const completionCount = new Set(draft.issues.filter(i => i.code === "ACADEMIC_MISSING").map(i => `${i.sheet}:${i.row}`)).size;
  const errorGroups = groups.filter(g => g.kind === "error");
  function changeMapping(key, value) {
    setMapping(previous => changeWyogapMapping(previous, key, value, WYOGAP_SUBJECTS));
    setConfirmed(false); setMessage("");
  }
  async function stage() {
    if (busy || !confirmed || publicationError || draft.issues.length || !token || !file) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/import/wyogap?action=import-bank&fileName=${encodeURIComponent(file.name)}`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "X-Import-Confirmation": `IMPORT BANK ${mode}`, "X-Wyogap-Mode": mode, "X-Wyogap-Rights": JSON.stringify(normalizeWyogapPublication(mode, mode === "DRAFT" ? {} : rights).rights), "X-Wyogap-Mapping": JSON.stringify(draft.mapping) }, body: file });
      const body = await response.json();
      if (!response.ok || !body.success) throw new Error(body.message || "Staging tidak dikonfirmasi.");
      setMessage(`Batch ${body.data.batch_id}: ${body.data.duplicate ? "receipt identik" : "tersimpan atomik + arsip private lengkap"}; ${body.data.status}. ${body.data.activation ? "Seluruh soal diterbitkan, hanya versi terbaru current; audit IMPORT_PUBLISH oleh operator, bukan persetujuan manusia terpisah." : "DRAFT nonaktif, seluruh versi noncurrent."} SHA-256 ${body.data.sha256}.`);
    } catch (e) { setMessage(e.message); } finally { setBusy(false); }
  }
  return <section className="min-w-0 max-w-full space-y-4 rounded-2xl border border-line bg-surface p-5 break-words [overflow-wrap:anywhere] [&_select]:block [&_select]:w-full" aria-label="Workbook asli Wyogap">
    <h2 className="text-lg font-bold">Workbook asli Wyogap — seluruh elemen</h2>
    <p>{result.fileName} · {result.sheets.length} sheet · {Object.entries(result.counts).map(([k,v]) => `${k}: ${v}`).join(" · ")}</p>
    {result.warnings.map(w => <p key={w} className="rounded border border-warning-line bg-warning-soft p-3">{w}</p>)}
    <p>Byte asli dan seluruh sheet/sel/raw fields disimpan di arsip private. Status dan current dari sumber tidak dipercaya. Kolom extension tetap hanya arsip.</p>
    <fieldset style={{ minWidth: 0, width: "100%", maxWidth: "100%" }} className="grid min-w-0 gap-3 rounded border border-line p-3 [&_select]:max-w-full" disabled={busy}>
      <legend>1. Lengkapi metadata untuk seluruh file</legend>
      <p>Pilih mata pelajaran sekali: jenjang dan kelas akan mengikuti katalog, bukan ditebak dari nama file. Pilihan ini belum menyimpan data dan wajib dikonfirmasi sebelum impor.</p>
      <p>Hanya bagian kosong yang dilengkapi. Sumber terisi tetap dipakai per soal; konflik dengan pilihan global harus diselesaikan. Untuk workbook campuran, gunakan sumber lengkap per soal dan kosongkan pilihan global.</p>
      <label>Jenjang <select style={{ display: "block", width: "100%", minWidth: 0, maxWidth: "100%" }} aria-label="Mapping jenjang" value={mapping.education_level_id} onChange={e => changeMapping("education_level_id", e.target.value)}><option value="">Gunakan sumber / semua jenjang</option>{["sd", "smp", "sma"].map(l => <option key={l} value={l}>{l.toUpperCase()}</option>)}</select></label>
      <label>Mata pelajaran <select style={{ display: "block", width: "100%", minWidth: 0, maxWidth: "100%" }} aria-label="Mapping mata pelajaran" value={mapping.subject_code} onChange={e => changeMapping("subject_code", e.target.value)}><option value="">Gunakan sumber / reset pilihan</option>{WYOGAP_SUBJECTS.filter(s => !mapping.education_level_id || s.level === mapping.education_level_id).map(s => <option key={s.code} value={s.code}>{s.code} — {s.name} · {s.level.toUpperCase()} kelas {s.grade}</option>)}</select></label>
      <label>Kelas <select style={{ display: "block", width: "100%", minWidth: 0, maxWidth: "100%" }} aria-label="Mapping kelas" value={mapping.grade} onChange={e => changeMapping("grade", e.target.value)} disabled={!!mapping.subject_code}><option value="">Gunakan sumber</option>{[6, 9, 12].filter(g => !mapping.education_level_id || WYOGAP_SUBJECTS.some(s => s.level === mapping.education_level_id && s.grade === g)).map(g => <option key={g} value={g}>{g}</option>)}</select></label>
      <p>Jenjang atau mapel dikosongkan/diganti: pilihan terkait direset agar tetap konsisten. Kelas mengikuti mapel katalog.</p>
    </fieldset>
    <div role="status">{draft.issues.length ? `${completionCount} soal perlu pelengkapan metadata; ${errorGroups.length} kelompok masalah sumber/isi. Penyimpanan diblokir sampai selesai.` : "Validasi lokal lolos; server memvalidasi ulang byte asli."}</div>
    {groups.map(group => <article key={group.key} className="min-w-0 space-y-2 rounded border border-line p-3 break-words">
      <h3 className="font-bold">{group.kind === "completion" ? "Perlu dilengkapi" : "Perlu diperbaiki"}: {group.affectedCount} lokasi terdampak</h3>
      <p>{group.message}</p><p>Kolom: {group.field || "lihat lokasi sumber"}. {group.sample} (rentang sampel, bukan semua baris selalu bermasalah).</p>
      {group.expected != null && <p>Yang diharapkan: {typeof group.expected === "string" ? group.expected : JSON.stringify(group.expected)}</p>}
      <p>Solusi: {group.solution}</p>
      <LazyDetails title={`Lihat seluruh ${group.locations.length} lokasi dan nilai sumber`}>{() => <ul className="max-h-80 overflow-auto text-sm">{group.locations.map((l, n) => <li key={n}>{l.sheet}:{l.row}{l.source !== undefined && ` — sumber: ${JSON.stringify(l.source)}`}{l.chosen !== undefined && ` — pilihan: ${JSON.stringify(l.chosen)}`}</li>)}</ul>}</LazyDetails>
    </article>)}
    <p>Metadata opsional kosong (misalnya tema, topik, petunjuk, pembahasan, media) tidak dibuat-buat; nilai mentah tetap diarsipkan. Media eksternal tidak diunduh atau diverifikasi otomatis. Ini bukan toleransi terhadap kunci jawaban rusak.</p>
    {!!draft.notices.length && <p>{draft.notices.length} versi tanpa estimasi: menggunakan default sistem 2 menit per versi. Tinjau sebelum konfirmasi.</p>}
    <fieldset style={{ minWidth: 0, width: "100%", maxWidth: "100%" }} disabled={busy} className="min-w-0 space-y-3 rounded border border-line p-3 [&_select]:max-w-full [&_input]:max-w-full [&_textarea]:max-w-full">
      <legend>2. Tinjau mode penyimpanan dan hak</legend>
      <label>Publikasi <select style={{ display: "block", width: "100%", minWidth: 0, maxWidth: "100%" }} aria-label="Mode publikasi Wyogap" value={mode} onChange={e => { setMode(e.target.value); setConfirmed(false); setMessage(""); }}><option value="DRAFT">DRAFT — melalui alur telaah biasa (default)</option><option value="PUBLISH_ALL">PUBLISH_ALL — langsung terbitkan seluruh soal</option></select></label>
      {mode === "PUBLISH_ALL" && <div className="space-y-3">
        <p>Memerlukan izin import, view, review, moderate dan publish. Tindakan bulk oleh satu operator dicatat sebagai IMPORT_PUBLISH, bukan persetujuan manusia terpisah. Kesalahan satu soal membatalkan seluruh batch.</p>
        <label>Hak penggunaan seluruh soal dan stimulus <select style={{ display: "block", width: "100%", minWidth: 0, maxWidth: "100%" }} aria-label="Hak penggunaan Wyogap" value={rights.usage_rights} onChange={e => changePublication("usage_rights", e.target.value)}><option value="">Pilih setelah diverifikasi</option>{WYOGAP_RIGHTS.map(r => <option key={r}>{r}</option>)}</select></label>
        <label>Referensi sumber/bukti izin <input value={rights.source_reference} maxLength={4000} onChange={e => changePublication("source_reference", e.target.value)} /></label>
        <label>Catatan verifikasi operator <textarea value={rights.note} maxLength={4000} onChange={e => changePublication("note", e.target.value)} /></label>
        <label className="flex gap-2"><input type="checkbox" checked={rights.verified} onChange={e => changePublication("verified", e.target.checked)} />Saya memverifikasi hak penggunaan seluruh soal dan stimulus; pilihan hak tidak diinfer dari workbook.</label>
        <label className="flex gap-2"><input type="checkbox" checked={rights.metadata_verified} onChange={e => changePublication("metadata_verified", e.target.checked)} />Saya memeriksa seluruh metadata, isi, versi dan kunci jawaban agar siap diterbitkan.</label>
      </div>}
      {publicationError && <p role="status">{publicationError}</p>}
    </fieldset>
    <h3 className="font-bold">3. Detail arsip sumber (buka bila diperlukan)</h3>
    {result.sheets.map(s => <LazyDetails key={s.name} title={`${s.name}: ${s.rows.length} baris · ${s.headers.length} kolom · ${s.cells.filter(c => c.f).length} formula · ${s.role}`}>{() => <>
      <div className="max-h-80 overflow-auto"><table className="w-full text-left text-sm"><thead><tr>{["Kolom", "Terisi", "Tipe", "Pemetaan"].map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{s.columns.map(c => <tr key={c.column}><td>{String(c.header ?? "(kosong)")}</td><td>{c.nonempty}</td><td>{c.types.join(", ")}</td><td>{c.target}</td></tr>)}</tbody></table></div>
      <LazyDetails title="Pratinjau seluruh baris, sel, formula dan metadata (admin)">{() => <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-all text-xs">{JSON.stringify({ rows: s.rows, cells: s.cells, properties: s.properties }, null, 2)}</pre>}</LazyDetails>
    </>}</LazyDetails>)}
    <label className="flex gap-2"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} disabled={busy || !!draft.issues.length || !!publicationError} />{mode === "PUBLISH_ALL" ? "Saya secara eksplisit mengonfirmasi IMPORT BANK PUBLISH_ALL: langsung terbitkan SELURUH soal dengan hak yang telah diverifikasi." : "Saya meninjau mapping; simpan Bank Soal DRAFT nonaktif dan arsip private lengkap, tanpa menerbitkan status sumber."}</label>
    <button className="rounded bg-primary px-4 py-3 text-on-primary disabled:opacity-50" disabled={busy || !confirmed || !!draft.issues.length || !!publicationError || !token} onClick={stage}>{busy ? "Menyimpan…" : mode === "PUBLISH_ALL" ? "Impor dan terbitkan SEMUA soal + arsip private" : "Impor ke Bank Soal DRAFT + arsip private"}</button>
    {message && <p role="alert" className="break-all rounded border border-line p-3">{message}</p>}
  </section>;
}
