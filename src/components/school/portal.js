"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import PortalHeader from "@/components/portal-header";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { authLink, schoolError, statusLabels } from "@/lib/school/onboarding.mjs";
import { schoolRpc } from "@/lib/school/rpc-contract.mjs";
import SchoolNavigation from "./navigation";

export const inputClass = "mt-1 block w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-ink min-h-11";
export const buttonClass = "inline-flex min-h-11 items-center justify-center rounded-lg border border-accent bg-primary px-4 py-2 text-sm font-bold text-on-primary disabled:opacity-50";
export function Status({ value }) { return <span className="inline-block rounded bg-surface-raised px-2 py-1 text-sm font-semibold">{statusLabels[value] || value}</span>; }
export function DateText({ value }) { return <time dateTime={value}>{value ? new Date(value).toLocaleString("id-ID") : "—"}</time>; }
export function Panel({ title, children }) { return <section className="space-y-4 rounded-xl border border-line bg-surface p-5 sm:p-6"><h2 className="text-xl font-extrabold">{title}</h2>{children}</section>; }
export function Empty({ children = "Belum ada data." }) { return <p className="text-sm text-ink-secondary">{children}</p>; }
export function Field({ name, label, options, multiline, ...props }) {
  return <label className="block text-sm font-semibold">{label}{options ? <select name={name} className={inputClass} {...props}><option value="">Pilih…</option>{options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select> : multiline ? <textarea name={name} className={inputClass} rows={4} {...props} /> : <input name={name} className={inputClass} {...props} />}</label>;
}
export function ActionForm({ portal, label, children, onSubmit, confirm, reset = true }) {
  const [localError, setLocalError] = useState("");
  return <form className="space-y-3" aria-label={label} aria-busy={portal.busy} onSubmit={async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setLocalError("");
    try { if (await onSubmit(values) && reset) form.reset(); } catch (error) { setLocalError(schoolError(error)); }
  }}><fieldset disabled={portal.busy} className="space-y-3">{children}{confirm && <label className="flex items-start gap-2 text-sm"><input type="checkbox" required className="mt-1 size-5 shrink-0" />Saya memahami dan mengonfirmasi: {confirm}</label>}<button className={buttonClass} type="submit">{portal.busy ? "Memproses…" : label}</button></fieldset>{localError && <p role="alert" className="text-sm text-danger-ink">{localError}</p>}</form>;
}
export async function rpc(name, params) { return schoolRpc(supabase, name, params); }
export function PortalPage({ title, children, hideHeader = false, hideRefresh = false }) { return <Suspense fallback={<p role="status" className="p-8">Memuat portal…</p>}><PortalContent title={title} hideHeader={hideHeader} hideRefresh={hideRefresh}>{children}</PortalContent></Suspense>; }
function PortalContent({ title, children, hideHeader, hideRefresh }) {
  const router = useRouter();
  const params = useSearchParams();
  const [user, setUser] = useState(null);
  const [context, setContext] = useState(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const lifecycle = useRef({ active: false, generation: 0, authEpoch: 0 });
  const reload = useCallback(async () => {
    const version = ++lifecycle.current.generation;
    const current = () => lifecycle.current.active && lifecycle.current.generation === version;
    // Unmount private children immediately, before even the auth read resolves.
    setReady(false); setUser(null); setContext(null);
    const { data, error } = await supabase.auth.getUser();
    if (!current()) return;
    if (error && error.name !== "AuthSessionMissingError") throw error;
    const account = error ? null : data?.user || null;
    setUser(account);
    const context = account?.email_confirmed_at ? await rpc("school_portal_context") : null;
    if (!current()) return;
    setUser(account);
    setContext(context);
    setReady(true);
  }, []);
  useEffect(() => {
    let alive = true;
    let eventVersion = 0;
    let timer;
    const state = lifecycle.current;
    state.active = true;
    async function load(version = eventVersion) { try { await reload(); } catch (e) { if (alive && version === eventVersion) setError(schoolError(e)); } finally { if (alive && version === eventVersion) setReady(true); } }
    void load();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => { if (alive) {
      lifecycle.current.generation++; lifecycle.current.authEpoch++;
      const version = ++eventVersion;
      setUser(null); setContext(null); setReady(false); setError(""); setNotice("");
      clearTimeout(timer); timer = setTimeout(() => load(version),0);
    } });
    return () => { alive = false; state.active = false; state.generation++; state.authEpoch++; clearTimeout(timer); subscription.unsubscribe(); };
  }, [reload]);
  const run = useCallback(async (operation, refresh, message = "Perubahan tersimpan.") => {
    if (lock.current || !lifecycle.current.active) return false;
    const epoch = lifecycle.current.authEpoch;
    const current = () => lifecycle.current.active && lifecycle.current.authEpoch === epoch;
    lock.current = true; setBusy(true); setError(""); setNotice("");
    try {
      const result = await operation();
      if (!current()) return false;
      if (refresh) await refresh();
      if (!current()) return false;
      await reload();
      if (!current()) return false;
      setNotice(`${message}${result?.transfer_id ? ` ID transfer: ${result.transfer_id}${result.expires_at ? ` · Kedaluwarsa: ${new Date(result.expires_at).toLocaleString("id-ID")}` : ""}. Simpan ID ini untuk pembatalan bila diperlukan.` : ""}`); return result ?? true;
    } catch (e) {
      if (!current()) return false;
      setError(schoolError(e));
      // Never replay a mutation or refresh an old account's private children.
      try { await reload(); } catch { if (current()) setReady(true); }
      return false;
    } finally { lock.current = false; if (lifecycle.current.active) setBusy(false); }
  }, [reload]);
  const next = typeof window === "undefined" ? "/school" : `${window.location.pathname}${window.location.search}`;
  const portal = { user, context, params, busy, run, reload };
  const Content = children;
  return <main className="min-h-screen bg-surface-muted px-4 py-6 text-ink"><div className="mx-auto max-w-6xl space-y-6">
    <PortalHeader displayName={user?.email?.split("@")[0] || "Sekolah"} signingOut={busy} onSignOut={() => run(async () => { const { error } = await supabase.auth.signOut(); if (error) throw error; router.replace("/"); }, null, "Kamu sudah keluar dari akun.")} />
    {!hideHeader && <header><h1 className="text-3xl font-black">{title}</h1>{user && <p className="mt-2 text-sm text-ink-secondary">Akun: {user.email}</p>}</header>}
    <SchoolNavigation />
    {error && <p role="alert" className="rounded border border-danger-line bg-danger-soft p-4 text-danger-ink">{error}</p>}{notice && <p role="status" className="rounded border border-success-line bg-success-soft p-4 text-success-ink">{notice}</p>}
    {!ready ? <p role="status">Memeriksa akun…</p> : !user ? <>{<Content {...portal} guest />}<Panel title="Sudah memiliki akun?"><Link className={buttonClass} href={authLink("login", next)}>Buka halaman masuk</Link><p className="mt-2 text-sm">Setelah masuk, buka kembali halaman sekolah ini untuk melanjutkan. Simpan tautan undangan bila ada.</p></Panel></> : !user.email_confirmed_at ? <Panel title="Verifikasi email diperlukan"><p>Konfirmasi email terlebih dahulu, kemudian masuk kembali. Akun guru dan staf tidak perlu mengisi jenjang pendidikan siswa.</p><button className={buttonClass} disabled={busy} onClick={() => run(async () => { const { error } = await supabase.auth.resend({ type: "signup", email: user.email, options: { emailRedirectTo: `${window.location.origin}${next}` } }); if(error) throw error; },null,"Permintaan verifikasi sudah diproses. Periksa kotak masuk dan folder spam emailmu.")}>Kirim ulang verifikasi</button></Panel> : context ? <>{!hideRefresh && <button type="button" className="text-sm font-bold text-accent-strong underline" disabled={busy} onClick={() => run(async () => true,null,"Data akun dan akses sekolah sudah diperbarui.")}>Perbarui data akun dan sekolah</button>}{<Content {...portal} />}</> : <Panel title="Akses portal belum tersedia"><p>Pastikan akun terverifikasi, aktif dan memiliki membership sekolah yang benar. Hubungi koordinator/platform dengan kode kesalahan di atas untuk rekonsiliasi; afiliasi profil tidak memberi izin otomatis.</p><button className={buttonClass} disabled={busy} onClick={() => run(async () => true)}>Periksa ulang akses portal</button></Panel>}
  </div></main>;
}
export function SchoolSelect({ memberships, value, onChange, disabled }) { return <label className="block max-w-lg text-sm font-bold">Sekolah<select className={inputClass} value={value} disabled={disabled} onChange={e => onChange(e.target.value)}><option value="">Pilih sekolah…</option>{memberships.map(m => <option key={m.school_id} value={m.school_id}>{m.school_name}</option>)}</select></label>; }
