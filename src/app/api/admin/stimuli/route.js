import { getBearerToken, getUser } from "@/lib/server/auth";
import { sanitizeLearningMaterial } from "@/lib/admin/learning-material.mjs";

const reply = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  try {
    const identity = await getUser(getBearerToken(request));
    if (!identity) return reply({ message: "Sesi tidak valid." }, 401);

    const [{ data: profile, error: profileError }, { data: roleRow, error: roleError }] =
      await Promise.all([
        identity.supabase
          .from("profiles")
          .select("account_type,account_status")
          .eq("id", identity.user.id)
          .single(),
        identity.supabase
          .from("user_global_roles")
          .select("role")
          .eq("user_id", identity.user.id)
          .eq("role", "super_admin")
          .maybeSingle(),
      ]);

    if (
      profileError ||
      roleError ||
      profile?.account_type !== "ADMIN" ||
      profile.account_status !== "active" ||
      !roleRow
    ) {
      return reply({ message: "Hanya super admin yang dapat mengakses halaman ini." }, 403);
    }

    const body = await request.json();
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      !["metadata", "search", "save"].includes(body.action)
    ) {
      return reply({ message: "Tindakan tidak valid." }, 400);
    }

    if (
      body.offset !== undefined &&
      (!Number.isSafeInteger(body.offset) || body.offset < 0 || body.offset > 2147483647)
    ) {
      return reply({ message: "Pagination tidak valid." }, 400);
    }
    if (
      body.filters !== undefined &&
      (!body.filters || typeof body.filters !== "object" || Array.isArray(body.filters))
    ) {
      return reply({ message: "Filter tidak valid." }, 400);
    }

    let payload = body;
    if (body.action === "save") {
      if (!body.id || typeof body.id !== "string") {
        return reply({ message: "ID stimulus wajib diisi." }, 400);
      }
      payload = {
        id: body.id,
        stimulus_type: body.stimulus_type,
        title: String(body.title || "").trim(),
        content_text: sanitizeLearningMaterial(String(body.content_text || "")),
        file_url: String(body.file_url || "").trim(),
        media_description: String(body.media_description || "").trim(),
        source_reference: String(body.source_reference || "").trim(),
        usage_rights: body.usage_rights,
      };
    } else if (body.action === "search") {
      payload = {
        search: String(body.search || "").trim(),
        filters: body.filters || {},
        offset: body.offset ?? 0,
      };
    }

    const { data, error: failure } = await identity.supabase.rpc("admin_stimuli", {
      p_action: body.action,
      p_payload: payload,
    });
    if (failure) {
      return reply(
        { message: failure.message },
        failure.code === "42501" ? 403 : failure.code === "40001" ? 409 : 400,
      );
    }
    return reply(data);
  } catch (error) {
    return reply({ message: error.message || "Permintaan gagal." }, 400);
  }
}
