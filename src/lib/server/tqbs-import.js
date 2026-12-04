// Owner flow adapted from 9edb3e2; engine dependency is NOT present in repository.
import { parseTqbsWorkbook, buildTqbsPayload, workbookFromTqbsMatrices } from "../import/tqbs-workbook.js";
import { ApiError, accessResponse, jsonResponse, readBoundedBody, safeErrorResponse } from "./http.mjs";

export const TQBS_BODY_LIMIT = 12 * 1024 * 1024;
export const TQBS_BACKEND_BLOCKER = "Backend TQBS belum tersedia: definisi engine save_question_import_batch dan dukungan metadata belum terverifikasi. Minta administrator menelaah engine, wrapper transaksi, permission dan pemetaan metadata. Preview tetap tersedia; tidak ada mutasi atau fallback legacy yang dijalankan.";

// No speculative capability RPC, no service role, no invented backend contract.
// A future production adapter requires separate engine audit and approved integration.
export async function persistTqbsBatch(payload, mode, confirmation, backend = null) {
  if (!backend) throw new ApiError(503, TQBS_BACKEND_BLOCKER);
  // Dependency double seam ONLY; this is not a Supabase RPC signature.
  const data = await backend({ payload: structuredClone(payload), mode, confirmation });
  if (data?.success !== true || typeof data.batch_id !== "string" || !data.batch_id ||
      data.import_mode !== mode || data.publication_status !== (mode === "publish" ? "PUBLISHED" : "DRAFT") ||
      data.questions_imported !== payload.sheets.SOAL.length || data.questions_failed !== 0 ||
      data.questions_published !== (mode === "publish" ? payload.sheets.SOAL.length : 0)) {
    throw new ApiError(502, "Hasil backend tidak sesuai kontrak atau ambigu. Periksa bank soal dan riwayat batch sebelum mencoba lagi; jangan retry otomatis.");
  }
  return data;
}

// Injection is explicit for behavioral tests; production supplies only the real guard.
export function createTqbsPost({ requireAdminPermission, backend = null }) {
  return async function POST(request) {
    try {
      const access = await requireAdminPermission(request, "bank_soal.import");
      if (!access.allowed) return accessResponse(access);
      if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers.get("content-type") || "")) throw new ApiError(415, "Gunakan JSON UTF-8 untuk empat sheet TQBS.");
      const bytes = await readBoundedBody(request, TQBS_BODY_LIMIT);
      let body;
      try { body = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); }
      catch { throw new ApiError(400, "Body JSON UTF-8 tidak valid."); }
      const keys = ["fileName", "sheets", "mode", "rightsConfirmed", "confirmation"];
      if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).length !== keys.length || keys.some(key => !Object.hasOwn(body, key)) ||
          typeof body.fileName !== "string" || !/^.{1,180}\.(xlsx|xls)$/i.test(body.fileName) || /[\x00-\x1f\\/]/.test(body.fileName) ||
          !["draft", "publish"].includes(body.mode) || typeof body.rightsConfirmed !== "boolean" || typeof body.confirmation !== "string") throw new ApiError(400, "Schema request TQBS tidak valid; mode, filename dan empat sheet wajib eksplisit.");
      if (body.mode === "publish") {
        for (const permission of ["bank_soal.view", "bank_soal.review", "bank_soal.moderate", "bank_soal.publish"]) {
          const publication = await requireAdminPermission(request, permission);
          if (!publication.allowed) return accessResponse(publication);
          if (publication.user?.id !== access.user?.id) throw new ApiError(403, "Identitas berubah saat memeriksa publikasi. Login ulang.");
        }
        if (body.rightsConfirmed !== true || body.confirmation !== "TERBITKAN SEMUA") throw new ApiError(400, "Publikasi memerlukan pernyataan hak penggunaan dan konfirmasi TERBITKAN SEMUA.");
      } else if (body.confirmation !== "") throw new ApiError(400, "Draft tidak boleh membawa konfirmasi publikasi.");
      let result;
      try { result = parseTqbsWorkbook(workbookFromTqbsMatrices(body.sheets), body.fileName); }
      catch (error) { throw new ApiError(400, error.message); }
      if (result.counts.ERROR) return jsonResponse({ success: false, message: "Validasi TQBS gagal. Perbaiki workbook dan buat preview ulang.", data: { issues: result.issues, counts: result.counts } }, 422);
      const data = await persistTqbsBatch(buildTqbsPayload(result), body.mode, body.confirmation, backend);
      return jsonResponse({ success: true, data });
    } catch (error) { return safeErrorResponse(error); }
  };
}
