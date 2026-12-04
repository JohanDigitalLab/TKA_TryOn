// Selective contract from b86823f STUDENT_PROFILE + update_student_profile.
import { studentContext } from "./dashboard.mjs";
export const PROFILE_COLUMNS = "full_name, nickname, avatar_url, education_level, nisn, wa_number, account_type, is_managed, profile_completed";
export function profileContractError(error) {
  if (["42703", "42883", "42P01", "PGRST202", "PGRST203", "PGRST204"].includes(error?.code)) {
    return new Error("Kontrak profil belum tersedia atau schema cache belum cocok. Minta pengelola memverifikasi kolom profil dan signature update_student_profile enam parameter dari baseline. Tidak ada perubahan tersimpan; jangan memakai pembaruan tabel langsung.");
  }
  return error instanceof Error ? error : new Error(error?.message || "Profil belum berhasil diproses.");
}
export async function loadStudentProfile(client, user) {
  const { data, error } = await client.from("profiles").select(PROFILE_COLUMNS).eq("id", user.id).maybeSingle();
  if (error) throw profileContractError(error);
  if (!data) throw new Error("Profil akun belum tersedia. Hubungi pengelola; halaman ini tidak membuat profil otomatis.");
  return { profile: data, email: user.email || "", canEdit: studentContext(data).canEditProfile };
}
const nullable = value => String(value ?? "").trim() || null;
export function studentProfileRequest(profile, form) {
  if (!studentContext(profile).canEditProfile) throw new Error("Profil siswa kelolaan hanya dapat diperbarui oleh pengelola sekolah melalui alur yang berwenang.");
  const name = String(form.full_name || "").trim();
  const nickname = nullable(form.nickname);
  const level = nullable(form.education_level);
  const nisn = nullable(form.nisn);
  let wa = nullable(form.wa_number)?.replace(/[^0-9+]/g, "") || null;
  if (wa?.startsWith("00")) wa = `+${wa.slice(2)}`;
  else if (wa?.startsWith("0")) wa = `+62${wa.slice(1)}`;
  if (name.length < 2 || name.length > 160) throw new Error("Nama lengkap harus 2–160 karakter.");
  if (nickname && nickname.length > 50) throw new Error("Nama panggilan maksimal 50 karakter.");
  if (level && !["sd", "smp", "sma"].includes(level)) throw new Error("Pilih jenjang sd, smp, atau sma.");
  if (nisn && !/^\d{10}$/.test(nisn)) throw new Error("NISN harus tepat 10 digit.");
  if (wa && !/^\+62[1-9][0-9]{6,13}$/.test(wa)) throw new Error("Nomor WhatsApp tidak valid. Contoh: 081234567890.");
  return { name: "update_student_profile", args: {
    p_full_name: name, p_nickname: nickname,
    // Existing avatar is preserved. Storage upload stays unavailable until policies are verified.
    p_avatar_url: nullable(profile.avatar_url), p_education_level: level, p_nisn: nisn, p_wa_number: wa,
  } };
}
export async function saveStudentProfile(client, user, original, form) {
  // Recheck identity and permissions immediately before a single mutation. No table fallback/retry.
  const { data, error } = await client.auth.getUser();
  if (error) throw error;
  if (!data?.user || data.user.id !== user.id) throw new Error("Akun berubah. Muat ulang profil sebelum menyimpan.");
  const latest = await loadStudentProfile(client, data.user);
  if (JSON.stringify(latest.profile) !== JSON.stringify(original)) throw new Error("Profil berubah. Muat ulang sebelum menyimpan agar perubahan lain tidak tertimpa.");
  const request = studentProfileRequest(latest.profile, form);
  const result = await client.rpc(request.name, request.args);
  if (result.error) throw profileContractError(result.error);
  if (result.data?.user_id !== user.id || typeof result.data?.profile_completed !== "boolean") throw new Error("Respons simpan profil belum terverifikasi. Muat ulang untuk memeriksa hasil sebelum mencoba lagi.");
  return result.data;
}
