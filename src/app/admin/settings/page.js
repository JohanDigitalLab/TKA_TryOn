"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { useAdminAccess } from '@/components/admin/admin-access';
import { supabase } from '@/lib/supabase';
import { SETTING_KEYS, SETTING_LABELS, settingsError, whatsAppUrl } from '@/lib/admin/platform-settings.mjs';
import { createSettingsClient, settingsSaveRequest } from '@/lib/admin/settings-contract.mjs';
import { navigationAllowed } from '@/lib/admin/navigation.mjs';
import { latestRequest } from '@/lib/admin/access.mjs';

const button = 'min-h-11 rounded-lg border border-line-strong bg-surface px-4 py-2 font-semibold disabled:opacity-50';
const card = 'rounded-xl border border-line bg-surface p-5';
export default function AdminSettingsPage() {
  const access = useAdminAccess();
  // Changing identity replaces the entire editor, draft, transport and outstanding requests.
  return <main className="min-h-screen bg-surface-muted p-5 text-ink-body sm:p-8"><div className="mx-auto max-w-5xl">
    <h1 className="text-3xl font-extrabold text-ink">Pengaturan platform</h1>
    <p className="my-4">Hanya empat pengaturan nonrahasia owner. Harga, kredensial dan kunci integrasi tidak dikelola di sini.</p>
    {!access.ready ? <p role="status">Memeriksa role global…</p> : !access.superadmin ? <p role="alert">Hanya superadmin aktif dan terverifikasi yang dapat membuka pengaturan. Permission operator tidak memberi hak settings.</p> : <SettingsEditor key={access.userId} />}
  </div></main>;
}
function SettingsEditor() {
  const api = useMemo(() => createSettingsClient(supabase), []);
  const [snapshot, setSnapshot] = useState(null);
  const [draft, setDraft] = useState({});
  const [history, setHistory] = useState([]);
  const [historyError, setHistoryError] = useState('');
  const [reason, setReason] = useState('');
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [mustReload, setMustReload] = useState(false);
  const gate = useRef(null);
  const busyRef = useRef(false);
  const historyGate = useRef(null);
  if (!historyGate.current) historyGate.current = latestRequest();
  if (!gate.current) gate.current = latestRequest();
  const dirty = !!snapshot && SETTING_KEYS.some(key => draft[key] !== (snapshot.values[key] ?? ''));
  useEffect(() => {
    const lifecycle = gate.current;
    const ticket = lifecycle.begin();
    const timer = setTimeout(() => { void load(ticket); }, 0);
    const historyLifecycle = historyGate.current;
    return () => { clearTimeout(timer); lifecycle.invalidate(); historyLifecycle.invalidate(); };
    // Initial load belongs to this identity-specific editor only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!dirty && !busy) return;
    const protect = event => { event.preventDefault(); event.returnValue = ''; };
    // Protect shared navigation, including browser links, against draft loss.
    const click = event => {
      const link = event.target.closest?.('a[href]');
      if (!link || link.target === '_blank') return;
      if (!navigationAllowed({ dirty, saving: busyRef.current }, () => window.confirm('Ada draf belum disimpan. Tinggalkan halaman?'))) { event.preventDefault(); event.stopPropagation(); }
    };
    window.addEventListener('beforeunload', protect);
    document.addEventListener('click', click, true);
    return () => { window.removeEventListener('beforeunload', protect); document.removeEventListener('click', click, true); };
  }, [dirty, busy]);
  async function load(ticket = gate.current.begin()) {
    if (busyRef.current) return;
    setLoading(true); setError(''); setNotice(''); setReview(false);
    try {
      const result = await api.load();
      if (!gate.current.valid(ticket)) return;
      setSnapshot(result); setDraft(Object.fromEntries(SETTING_KEYS.map(k => [k, result.values[k] ?? '']))); setReason(''); setMustReload(false);
      await loadHistory(null, ticket);
    } catch (err) {
      if (gate.current.valid(ticket)) { setSnapshot(null); setHistory([]); setError(settingsError(err)); }
    } finally { if (gate.current.valid(ticket)) setLoading(false); }
  }
  async function loadHistory(before = null, ticket) {
    // History has its own generation; it cannot invalidate a save or snapshot load.
    const historyTicket = historyGate.current.begin();
    const valid = () => historyGate.current.valid(historyTicket) && (ticket === undefined || gate.current.valid(ticket));
    setHistoryError('');
    try {
      const rows = await api.history(before);
      if (valid()) setHistory(current => before === null ? rows : [...current, ...rows]);
    } catch {
      if (valid()) setHistoryError('Riwayat gagal dimuat; ini tidak mengubah hasil penyimpanan. Coba segarkan riwayat.');
    }
  }
  async function save() {
    if (busyRef.current || mustReload) return;
    busyRef.current = true; setBusy(true); setError(''); setNotice('');
    const ticket = gate.current.begin();
    historyGate.current.invalidate();
    try {
      const changed = Object.fromEntries(SETTING_KEYS.filter(k => draft[k] !== (snapshot.values[k] ?? '')).map(k => [k, draft[k]]));
      const result = await api.save(snapshot, changed, reason);
      if (!gate.current.valid(ticket)) return;
      setSnapshot(result); setDraft(Object.fromEntries(SETTING_KEYS.map(k => [k, result.values[k] ?? '']))); setReason(''); setReview(false);
      setNotice(`Backend mengonfirmasi pengaturan revisi ${result.revision}.`);
      await loadHistory(null, ticket);
    } catch (err) {
      if (gate.current.valid(ticket)) { setError(`${settingsError(err)} Muat ulang snapshot sebelum mencoba kembali; jangan mengulang simpan secara otomatis.`); setMustReload(true); setReview(false); }
    } finally { busyRef.current = false; if (gate.current.valid(ticket)) setBusy(false); }
  }
  let preview = '';
  try { preview = whatsAppUrl(draft.WA_NUMBER, draft.WA_MSG_SISWA); } catch { /* invalid draft has no link */ }
  return <div className="space-y-5">
    <p className={card}>Kontrak RPC owner harus tersedia di backend. Jika hilang atau akses ditolak, tidak ada fallback ke tabel publik. Referensi SQL belum diterapkan oleh batch ini.</p>
    <button className={button} disabled={busy || loading} onClick={() => { if (!dirty || window.confirm('Buang draf dan muat ulang konfigurasi?')) void load(); }}>Muat ulang snapshot</button>
    {loading && <p role="status">Memuat konfigurasi…</p>}
    {error && <p role="alert" className="rounded-lg bg-danger-soft p-4 text-danger-ink">{error}</p>}
    {notice && <p role="status" className="rounded-lg bg-success-soft p-4 text-success-ink">{notice}</p>}
    {!loading && snapshot && <form className="space-y-5" onSubmit={event => {
      event.preventDefault();
      try {
        const changed = Object.fromEntries(SETTING_KEYS.filter(k => draft[k] !== (snapshot.values[k] ?? '')).map(k => [k, draft[k]]));
        settingsSaveRequest(snapshot, changed, reason);
        setError(''); setReview(true);
      } catch (err) { setError(err.message); }
    }}>
      <fieldset disabled={busy || review || mustReload} className={`${card} space-y-4`}><legend className="font-bold">Konfigurasi nonrahasia · revisi {snapshot.revision}</legend>
        {SETTING_KEYS.map(key => <label key={key} className="block font-semibold">{SETTING_LABELS[key]}{key === 'AUTO_CALC_COMPETENCY' ? <select value={draft[key]} onChange={e => setDraft({ ...draft, [key]: e.target.value })} className="mt-2 block min-h-11 w-full rounded border border-line-strong bg-surface px-3"><option value="">Belum dikonfigurasi (nonaktif)</option><option value="0">Nonaktif</option><option value="1">Aktif</option></select> : <textarea maxLength={255} value={draft[key]} onChange={e => setDraft({ ...draft, [key]: e.target.value })} className="mt-2 block w-full rounded border border-line-strong bg-surface p-3" />}</label>)}
        <p className="text-sm text-ink-muted">Nomor kosong menonaktifkan tautan aktivasi. Flag kompetensi hanya mengatur konsumen backend yang kompatibel, bukan menghitung ulang riwayat atau mengubah skor di halaman ini.</p>
        <label className="block font-semibold">Alasan perubahan (tanpa rahasia/data pribadi)<textarea required minLength={5} maxLength={300} value={reason} onChange={e => setReason(e.target.value)} className="mt-2 block w-full rounded border border-line-strong bg-surface p-3" /></label>
      </fieldset>
      {preview && <a href={preview} target="_blank" rel="noopener noreferrer" className="inline-block font-bold text-accent-ink">Pratinjau chat siswa (tidak mengirim otomatis) ↗</a>}
      {review ? <section className={card}><h2 className="font-bold">Konfirmasi perubahan aktif</h2><p>Nilai disimpan bersama menggunakan revisi snapshot dan audit backend.</p><button type="button" className={`${button} mt-3`} disabled={busy || mustReload} onClick={() => void save()}>{busy ? 'Menyimpan…' : 'Konfirmasi dan simpan'}</button> <button type="button" className={button} disabled={busy} onClick={() => setReview(false)}>Kembali mengedit</button></section> : <button className={button} disabled={!dirty || busy || mustReload}>Tinjau perubahan</button>}
    </form>}
    {snapshot && <section className={card}><h2 className="text-xl font-bold">Riwayat perubahan</h2><button className={`${button} my-3`} disabled={busy || loading} onClick={() => void loadHistory()}>Segarkan riwayat</button>{historyError && <p role="alert">{historyError}</p>}{!history.length && <p>Belum ada riwayat yang dimuat.</p>}<ol className="space-y-4">{history.map(row => <li key={row.revision} className="border-t border-line pt-3"><strong>Revisi {row.revision}</strong><p>{row.created_at} · {row.actor_id}</p><p>{row.reason}</p><details><summary>Perubahan</summary>{Object.entries(row.changes).map(([k, v]) => <p key={k} className="break-words">{SETTING_LABELS[k]}: {v.before ?? '(belum ada)'} → {v.after || '(kosong)'}</p>)}</details></li>)}</ol>{history.length > 0 && history.length % 20 === 0 && <button className={`${button} mt-4`} disabled={busy || loading} onClick={() => void loadHistory(history.at(-1).revision)}>Muat lebih lama</button>}</section>}
  </div>;
}
