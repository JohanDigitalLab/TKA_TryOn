"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { ICON_MAX_BYTES, ICON_TYPES, safeImageUrl } from "@/lib/admin/master-fields.mjs";

export default function TopicIconInput({ id, value, onChange, onBusy }) {
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  async function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    if (!ICON_TYPES[file.type] || !file.size || file.size > ICON_MAX_BYTES) {
      setError("Gunakan PNG, JPEG, atau WebP maksimal 2 MB."); return;
    }
    setUploading(true); onBusy(true);
    try {
      const { data } = await supabase.auth.getSession();
      const response = await fetch("/api/admin/topic-icon", {
        method: "POST", headers: { Authorization: `Bearer ${data.session?.access_token || ""}`, "Content-Type": file.type }, body: file,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unggah gambar gagal.");
      onChange(result.url);
    } catch (err) { setError(err.message || "Unggah gambar gagal."); }
    finally { setUploading(false); onBusy(false); }
  }
  const preview = safeImageUrl(value);
  return (
    <div className="mt-1 space-y-2 font-normal">
      {preview && /* Existing external/shared icons are previewed, never deleted. */ (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="Pratinjau ikon topik" className="h-20 w-20 rounded-lg border object-contain" referrerPolicy="no-referrer" />
      )}
      <input id={id} type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={upload} className="block w-full text-sm" />
      {value && <button type="button" disabled={uploading} className="text-xs text-rose-700 underline" onClick={() => onChange("")}>Lepaskan ikon (tanpa menghapus file)</button>}
      <p className="text-xs text-slate-500">{uploading ? "Mengunggah…" : "PNG, JPEG, WebP; maksimal 2 MB. Ikon lama tetap tersimpan bila tidak diganti."}</p>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
