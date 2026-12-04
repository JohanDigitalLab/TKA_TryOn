"use client";

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAdminAccess } from './admin-access';
import { latestRequest } from '@/lib/admin/access.mjs';
import { masterListRequest, normalizeMasterList, adminBackendError } from '@/lib/admin/master-data.mjs';

// Baseline table UX adapted to owner boundaries: NO master writes or direct table reads.
export default function MasterDataWorkspace({ table, title, description, columns, searchPlaceholder }) {
  const access = useAdminAccess();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ search: '', offset: 0, version: 0 });
  const [state, setState] = useState({ loading: true, rows: [], total: 0 });
  const requests = useRef(null);
  if (requests.current === null) requests.current = latestRequest();
  useEffect(() => {
    const lifecycle = requests.current;
    const ticket = lifecycle.begin();
    if (!access.ready || !access.superadmin) return () => lifecycle.invalidate();
    let alive = true;
    const timer = setTimeout(async () => {
      setState({ loading: true, rows: [], total: 0 });
      try {
        const request = masterListRequest(table, query.search, query.offset);
        const { data, error } = await supabase.rpc('admin_master_list', request);
        if (error) throw error;
        const result = normalizeMasterList(table, data, request);
        if (alive && lifecycle.valid(ticket)) setState({ ...result, loading: false });
      } catch (error) {
        if (alive && lifecycle.valid(ticket)) setState({ loading: false, rows: [], total: 0, error: adminBackendError(error) });
      }
    }, 0);
    return () => { alive = false; clearTimeout(timer); lifecycle.invalidate(); };
  }, [access.ready, access.superadmin, access.userId, table, query]);
  const canRead = access.ready && access.superadmin;
  const button = 'min-h-11 rounded-lg border border-line-strong bg-surface px-4 py-2 font-semibold disabled:opacity-50';
  function move(offset) { requests.current.invalidate(); setQuery(q => ({ ...q, offset })); }
  return <main className="min-h-screen bg-surface-muted p-5 text-ink-body sm:p-8"><div className="mx-auto max-w-7xl space-y-5">
    <Link href="/admin" className="font-semibold text-accent-ink">← Dashboard admin</Link>
    <h1 className="text-3xl font-extrabold text-ink">{title}</h1><p>{description}</p>
    <section className="rounded-xl border border-warning-line bg-warning-soft p-4 text-warning-ink"><h2 className="font-bold">Baca saja — tambah, ubah dan hapus belum tersedia</h2><p>Kontrak mutasi baseline belum aman untuk workflow owner. Minta audit RPC/ACL, akun aktif, validasi dan aturan relasi sebelum aktivasi; jangan menerapkan referensi SQL secara langsung.</p>
      {table === 'schools' && <Link href="/admin/schools" className="mt-2 inline-block font-bold underline">Buka reviewer onboarding sekolah owner →</Link>}
      {table === 'profiles' && <p className="mt-2">Verifikasi, keanggotaan dan langganan tetap melalui workflow owner, bukan editor profil generik.</p>}
    </section>
    {!access.ready ? <p role="status">Memeriksa akses master…</p> : !canRead ? <p role="alert">Master data hanya untuk role global superadmin aktif dan terverifikasi. Permission bank soal tidak memberikan hak master.</p> : <>
      <form className="flex flex-wrap gap-3" onSubmit={e => { e.preventDefault(); requests.current.invalidate(); setQuery(q => ({ search, offset: 0, version: q.version + 1 })); }}>
        <label className="min-w-0 flex-1">Pencarian<input type="search" maxLength={150} value={search} onChange={e => setSearch(e.target.value)} placeholder={searchPlaceholder} className="mt-1 block min-h-11 w-full rounded-lg border border-line-strong bg-surface px-3" /></label>
        <button className={button}>Cari</button><button type="button" className={button} onClick={() => { requests.current.invalidate(); setQuery(q => ({ ...q, version: q.version + 1 })); }}>Muat ulang</button>
      </form>
      {state.error && <p role="alert" className="rounded-lg bg-danger-soft p-4 text-danger-ink">{state.error}</p>}
      {state.loading ? <p role="status">Memuat data…</p> : !state.error && <>
        <div className="overflow-x-auto rounded-xl border border-line bg-surface"><table className="w-full text-left text-sm"><thead className="bg-surface-raised"><tr>{columns.map(c => <th key={c.key} className="p-3">{c.label}</th>)}</tr></thead><tbody>{state.rows.map(row => <tr key={row.id} className="border-t border-line">{columns.map(c => <td key={c.key} className="max-w-xs break-words p-3">{row[c.key] === true ? 'Ya' : row[c.key] === false ? 'Tidak' : String(row[c.key] ?? '—')}</td>)}</tr>)}</tbody></table></div>
        {!state.rows.length && <p>Tidak ada data pada halaman ini.</p>}
        <nav aria-label={`Halaman ${title}`} className="flex flex-wrap items-center gap-3"><button className={button} disabled={query.offset === 0} onClick={() => move(Math.max(0, query.offset - 25))}>Sebelumnya</button><span>Halaman {query.offset / 25 + 1} · total {state.total}</span><button className={button} disabled={query.offset + 25 >= state.total} onClick={() => move(query.offset + 25)}>Berikutnya</button></nav>
        <p className="text-sm text-ink-muted">Urutan paginasi mengikuti RPC baseline; stabilitas urutan lintas halaman belum dijamin backend sumber.</p>
      </>}
    </>}
  </div></main>;
}
