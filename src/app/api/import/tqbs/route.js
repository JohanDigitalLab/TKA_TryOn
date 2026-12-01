import { requireAdminPermission } from "@/lib/server/auth";
import { accessResponse, safeErrorResponse } from "@/lib/server/http.mjs";
import { importTqbsFile } from "@/lib/server/tqbs-import";

export const runtime = "nodejs";

export async function POST(request) {
  try {
    const access = await requireAdminPermission(request, "bank_soal.import");
    if (!access.allowed) return accessResponse(access);
    return await importTqbsFile(request, access.supabase);
  } catch (error) {
    return safeErrorResponse(error);
  }
}
