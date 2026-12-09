"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const MobileUserContext = createContext(null);
export const useMobileUser = () => useContext(MobileUserContext);

const PROFILE_COLUMNS = "account_type, is_managed, is_subscribed, full_name, nickname, avatar_url, education_level, profile_completed, xp_score";

/**
 * Guard area /m: wajib login. Belum login -> /m/login.
 * v1 hanya untuk akun siswa; akun lain melihat layar penjelasan. Otorisasi sebenarnya tetap RLS/RPC.
 */
export default function MobileGuard({ children }) {
  const router = useRouter();
  const [state, setState] = useState({ status: "checking", user: null, profile: null });

  // Muat ulang profil (XP, nama, langganan) setelah berubah di tempat lain.
  const reload = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    if (!data?.user) return;
    const { data: profile } = await supabase.from("profiles").select(PROFILE_COLUMNS).eq("id", data.user.id).maybeSingle();
    if (profile) setState((current) => ({ ...current, profile }));
  }, []);

  useEffect(() => {
    let active = true;

    async function check() {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (!active) return;
        if (error || !data?.user) {
          setState({ status: "denied", user: null, profile: null });
          router.replace("/m/login");
          return;
        }
        const { data: profile } = await supabase
          .from("profiles")
          .select(PROFILE_COLUMNS)
          .eq("id", data.user.id)
          .maybeSingle();
        if (!active) return;
        const type = String(profile?.account_type || "").toUpperCase();
        setState({ status: type === "STUDENT" ? "allowed" : "not-student", user: data.user, profile: profile || {} });
      } catch {
        if (!active) return;
        setState({ status: "denied", user: null, profile: null });
        router.replace("/m/login");
      }
    }

    void check();
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") router.replace("/m/login");
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [router]);

  if (state.status === "denied") {
    return (
      <div className="grid flex-1 place-items-center p-6 text-center" role="status">
        <p className="text-sm font-semibold text-slate-500">Memuat…</p>
      </div>
    );
  }

  if (state.status === "not-student") {
    return (
      <div className="grid flex-1 place-items-center p-6 text-center">
        <div className="max-w-xs space-y-4">
          <p className="text-4xl" aria-hidden="true">🎓</p>
          <h1 className="text-lg font-extrabold">Aplikasi khusus siswa</h1>
          <p className="text-sm text-slate-600">
            Akun ini bukan akun siswa. Fitur sekolah dan admin tersedia di versi web.
          </p>
          <button
            type="button"
            onClick={async () => {
              await supabase.auth.signOut();
              router.replace("/m/login");
            }}
            className="w-full rounded-full bg-indigo-600 px-5 py-3 text-sm font-bold text-white"
          >
            Keluar
          </button>
        </div>
      </div>
    );
  }

  return (
    <MobileUserContext.Provider value={{ user: state.user, profile: state.profile, reload }}>
      {children}
      {state.status === "checking" && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-[#F8F7FF] p-6 text-center dark:bg-[#0b1220]" role="status">
          <p className="text-sm font-semibold text-slate-500">Memuat…</p>
        </div>
      )}
    </MobileUserContext.Provider>
  );
}
