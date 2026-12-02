"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { getHomeHref } from "@/lib/dashboard/home-href.mjs";
import { loadTryoutAccess, TRYOUT_LIMIT_MESSAGE } from "@/lib/student/tryout-access.mjs";

import PageLoading from "@/components/page-loading";
import { usePortalVerification } from "@/components/portal-guard";

export default function TryoutAccessGuard({ children, feature = "TRYOUT" }) {
  const portal = usePortalVerification();
  const portalStatus = portal?.status;
  const portalUser = portal?.user;
  const [access, setAccess] = useState({ status: "loading", profile: null });
  useEffect(() => {
    if (portalStatus && portalStatus !== "allowed") return;
    let active = true;
    let generation = 0;
    async function verify(verifiedUser = null) {
      const version = ++generation;
      setAccess({ status: "loading", profile: null });
      try {
        const result = await loadTryoutAccess(supabase, verifiedUser, feature);
        if (active && version === generation) setAccess(result);
      } catch {
        if (active && version === generation) setAccess({ status: "error", profile: null });
      }
    }
    void verify(portalUser);
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      // Initial verification above already covers subscription initialization.
      if (event === "INITIAL_SESSION") return;
      // Defer Supabase queries out of the auth callback to avoid auth-lock deadlocks.
      ++generation;
      setAccess({ status: "loading", profile: null });
      queueMicrotask(() => { if (active) void verify(); });
    });
    return () => { active = false; ++generation; listener.subscription.unsubscribe(); };
  }, [portalStatus, portalUser, feature]);

  // Portal owns the only loader during authentication; never mount the quiz here.
  if (portalStatus && portalStatus !== "allowed") return null;
  if (access.status === "allowed") return children;
  if (access.status === "loading") return <PageLoading />;
  if (access.status !== "blocked") return (
    <main className="min-h-screen bg-slate-100 grid place-items-center p-6">
      <section aria-label="Akses fitur belum tersedia" className="w-full max-w-lg text-center">
        <p className="text-lg font-semibold text-slate-800">Akses fitur belum dapat diverifikasi. Silahkan muat ulang halaman untuk mencoba kembali.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => window.location.reload()} className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white">Muat ulang halaman</button>
          <Link href={getHomeHref(access.profile)} className="rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-700">Kembali Home</Link>
        </div>
      </section>
    </main>
  );
  return (
    <main className="min-h-screen bg-slate-100">
      <section role="dialog" aria-modal="true" aria-label="Akses fitur"
        className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/60 p-6 backdrop-blur-sm">
        <div className="w-full max-w-lg rounded-2xl bg-white p-8 text-center shadow-xl">
          <p className="text-lg font-semibold text-slate-800">
            {TRYOUT_LIMIT_MESSAGE}
          </p>
          <Link href={getHomeHref(access.profile)} className="mt-6 inline-flex rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white">Kembali Home</Link>
        </div>
      </section>
    </main>
  );
}
