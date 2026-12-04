import { prepareWyogapDraft } from "./wyogap-draft.js";

export const WYOGAP_BANK_CONTRACT = "WYOGAP_BANK_V2";
export const WYOGAP_RIGHTS = Object.freeze(["ORISINAL", "BERLISENSI", "IZIN_TERTULIS", "DOMAIN_PUBLIK"]);
export const WYOGAP_PUBLISH_PERMISSIONS = Object.freeze(["bank_soal.view", "bank_soal.review", "bank_soal.moderate", "bank_soal.publish"]);
export function normalizeWyogapPublication(mode = "DRAFT", rights = {}) {
  if (!["DRAFT", "PUBLISH_ALL"].includes(mode)) throw new Error("Mode impor tidak valid.");
  if (!rights || typeof rights !== "object" || Array.isArray(rights) || Object.keys(rights).some(k => !["usage_rights", "source_reference", "note", "verified", "metadata_verified"].includes(k))) throw new Error("Metadata hak tidak valid.");
  if (mode === "DRAFT") {
    if (Object.keys(rights).length) throw new Error("Hak publikasi hanya untuk PUBLISH_ALL.");
    return { mode, rights: {} };
  }
  const normalized = { usage_rights: rights.usage_rights, source_reference: String(rights.source_reference ?? "").trim(), note: String(rights.note ?? "").trim(), verified: rights.verified === true, metadata_verified: rights.metadata_verified === true };
  if (!WYOGAP_RIGHTS.includes(normalized.usage_rights) || !normalized.verified || !normalized.metadata_verified || normalized.source_reference.length < 3 || normalized.source_reference.length > 4000 || normalized.note.length < 5 || normalized.note.length > 4000) throw new Error("Verifikasi hak, referensi sumber, metadata dan catatan operator wajib untuk publikasi.");
  return { mode, rights: normalized };
}
export function prepareWyogapBank(result, mapping, mode = "DRAFT", rights = {}) {
  const publication = normalizeWyogapPublication(mode, rights);
  const draft = prepareWyogapDraft(result, mapping);
  return { ...draft, contract: WYOGAP_BANK_CONTRACT, ...publication };
}
