import assert from "node:assert/strict";
import test from "node:test";
import {
  avatarExtension,
  avatarPathOf,
  canEditProfile,
  initialsOf,
  profileChecklist,
  profileRpcArgs,
  validateAvatarFile,
  validateProfileForm,
} from "../src/lib/m/profile.mjs";

test("initialsOf", () => {
  assert.equal(initialsOf("rina putri lestari"), "RP");
  assert.equal(initialsOf(""), "S");
  assert.equal(initialsOf(null), "S");
});

test("avatarPathOf mengambil path di bucket avatars", () => {
  assert.equal(avatarPathOf("https://x.supabase.co/storage/v1/object/public/avatars/u1/123.png"), "u1/123.png");
  assert.equal(avatarPathOf("https://x/avatars/a%20b/c.jpg"), "a b/c.jpg");
  assert.equal(avatarPathOf("https://x/other/file.png"), null);
  assert.equal(avatarPathOf(""), null);
});

test("validateProfileForm", () => {
  assert.equal(validateProfileForm({ full_name: "A", nisn: "" }), "Nama lengkap minimal 2 karakter.");
  assert.equal(validateProfileForm({ full_name: "Rina", nisn: "123" }), "NISN harus tepat 10 digit angka.");
  assert.equal(validateProfileForm({ full_name: "Rina", nisn: "1234567890" }), null);
  assert.equal(validateProfileForm({ full_name: "Rina", nisn: " " }), null);
});

test("validateAvatarFile dan avatarExtension", () => {
  assert.equal(validateAvatarFile({ type: "image/gif", size: 10 }), "Format avatar harus PNG, JPG, atau WEBP.");
  assert.equal(validateAvatarFile({ type: "image/png", size: 3 * 1024 * 1024 }), "Ukuran avatar maksimal 2 MB.");
  assert.equal(validateAvatarFile({ type: "image/webp", size: 1000 }), null);
  assert.equal(avatarExtension("image/png"), "png");
  assert.equal(avatarExtension("image/webp"), "webp");
  assert.equal(avatarExtension("image/jpeg"), "jpg");
});

test("profileRpcArgs memakai kunci RPC dan mengubah kosong menjadi null", () => {
  assert.deepEqual(
    profileRpcArgs({ full_name: " Rina ", nickname: " ", avatar_url: "", education_level: "", nisn: "1234567890", wa_number: "0812" }),
    { p_full_name: "Rina", p_nickname: null, p_avatar_url: null, p_education_level: null, p_nisn: "1234567890", p_wa_number: "0812" },
  );
});

test("profileChecklist dan canEditProfile", () => {
  const list = profileChecklist({ full_name: "Rina", email: "", wa_number: "0812", education_level: "sma" });
  assert.deepEqual(list.map((item) => item.done), [true, false, true, true]);
  assert.equal(canEditProfile({ is_managed: false }), true);
  assert.equal(canEditProfile({}), true);
  assert.equal(canEditProfile({ is_managed: true }), false);
});
