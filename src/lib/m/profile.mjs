// Logika murni layar ubah profil siswa (RPC update_student_profile).

export const AVATAR_BUCKET = "avatars";
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp"];

export function initialsOf(name) {
  return (
    String(name || "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "S"
  );
}

/** Path objek di bucket avatars dari URL publik (untuk menghapus avatar lama). */
export function avatarPathOf(url) {
  const value = String(url || "");
  const marker = `/${AVATAR_BUCKET}/`;
  const index = value.indexOf(marker);
  if (index === -1) return null;
  try {
    return decodeURIComponent(value.slice(index + marker.length));
  } catch {
    return null;
  }
}

/** Pesan galat pertama bila isian tidak valid, selain itu null. */
export function validateProfileForm(form) {
  if (String(form.full_name || "").trim().length < 2) return "Nama lengkap minimal 2 karakter.";
  const nisn = String(form.nisn || "").trim();
  if (nisn && !/^[0-9]{10}$/.test(nisn)) return "NISN harus tepat 10 digit angka.";
  return null;
}

export function validateAvatarFile(file) {
  if (!AVATAR_TYPES.includes(file?.type)) return "Format avatar harus PNG, JPG, atau WEBP.";
  if (file.size > AVATAR_MAX_BYTES) return "Ukuran avatar maksimal 2 MB.";
  return null;
}

export function avatarExtension(type) {
  return type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
}

/** Argumen RPC update_student_profile; isian kosong menjadi null seperti di web. */
export function profileRpcArgs(form) {
  return {
    p_full_name: String(form.full_name || "").trim(),
    p_nickname: String(form.nickname || "").trim() || null,
    p_avatar_url: String(form.avatar_url || "").trim() || null,
    p_education_level: form.education_level || null,
    p_nisn: String(form.nisn || "").trim() || null,
    p_wa_number: String(form.wa_number || "").trim() || null,
  };
}

/** Kelengkapan profil untuk pengingat di layar ubah. */
export function profileChecklist(form) {
  return [
    { label: "Nama lengkap", done: String(form.full_name || "").trim().length > 0 },
    { label: "Email", done: String(form.email || "").trim().length > 0 },
    { label: "Nomor WhatsApp", done: String(form.wa_number || "").trim().length > 0 },
    { label: "Jenjang pendidikan", done: ["sd", "smp", "sma"].includes(form.education_level) },
  ];
}

/** Tombol Perbarui hanya untuk siswa mandiri; siswa binaan sekolah datanya dikelola sekolah. */
export function canEditProfile(profile) {
  return profile?.is_managed !== true;
}
