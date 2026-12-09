"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

// Recovery catalog is independent of map generation and never cached across accounts.
export default function RecoverySettings({ game }) {
  const [subjects, setSubjects] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    let owner;
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || (owner && session?.user?.id !== owner)) {
        active = false;
        setSubjects([]);
        setLoading(false);
        setError("Sesi atau akun berubah. Muat ulang halaman.");
      }
    });
    async function load() {
      setLoading(true);
      setError("");
      try {
        const initial = await supabase.auth.getSession();
        owner = initial.data?.session?.user?.id;
        if (initial.error || !owner) throw new Error("Silakan login kembali.");
        const result = await supabase.rpc("get_student_subjects");
        const current = await supabase.auth.getSession();
        if (!active) return;
        if (current.error || current.data?.session?.user?.id !== owner) {
          throw new Error("Sesi atau akun berubah. Muat ulang halaman.");
        }
        if (result.error) throw new Error("Daftar mata pelajaran belum dapat dimuat. Coba lagi.");
        setSubjects(Array.isArray(result.data) ? result.data : []);
      } catch (failure) {
        if (active) setError(failure.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, [retry]);
  return (
    <div>
      <p className="mb-3 text-sm text-slate-500">Peta belum dapat dimuat. Pilih mata pelajaran lain untuk mencoba memuat kembali.</p>
      <label className="block text-sm font-bold">
        Mata pelajaran
        <select
          aria-label="Mata pelajaran"
          className="mt-2 block w-full rounded-xl border bg-white px-3 py-3 text-sm font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          value=""
          disabled={loading || game.busy || !subjects.length}
          onChange={(event) => { void game.run("settings", { settings: { SUBJECT: event.target.value } }); }}
        >
          <option value="" disabled>{loading ? "Memuat mata pelajaran…" : "Pilih mata pelajaran"}</option>
          {subjects.map(subject => <option key={subject.subject_code} value={subject.name}>{subject.name}</option>)}
        </select>
      </label>
      {error && <p role="alert" className="mt-3 text-sm text-rose-600">{error}</p>}
      {!loading && !subjects.length && (
        <button type="button" className="mt-3 rounded-xl border px-4 py-2 font-bold" onClick={() => setRetry(value => value + 1)}>Muat ulang mata pelajaran</button>
      )}
    </div>
  );
}
