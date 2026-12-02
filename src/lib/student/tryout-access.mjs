export const TRYOUT_LIMIT_MESSAGE = "Anda sudah melebihi batasan mencoba fitur ini. Silahkan berlangganan untuk bisa menggunakan fitur ini lagi.";

function nonnegativeInteger(value) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (!/^\d+$/.test(String(value).trim())) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0 ? number : null;
}

export const ACCESS_FEATURES = Object.freeze({
  TRYOUT: Object.freeze({ counter: "tryout_counter", setting: "TRIAL_TRYOUT_COUNTER" }),
  GAMIFICATION: Object.freeze({ counter: "gamification_counter", setting: "TRIAL_GAMIFICATION_COUNTER" }),
});

// Default preserves the existing tryout API; unknown features fail closed.
export function evaluateTryoutAccess(profile, setting, feature = "TRYOUT") {
  const config = ACCESS_FEATURES[feature];
  if (!config) return "error";
  if (!profile || typeof profile.account_type !== "string" || !profile.account_type.trim()) return "error";
  if (profile.account_type.toUpperCase() === "ADMIN" || profile.is_subscribed === true) return "allowed";
  if (profile.is_subscribed !== false) return "error";
  const counter = nonnegativeInteger(profile[config.counter]);
  const limit = nonnegativeInteger(setting);
  if (counter === null || limit === null) return "error";
  return counter >= limit ? "blocked" : "allowed";
}

export async function loadTryoutAccess(client, verifiedUser = null, feature = "TRYOUT") {
  const config = ACCESS_FEATURES[feature];
  if (!config) throw new Error("Fitur akses tidak dikenali.");
  const { data: auth, error: authError } = verifiedUser
    ? { data: { user: verifiedUser }, error: null }
    : await client.auth.getUser();
  if (authError || !auth?.user) throw new Error("Sesi akun tidak dapat diverifikasi.");
  const { data: profile, error: profileError } = await client.from("profiles")
    .select(`account_type, is_subscribed, ${config.counter}, is_managed, school_id`)
    .eq("id", auth.user.id).single();
  if (profileError || !profile) throw new Error("Profil tidak dapat diverifikasi.");
  if (evaluateTryoutAccess(profile, null, feature) === "allowed") return { status: "allowed", profile };
  const { data: setting, error: settingError } = await client.rpc("get_setting", { p_name: config.setting, p_group: "SYSTEM" });
  if (settingError) throw new Error("Pengaturan akses tidak dapat diverifikasi.");
  return { status: evaluateTryoutAccess(profile, setting, feature), profile };
}
