"use client";

import { useRef, useState } from "react";

export default function TqbsPreview({ result, token }) {
  const [mode, setMode] = useState("draft");
  const [rights, setRights] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const lock = useRef(false);
  async function submit() {
    if (lock.current || result.counts.ERROR || !token) return;
    lock.current = true;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/import/tqbs", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ fileName: result.fileName, sheets: result.sourceMatrices, mode,
          rightsConfirmed: rights, confirmation: mode === "publish" ? confirmation : "" }),
      });
      const body = await response.json();
      // Production cannot succeed yet: no audited persistence adapter is wired.
      if (!response.ok || body.success !== true) throw new Error(body.message || "Respons tidak sesuai. Periksa riwayat sebelum mencoba ulang.");
      setMessage("Respons backend diterima. Periksa bank soal dan riwayat batch; jangan mengulang otomatis.");
    } catch (error) { setMessage(error.message || "Respons ambigu. Periksa riwayat sebelum mencoba ulang."); }
    finally { lock.current = false; setBusy(false); }
  }
  return <div className="space-y-4 text-sm text-ink-body">
    <p role="note" className="rounded border border-warning-ink p-3">Penyimpanan BLOCKED: engine dasar TQBS dan dukungan metadata belum tersedia/terverifikasi. Preview lokal dapat dipakai. Tidak ada fallback legacy atau publikasi otomatis.</p>
    <p>Empat sheet data · PETUNJUK opsional · Mapping: {Object.entries(result.metadataColumns).map(([target, source]) => `${source || "hilang"} → ${target}`).join("; ")}</p>
    <div className="max-h-96 space-y-2 overflow-auto">
      {result.parsed.SOAL.rows.map(({ rowNumber, data }) => <details key={rowNumber} className="rounded border p-3">
        <summary>{data.id_soal} · {data.jenis_soal} · baris {rowNumber}</summary>
        <p className="whitespace-pre-wrap">{data.pertanyaan}</p>
        <dl>{["theme", "topic", "clue", "estimate_minutes", "hak_penggunaan", "kelas"].map(field => <div key={field}><dt className="font-bold">{field}</dt><dd className="whitespace-pre-wrap">{data[field] || "—"}</dd></div>)}</dl>
        {result.parsed.STIMULUS.rows.filter(row => row.data.stimulus_id === data.stimulus_id).map(row => <p key={row.rowNumber} className="whitespace-pre-wrap">Stimulus: {row.data.konten_teks} {row.data.file_url}</p>)}
        {result.parsed.RESPON_KUNCI.rows.filter(row => row.data.id_soal === data.id_soal).map(row => <p key={row.rowNumber} className="whitespace-pre-wrap">{row.data.kode_respon || row.data.nomor_pernyataan}: {row.data.teks_respon} · kunci: {row.data.is_correct || row.data.kunci_kategori} · {row.data.kategori_respon} · {row.data.pembahasan_umum}</p>)}
      </details>)}
    </div>
    <label className="block">Mode eksplisit <select disabled={busy} value={mode} onChange={event => { setMode(event.target.value); setConfirmation(""); setRights(false); }} className="rounded border bg-surface p-2"><option value="draft">DRAFT — menunggu telaah</option><option value="publish">PUBLISH — konfirmasi massal berpermission</option></select></label>
    {mode === "publish" && <div className="space-y-2">
      <label className="block"><input type="checkbox" disabled={busy} checked={rights} onChange={event => setRights(event.target.checked)} /> Saya memastikan isi, kunci dan hak penggunaan layak diterbitkan.</label>
      <label className="block">Ketik TERBITKAN SEMUA <input disabled={busy} value={confirmation} onChange={event => setConfirmation(event.target.value)} className="rounded border bg-surface p-2" /></label>
      <p>Wajib izin import, view, review, moderate dan publish; operasi harus satu transaksi server.</p>
    </div>}
    <button type="button" disabled={busy || !token || result.counts.ERROR > 0 || (mode === "publish" && (!rights || confirmation !== "TERBITKAN SEMUA"))} onClick={submit} className="rounded border px-4 py-2 disabled:opacity-50">{busy ? "Memeriksa…" : "Periksa gerbang backend (saat ini belum tersedia)"}</button>
    {message && <p role="status" className="whitespace-pre-wrap">{message}</p>}
  </div>;
}
