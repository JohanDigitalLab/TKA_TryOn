import { createHash } from "node:crypto";
import { prepareWyogapBank, WYOGAP_BANK_CONTRACT, WYOGAP_PUBLISH_PERMISSIONS } from "../import/wyogap-publication.js";
import { prepareWyogapDraft, WYOGAP_DRAFT_CONTRACT } from "../import/wyogap-draft.js";
import { parseWyogapFull, WYOGAP_CONTRACT, WYOGAP_LIMITS } from "../import/wyogap-full.js";
import { ApiError, accessResponse, jsonResponse, readBoundedBody, safeErrorResponse } from "./http.mjs";
import { summarizeWyogapIssues } from "../import/wyogap-issues.js";

export const WYOGAP_SETUP_MESSAGE = "Kontrak staging workbook V1 belum tersedia/cocok. Administrator perlu menelaah dan menerapkan proposal SQL wyogap-staging-v1.proposal.sql, memverifikasi permission/RLS serta menguji capability. Tidak ada data disimpan atau soal diaktifkan.";
export function createWyogapPost({ requireAdminPermission }) {
  return async function POST(request) {
    try {
      const access = await requireAdminPermission(request, "bank_soal.import");
      if (!access.allowed) return accessResponse(access);
      if (request.headers.get("content-type") !== "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") throw new ApiError(415, "Kirim byte XLSX asli dengan Content-Type workbook XLSX.");
      const url = new URL(request.url), action = url.searchParams.get("action");
      if (!["preview", "stage", "import-draft", "import-bank"].includes(action)) throw new ApiError(400, "Action impor tidak dikenal.");
      const fileName = url.searchParams.get("fileName");
      if (!fileName || !/^.{1,180}\.xlsx$/i.test(fileName) || /[\x00-\x1f\\/]/.test(fileName)) throw new ApiError(400, "Nama file XLSX tidak valid.");
      const bytes = await readBoundedBody(request, WYOGAP_LIMITS.bytes);
      let result;
      try { result = parseWyogapFull(bytes, fileName); } catch (e) { throw new ApiError(422, e.message); }
      const source = { fileName, byteLength: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
      if (action === "preview") return jsonResponse({ success: true, data: { ...result, source } });
      if (result.issues.length) return jsonResponse({ success: false, message: "Validasi server gagal; tidak ada penyimpanan parsial.", data: { issues: result.issues } }, 422);
      if (action === "import-bank") {
        const mode = request.headers.get("x-wyogap-mode") || "DRAFT";
        if (request.headers.get("x-import-confirmation") !== `IMPORT BANK ${mode}`) throw new ApiError(400, "Konfirmasi eksplisit sesuai mode diperlukan.");
        if (mode === "PUBLISH_ALL") for (const permission of WYOGAP_PUBLISH_PERMISSIONS) {
          const check = await requireAdminPermission(request, permission);
          if (!check.allowed) return accessResponse(check);
        }
        let prepared;
        try {
          const mapping = request.headers.get("x-wyogap-mapping") || "{}", rights = request.headers.get("x-wyogap-rights") || "{}";
          if (mapping.length > 1000 || rights.length > 16000) throw new Error("Metadata terlalu besar.");
          prepared = prepareWyogapBank(result, JSON.parse(mapping), mode, JSON.parse(rights));
        } catch (e) { throw new ApiError(422, e.message); }
        if (prepared.issues.length) return jsonResponse({ success: false, message: "Lengkapi metadata atau perbaiki sumber sesuai ringkasan; tidak ada data disimpan.", data: { issues: prepared.issues, issueGroups: summarizeWyogapIssues(prepared.issues) } }, 422);
        const capability = await access.supabase.rpc("wyogap_bank_capability_v2");
        if (capability.error || capability.data?.contract !== WYOGAP_BANK_CONTRACT || !capability.data?.modes?.includes(mode)) throw new ApiError(409, "Kontrak Bank Wyogap V2 belum tersedia/cocok; belum ada data disimpan.");
        const payload = { ...prepared, confirmation: `IMPORT BANK ${mode}`, source, archive: result, originalBase64: Buffer.from(bytes).toString("base64") };
        if (Buffer.byteLength(JSON.stringify(payload)) > 100000000) throw new ApiError(422, "Arsip melampaui batas 100 MB.");
        const { data, error } = await access.supabase.rpc("import_wyogap_bank_v2", { p_payload: payload });
        if (["23505", "22023"].includes(error?.code)) throw new ApiError(409, "Konflik kode/receipt/mode/hak; seluruh transaksi dibatalkan tanpa overwrite.");
        if (error?.code === "42501") throw new ApiError(403, "Izin publikasi/impor tidak mencukupi.");
        if (error) throw new ApiError(502, "Impor tidak dikonfirmasi. Periksa receipt sebelum retry manual; tidak ada retry otomatis.");
        const receiptRights = data?.rights;
        const rightsMatch = receiptRights && typeof receiptRights === "object" && !Array.isArray(receiptRights) && Object.keys(receiptRights).length === Object.keys(prepared.rights).length && Object.entries(prepared.rights).every(([k,v]) => receiptRights[k] === v);
        if (data?.success !== true || data.contract !== WYOGAP_BANK_CONTRACT || data.mode !== mode || !rightsMatch || data.sha256 !== source.sha256 || data.status !== (mode === "PUBLISH_ALL" ? "PUBLISHED" : "DRAFT") || data.activation !== (mode === "PUBLISH_ALL") || typeof data.batch_id !== "string" || Object.entries(result.counts).some(([k,v]) => data.counts?.[k] !== v)) throw new ApiError(502, "Respons ambigu; periksa receipt. Tidak ada retry otomatis.");
        return jsonResponse({ success: true, data });
      }
      if (action === "import-draft") {
        if (request.headers.get("x-import-confirmation") !== "IMPORT BANK DRAFT") throw new ApiError(400, "Konfirmasi IMPORT BANK DRAFT diperlukan.");
        const mappingHeader = request.headers.get("x-wyogap-mapping") || "{}";
        if (mappingHeader.length > 1000) throw new ApiError(400, "Mapping terlalu besar.");
        let draft;
        try { draft = prepareWyogapDraft(result, JSON.parse(mappingHeader)); } catch (e) { throw new ApiError(422, e.message); }
        if (draft.issues.length) return jsonResponse({ success: false, message: "Mapping/validasi DRAFT gagal; tidak ada data disimpan.", data: { issues: draft.issues, issueGroups: summarizeWyogapIssues(draft.issues) } }, 422);
        const capability = await access.supabase.rpc("wyogap_draft_capability");
        if (capability.error || capability.data?.contract !== WYOGAP_DRAFT_CONTRACT || capability.data?.activation !== false) throw new ApiError(409, "Kontrak Bank Soal DRAFT V1 belum tersedia/cocok. Migration harus ditelaah dan diterapkan terpisah; belum ada data disimpan.");
        const payload = { ...draft, source, archive: result, originalBase64: Buffer.from(bytes).toString("base64") };
        if (Buffer.byteLength(JSON.stringify(payload)) > 100000000) throw new ApiError(422, "Arsip hasil parsing melampaui batas 100 MB.");
        const { data, error } = await access.supabase.rpc("import_wyogap_draft_v1", { p_payload: payload });
        if (error?.code === "23505") throw new ApiError(409, "Kode soal sudah ada. Tidak ada data ditimpa; seluruh transaksi dibatalkan.");
        if (error) throw new ApiError(502, "Impor DRAFT tidak dikonfirmasi. Periksa receipt berdasarkan hash, actor, dan mapping sebelum retry manual.");
        if (data?.success !== true || data.contract !== WYOGAP_DRAFT_CONTRACT || data.sha256 !== source.sha256 || data.status !== "DRAFT" || data.activation !== false || typeof data.batch_id !== "string" || Object.entries(result.counts).some(([k, v]) => data.counts?.[k] !== v)) throw new ApiError(502, "Respons DRAFT ambigu; tidak ada retry otomatis. Periksa receipt impor.");
        return jsonResponse({ success: true, data });
      }
      if (request.headers.get("x-import-confirmation") !== "STAGE DRAFT") throw new ApiError(400, "Konfirmasi STAGE DRAFT diperlukan.");
      const client = access.supabase;
      const capability = await client.rpc("wyogap_staging_capability");
      if (capability.error || capability.data?.contract !== WYOGAP_CONTRACT || capability.data?.activation !== false) throw new ApiError(409, WYOGAP_SETUP_MESSAGE);
      const { data, error } = await client.rpc("stage_wyogap_workbook_v1", { p_payload: { ...result, source, originalBase64: Buffer.from(bytes).toString("base64") } });
      if (error) throw new ApiError(502, "Penyimpanan staging tidak dikonfirmasi. Periksa riwayat batch berdasarkan SHA-256 sebelum mencoba ulang; transaksi RPC bersifat atomik.");
      if (data?.success !== true || data.contract !== WYOGAP_CONTRACT || data.sha256 !== source.sha256 || data.status !== "DRAFT" || data.activation !== false || typeof data.batch_id !== "string" || Object.entries(result.counts).some(([k, v]) => data.counts?.[k] !== v)) throw new ApiError(502, "Respons staging ambigu; periksa batch dengan SHA-256. Tidak ada retry otomatis.");
      return jsonResponse({ success: true, data });
    } catch (e) { return safeErrorResponse(e); }
  };
}
