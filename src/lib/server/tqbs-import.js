import { readSpreadsheet, SPREADSHEET_LIMITS } from "../import/spreadsheet.js";
import { parseTqbsWorkbook, buildTqbsPayload } from "../import/tqbs-workbook.js";
import { ApiError, jsonResponse, readBoundedBody } from "./http.mjs";

export async function importTqbsFile(request, supabase) {
  const bytes = await readBoundedBody(request, SPREADSHEET_LIMITS.bytes + 1024 * 1024);
  let form;
  try {
    form = await new Response(bytes, { headers: { "Content-Type": request.headers.get("content-type") || "" } }).formData();
  } catch {
    throw new ApiError(400, "Unggahan file tidak valid.");
  }
  const file = form.get("file");
  if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") throw new ApiError(400, "Pilih file Excel TQBS terlebih dahulu.");
  if (!/\.(xlsx|xls)$/i.test(file.name)) throw new ApiError(400, "Impor langsung TQBS hanya mendukung Excel XLSX atau XLS.");
  if (!file.size || file.size > SPREADSHEET_LIMITS.bytes) throw new ApiError(413, "File Excel harus berisi data dan maksimal 10 MB.");
  let result;
  try {
    result = parseTqbsWorkbook(readSpreadsheet(await file.arrayBuffer()), file.name);
  } catch (error) {
    throw new ApiError(400, error.message || "Workbook TQBS tidak dapat dibaca.");
  }
  if (result.counts.ERROR) return jsonResponse({ success: false, message: `Impor dibatalkan: ${result.counts.ERROR} kesalahan validasi. Perbaiki file lalu unggah ulang.`, data: { issues: result.issues, counts: result.counts } }, 422);
  const { data, error } = await supabase.rpc("save_question_import_batch", { p_payload: buildTqbsPayload(result) });
  if (error) {
    if (["42501", "28000"].includes(error.code)) throw new ApiError(403, "Izin impor tidak tersedia atau akun tidak aktif.");
    if (error.code === "23505" || /sudah ada|duplikat/i.test(error.message || "")) throw new ApiError(409, "ID soal atau stimulus sudah ada di database. Gunakan ID baru atau keluarkan data duplikat dari workbook. Tidak ada data batch ini yang disimpan.");
    console.error("TQBS database import failed:", error.code);
    throw new ApiError(400, "Database menolak impor TQBS. Periksa nilai kolom dan kesesuaian template. Tidak ada data batch ini yang disimpan.");
  }
  if (!data?.success) throw new ApiError(500, "Database tidak mengonfirmasi hasil impor. Periksa bank soal sebelum mencoba kembali.");
  return jsonResponse({ success: true, data, message: "Soal TQBS berhasil masuk ke bank soal sebagai DRAFT, menunggu telaah akademik." });
}
