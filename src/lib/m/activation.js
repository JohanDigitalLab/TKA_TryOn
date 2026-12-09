import { formatWhatsAppMessage } from "@/lib/student/whatsapp-message.mjs";
import { supabase } from "@/lib/supabase";

export const PLANS = {
  student: { messageSetting: "WA_MSG_SISWA" },
  school: { messageSetting: "WA_MSG_SEKOLAH" },
};

function normalizeWhatsAppNumber(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
}

/** Sama dengan alur aktivasi di /student: nomor & pesan dari RPC get_setting, lalu buka wa.me. */
export async function openActivationWhatsApp(planKey) {
  const plan = PLANS[planKey];
  if (!plan) return false;
  const [{ data: numberData }, { data: messageData }] = await Promise.all([
    supabase.rpc("get_setting", { p_name: "WA_NUMBER" }),
    supabase.rpc("get_setting", { p_name: plan.messageSetting }),
  ]);
  const number = normalizeWhatsAppNumber(numberData);
  if (!number) return false;
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData?.user) return false;
  const { data: profileData, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userData.user.id)
    .maybeSingle();
  if (profileError) return false;
  const message = formatWhatsAppMessage(messageData, { ...profileData, email: userData.user.email || "" }).trim();
  window.open(`https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ""}`, "_blank", "noopener,noreferrer");
  return true;
}
