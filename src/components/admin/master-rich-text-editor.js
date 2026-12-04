"use client";

import RichTextEditor from "@/components/rich-text-editor";
import { supabase } from "@/lib/supabase";

// Admin-only transport stays outside the reusable editor.
async function uploadTopicMaterialImage(file, { signal }) {
  const { data, error } = await supabase.auth.getSession();
  if (signal.aborted) throw new DOMException("Upload dibatalkan", "AbortError");
  if (error || !data.session?.access_token) throw new Error("Sesi berakhir. Masuk kembali untuk mengunggah gambar.");
  const response = await fetch("/api/admin/topic-material-image", {
    method: "POST",
    headers: { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": file.type },
    body: file,
    signal,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "Unggah gambar gagal.");
  return result.url;
}

export default function MasterRichTextEditor(props) {
  return <RichTextEditor {...props} label={props.label ?? "Materi pembelajaran"}
    uploadImage={uploadTopicMaterialImage} />;
}
