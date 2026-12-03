export { sanitizeLearningMaterial } from "./learning-material.mjs";

export function safeImageUrl(value) {
  const url = String(value ?? "");
  if (/^\/(?!\/)[^\\\s]*$/.test(url)) return url;
  try {
    const parsed = new URL(url);
    return ["https:", "http:"].includes(parsed.protocol) && !parsed.username && !parsed.password ? url : "";
  } catch { return ""; }
}

export const ICON_MAX_BYTES = 2 * 1024 * 1024;
export const ICON_TYPES = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
export function validateTopicIcon(bytes, mime) {
  if (!bytes.length || bytes.length > ICON_MAX_BYTES) throw new Error("Gambar harus berukuran 1 byte sampai 2 MB.");
  const png = bytes.length >= 8 && [137,80,78,71,13,10,26,10].every((v, i) => bytes[i] === v);
  const jpg = bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const webp = bytes.length >= 12 && String.fromCharCode(...bytes.slice(0,4)) === "RIFF" && String.fromCharCode(...bytes.slice(8,12)) === "WEBP";
  if (!(mime === "image/png" && png || mime === "image/jpeg" && jpg || mime === "image/webp" && webp)) throw new Error("Gunakan gambar PNG, JPEG, atau WebP yang valid.");
  return ICON_TYPES[mime];
}

export function buildMasterPayload(fields, values, editing) {
  const payload = {};
  for (const field of fields) {
    if (editing && field.pkText) continue;
    let value = values[field.name];
    if (field.type === "boolean") { payload[field.name] = Boolean(value); continue; }
    if (typeof value === "string" && !field.preserveWhitespace) value = value.trim();
    if (field.required && (value === "" || value == null)) throw new Error(`${field.label} wajib diisi.`);
    if (field.type === "number") value = value === "" ? null : Number(value);
    payload[field.name] = value === "" && !field.emptyString ? null : value;
  }
  return payload;
}
