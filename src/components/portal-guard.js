"use client";

import { createContext, useContext, useEffect, useState } from "react";
import PageLoading from "@/components/page-loading";

const PortalVerification = createContext(null);
export const usePortalVerification = () => useContext(PortalVerification);
import { supabase } from "@/lib/supabase";
import {
  getHomeHref,
  HOME_HREF_PROFILE_COLUMNS,
} from "@/lib/dashboard/home-href.mjs";

/**
 * Guard area portal (admin / school / student) di sisi klien.
 *
 * Aturan:
 * 1. Belum login (atau verifikasi sesi gagal) -> halaman utama "/".
 * 2. allowedTypes diisi dan account_type profil tidak termasuk daftar itu ->
 *    dashboard milik akun tersebut menurut getHomeHref(profil).
 * 3. allowedTypes kosong -> cukup terverifikasi login (mis. seluruh rute /student).
 *
 * Catatan rendering: selama "checking" children tetap dirender tetapi ditutupi
 * overlay opaque. Menyembunyikan children sepenuhnya membuat shell statis rute
 * dinamis kosong sehingga build Cache Components gagal
 * (blocking-prerender-metadata-runtime). Saat akses ditolak, children dilepas.
 *
 * Redirect memakai window.location.replace agar layout tidak menarik
 * next/navigation ke shell statis. Otorisasi sebenarnya tetap milik PostgreSQL
 * (RPC + RLS); guard ini lapisan UX.
 *
 * @param {{children: import("react").ReactNode, allowedTypes?: string[]}} props
 */
export default function PortalGuard({ children, allowedTypes }) {
  const [access, setAccess] = useState("checking"); // checking | allowed | denied
  const [verifiedUser, setVerifiedUser] = useState(null);
  // String stabil agar effect tidak berjalan ulang setiap render.
  const types = (Array.isArray(allowedTypes) ? allowedTypes : [])
    .map((type) => String(type || "").toUpperCase())
    .filter(Boolean)
    .join(",");

  useEffect(() => {
    let active = true;
    let generation = 0;
    let identity = null;
    const wanted = types ? types.split(",") : null;

    async function checkAccess() {
      const version = ++generation;
      try {
        // await lebih dulu agar tidak ada setState sinkron di body effect.
        await Promise.resolve();
        const { data, error } = await supabase.auth.getUser();
        if (!active || version !== generation) return;

        if (error || !data?.user || (identity && identity !== data.user.id)) {
          setAccess("denied");
          window.location.replace("/");
          return;
        }

        identity = data.user.id;
        setVerifiedUser(data.user);
        if (!wanted) {
          setAccess("allowed");
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select(HOME_HREF_PROFILE_COLUMNS)
          .eq("id", data.user.id)
          .maybeSingle();
        if (!active || version !== generation) return;

        const accountType = String(
          profileError ? "" : profile?.account_type || "",
        ).toUpperCase();

        if (wanted.includes(accountType)) {
          setAccess("allowed");
          return;
        }

        setAccess("denied");
        window.location.replace(getHomeHref(profile));
      } catch {
        if (!active || version !== generation) return;
        setAccess("denied");
        window.location.replace("/");
      }
    }

    void checkAccess();
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      const nextIdentity = session?.user?.id ?? null;
      // Refocus and token rotation do not change the owner of the portal.
      if (event !== "SIGNED_OUT" && !identity) { identity = nextIdentity; return; }
      if (event !== "SIGNED_OUT" && nextIdentity === identity) return;
      ++generation;
      identity = null;
      setVerifiedUser(null);
      setAccess("denied");
      // A real identity boundary must discard every portal child, not just a game.
      window.location.replace("/");
    });
    return () => {
      active = false;
      ++generation;
      listener.subscription.unsubscribe();
    };
  }, [types]);

  if (access === "denied") {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 p-5 text-center">
        <p role="status" className="font-semibold text-slate-600">
          Mengalihkan…
        </p>
      </main>
    );
  }

  return (
    <PortalVerification.Provider value={{ status: access, user: verifiedUser }}>
      {children}
      {access === "checking" && (
        <PageLoading overlay />
      )}
    </PortalVerification.Provider>
  );
}
