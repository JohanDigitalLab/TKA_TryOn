import { requireSuperAdmin } from "@/lib/server/auth";
import { getAdminClient } from "@/lib/server/supabase-admin";

const reply = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const rpcMessage = (failure, fallback) =>
  failure?.code === "42501" ? "Hanya super admin yang dapat menjalankan aksi ini." : failure?.message || fallback;

const TEST_PASSWORD = process.env.STRESS_TEST_PASSWORD || "2wsxZAQ!";
const seqFor = (n) => (n <= 9999 ? String(n).padStart(4, "0") : String(n));
const emailFor = (n) => `test-user-${seqFor(n)}@jejakku.id`;

export async function POST(request) {
  try {
    const guard = await requireSuperAdmin(request);
    if (!guard.allowed) return reply({ message: guard.message }, guard.status);

    const body = await request.json().catch(() => null);
    const action = body?.action;

    if (action === "list") {
      const limit = Number.isSafeInteger(body.limit) ? Math.min(Math.max(body.limit, 1), 500) : 100;
      const offset = Number.isSafeInteger(body.offset) && body.offset >= 0 ? body.offset : 0;
      const search = typeof body.search === "string" ? body.search.trim().slice(0, 100) : null;
      const { data, error } = await guard.supabase.rpc("test_list_users", {
        p_limit: limit,
        p_offset: offset,
        p_search: search || null,
      });
      if (error) {
        return reply(
          { message: rpcMessage(error, "Gagal memuat daftar test user.") },
          error.code === "PGRST202" || error.code === "42883"
            ? 500
            : error.code === "42501"
              ? 403
              : 400,
        );
      }
      return reply(data ?? { rows: [], total: 0, limit, offset });
    }

    if (action === "create") {
      const total = Number(body?.total);
      if (!Number.isSafeInteger(total) || total < 1 || total > 500) {
        return reply({ message: "Jumlah per permintaan harus antara 1 dan 500 (halaman mengirim per batch)." }, 400);
      }
      const admin = getAdminClient();
      if (!admin) {
        return reply(
          { message: "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di environment server." },
          500,
        );
      }

      // Buat akun lewat GoTrue Admin API (bukan insert SQL manual) supaya
      // identities/emails/password hash dibuat konsisten -> login pasti berfungsi.
      const { data: seqData, error: seqError } = await guard.supabase.rpc("test_next_seq");
      if (seqError) return reply({ message: rpcMessage(seqError, "Gagal membaca running number.") }, 400);
      let seq = Number(seqData) || 1;
      const fromSeq = seq;
      let created = 0;
      let skipped = 0;
      let failed = null;
      for (; seq <= 10000 && seq < fromSeq + total; seq += 1) {
        const email = emailFor(seq);
        // Semua test user jenjang SD (konsisten dengan konfigurasi TKA yang diuji).
        const educationLevel = "sd";
        const result = await admin.auth.admin.createUser({
          email,
          password: TEST_PASSWORD,
          email_confirm: true,
          user_metadata: {
            full_name: `Test User ${seqFor(seq)}`,
            registration_method: "independent",
            education_level: educationLevel,
          },
        });
        if (result.error) {
          if (/already|exists/i.test(result.error.message || "")) skipped += 1;
          else {
            failed = `${email}: ${result.error.message}`;
            break;
          }
        } else {
          created += 1;
        }
      }

      // Samakan kolom profil (STUDENT, is_subscribed, profile_completed, jenjang).
      const { error: syncError } = await guard.supabase.rpc("test_sync_profiles");
      if (syncError) {
        return reply(
          { message: rpcMessage(syncError, "Akun dibuat tetapi profil test user gagal disinkronkan.") },
          400,
        );
      }
      if (failed) {
        return reply(
          { message: `Gagal membuat ${failed}`, created, skipped, from_seq: fromSeq, to_seq: seq - 1 },
          500,
        );
      }
      return reply({
        success: true,
        created,
        skipped,
        from_seq: fromSeq,
        to_seq: seq - 1,
        remaining_quota: Math.max(0, 10000 - (seq - 1)),
      });
    }

    if (action === "destroy") {
      const limit = Number.isSafeInteger(body?.limit) ? Math.min(Math.max(body.limit, 1), 5000) : 1000;
      const { data, error } = await guard.supabase.rpc("test_destroy_users", { p_limit: limit });
      if (error) return reply({ message: rpcMessage(error, "Gagal menghapus test user.") }, 400);
      return reply(data ?? { success: true });
    }

    return reply({ message: "Tindakan tidak valid." }, 400);
  } catch (error) {
    return reply({ message: error?.message || "Permintaan gagal." }, 400);
  }
}
