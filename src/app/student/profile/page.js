"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import PortalHeader from "@/components/portal-header";
import { loadStudentProfile, saveStudentProfile } from "@/lib/student/profile.mjs";

const fields = [["full_name", "Nama lengkap"], ["nickname", "Nama panggilan"], ["nisn", "NISN"], ["wa_number", "Nomor WhatsApp"]];
export default function StudentProfilePage() {
  const router = useRouter();
  const [state, setState] = useState(null);
  const [form, setForm] = useState({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  const lock = useRef(false);
  useEffect(() => {
    let active = true;
    async function load() {
      setState(null);
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (!data?.user) throw new Error("Masuk kembali untuk membuka profil.");
        const result = await loadStudentProfile(supabase, data.user);
        if (active) { setState({ ...result, user: data.user }); setForm(result.profile); setError(""); }
      } catch (err) { if (active) setError(err.message); }
    }
    void load();
    return () => { active = false; };
  }, [retry]);
  async function save(event) {
    event.preventDefault();
    if (lock.current || !state?.canEdit) return;
    lock.current = true; setBusy(true); setError(""); setNotice("");
    try {
      await saveStudentProfile(supabase, state.user, state.profile, form);
      setNotice("Profil berhasil disimpan dan kelengkapan dihitung oleh server.");
      setRetry(value => value + 1);
    } catch (err) { setError(err.message || "Simpan belum terkonfirmasi. Muat ulang sebelum mencoba kembali."); }
    finally { lock.current = false; setBusy(false); }
  }
  return <main className="min-h-screen bg-surface-muted text-ink-body">
    <PortalHeader displayName={state?.profile.full_name || "Siswa"} onSignOut={async () => {
      const { error } = await supabase.auth.signOut();
      if (error) setError("Keluar belum berhasil. Coba kembali.");
      else router.replace("/");
    }} />
    <div className="mx-auto max-w-2xl px-5 py-8">
      <Link href="/student" className="font-bold text-accent-ink underline">Kembali ke dashboard</Link>
      <h1 className="mt-5 text-3xl font-extrabold text-ink">Profil siswa</h1>
      {error && <p role="alert" className="mt-5 rounded-xl bg-warning-soft p-4 text-warning-ink">{error}</p>}
      {notice && <p role="status" className="mt-5 rounded-xl bg-success-soft p-4 text-success-ink">{notice}</p>}
      <button type="button" disabled={busy} onClick={() => setRetry(value => value + 1)} className="my-4 font-bold text-accent-ink underline">Muat ulang profil</button>
      {!state ? <p>Profil belum dimuat.</p> : <>
        {!state.canEdit && <p role="status" className="mb-5 rounded-xl bg-accent-soft p-4">Profil ini baca-saja. Untuk siswa kelolaan, hubungi pengelola sekolah. Izin edit mandiri tidak diberikan kepada akun lain.</p>}
        <form onSubmit={save} className="rounded-2xl border border-line bg-surface p-6">
          <fieldset disabled={busy || !state.canEdit} className="space-y-5">
            <legend className="mb-4 font-bold">Data pribadi</legend>
            {fields.map(([key, label]) => <label key={key} className="block text-sm font-semibold">{label}<input required={key === "full_name"} value={form[key] || ""} onChange={event => setForm({ ...form, [key]: event.target.value })} className="mt-2 block w-full rounded-lg border border-line bg-surface px-3 py-3 text-ink disabled:opacity-70" /></label>)}
            <label className="block text-sm font-semibold">Jenjang pendidikan<select value={form.education_level || ""} onChange={event => setForm({ ...form, education_level: event.target.value })} className="mt-2 block w-full rounded-lg border border-line bg-surface p-3"><option value="">Belum dipilih</option><option value="sd">SD</option><option value="smp">SMP</option><option value="sma">SMA</option></select></label>
            <label className="block text-sm font-semibold">Email login (baca-saja)<input value={state.email} readOnly className="mt-2 block w-full rounded-lg border border-line bg-surface-muted p-3" /></label>
            {state.canEdit && <button disabled={busy} className="min-h-12 w-full rounded-lg bg-primary px-5 py-3 font-bold text-on-primary">{busy ? "Menyimpan…" : "Simpan perubahan"}</button>}
          </fieldset>
          <p className="mt-5 text-sm text-ink-secondary">Avatar existing dipertahankan. Unggah/hapus avatar belum diaktifkan karena bucket dan policy penyimpanan target belum diverifikasi. Data provinsi tidak ditambahkan: bukan bagian kontrak profil baseline ini.</p>
        </form>
      </>}
    </div>
  </main>;
}
