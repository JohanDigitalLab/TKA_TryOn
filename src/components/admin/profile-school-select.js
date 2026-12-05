"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { inputClass, labelClass } from "@/components/admin/admin-workspace";
import { loadMasterReference, schoolsForLevel, schoolLabel, schoolSearchText } from "@/lib/admin/profile-schools.mjs";

export default function ProfileSchoolSelect({ level, value, onChange, onReady }) {
  const [reference, setReference] = useState(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    async function load() {
      await Promise.resolve();
      if (!active) return;
      setError("");
      setReference(null);
      onReady(false);
      try {
        const [schools, types] = await Promise.all([
          loadMasterReference(supabase, "schools", controller.signal),
          loadMasterReference(supabase, "school_types", controller.signal),
        ]);
        if (active) setReference({ schools, types });
      } catch (err) {
        if (active) setError(err.message || "Sekolah gagal dimuat.");
      }
    }
    void load();
    return () => { active = false; controller.abort(); };
  }, [retry, onReady]);

  const options = reference ? schoolsForLevel(reference.schools, reference.types, level) : [];
  const valid = !value || options.some((school) => school.id === value);
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      onReady(Boolean(reference) && valid);
      if (reference && !valid) {
        onChange("");
        setNotice("Pilihan sekolah direset karena tidak sesuai jenjang atau sekolah sudah tidak tersedia. Pilih kembali atau biarkan kosong.");
      }
    });
    return () => { active = false; };
  }, [reference, valid, level, onChange, onReady]);
  const query = search.trim().toLocaleLowerCase("id");
  const visible = options.filter((school) => school.id === value || schoolSearchText(school).toLocaleLowerCase("id").includes(query));
  return (
    <div className="space-y-2">
      <label className={labelClass} htmlFor="master-school-search">Cari sekolah (nama, NPSN, lokasi)
        <input id="master-school-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} disabled={!reference || !level} className={inputClass} aria-controls="master-school_id" />
      </label>
      <label className={labelClass} htmlFor="master-school_id">Sekolah
        <select id="master-school_id" name="school_id" value={valid ? value : ""} onChange={(event) => { setNotice(""); onChange(event.target.value); }} disabled={!reference || !level} className={inputClass} aria-describedby="master-school-status">
          <option value="">— Tidak tertaut sekolah —</option>
          {visible.map((school) => <option key={school.id} value={school.id}>{schoolLabel(school)}</option>)}
        </select>
      </label>
      <p id="master-school-status" role="status" className="text-xs text-slate-600">
        {error ? "Referensi gagal dimuat; penyimpanan ditahan." : !reference ? "Memuat seluruh referensi sekolah…" : !level ? "Pilih jenjang terlebih dahulu. Sekolah boleh kosong." : !options.length ? "Belum ada sekolah untuk jenjang ini." : !visible.length ? "Tidak ada sekolah yang cocok dengan pencarian." : `${options.length} sekolah sesuai jenjang. Sekolah boleh kosong.`}
        {notice && ` ${notice}`}
      </p>
      {error && <div role="alert" className="text-sm text-red-700">{error} <button type="button" className="underline" onClick={() => setRetry((n) => n + 1)}>Coba lagi</button></div>}
    </div>
  );
}
