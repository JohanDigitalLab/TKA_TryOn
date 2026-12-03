import { randomUUID } from "node:crypto";
import { ICON_MAX_BYTES, validateTopicIcon } from "../admin/master-fields.mjs";
import { ApiError, accessResponse, jsonResponse, readBoundedBody, safeErrorResponse } from "./http.mjs";

/** Independent of preview/sanitizer helpers: never normalize an unsafe storage URL. */
export function safeUploadUrl(value) {
  if (typeof value !== "string" || !value || /[^\x21-\x7e]|[%&\\"'<>`]/.test(value)) return "";
  if (/^\/(?!\/)/.test(value)) return value;
  // Require an explicit HTTP(S) authority with an ASCII host, never credentials.
  if (!/^https?:\/\/(?:[a-z0-9.-]+|\[[a-f0-9:]+\])(?::[0-9]+)?(?:[/?#]|$)/i.test(value)) return "";
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || !url.hostname || url.username || url.password) return "";
    return value;
  } catch { return ""; }
}

/** The returned function is the actual POST handler; auth is injected only at composition. */
export function createTopicImageUploadHandler({ requireSuperAdmin, directory }) {
  if (!["topic-icons", "topic-material-images"].includes(directory)) throw new Error("Invalid upload directory.");
  return async function POST(request) {
    try {
      // Authorization must precede even header/body access and all storage operations.
      const access = await requireSuperAdmin(request);
      if (!access.allowed) return accessResponse(access);
      const mime = request.headers.get("content-type") || "";
      const bytes = await readBoundedBody(request, ICON_MAX_BYTES);
      let extension;
      try { extension = validateTopicIcon(bytes, mime); }
      catch (error) { throw new ApiError(400, error.message); }
      // Neither client filenames nor paths are used; never overwrite or delete objects.
      const path = `${access.user.id}/${directory}/${randomUUID()}.${extension}`;
      const storage = access.supabase.storage.from("avatars");
      const { error } = await storage.upload(path, bytes, {
        contentType: mime, cacheControl: "3600", upsert: false,
      });
      if (error) throw new ApiError(502, "Gambar gagal disimpan. Periksa konfigurasi storage.");
      const result = storage.getPublicUrl(path);
      const url = !result?.error && safeUploadUrl(result?.data?.publicUrl);
      if (!url) throw new ApiError(502, "URL gambar dari storage tidak valid.");
      return jsonResponse({ url });
    } catch (error) { return safeErrorResponse(error); }
  };
}
