"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { getHomeHref } from "@/lib/dashboard/home-href.mjs";
import { loadTryoutAccess, TRYOUT_LIMIT_MESSAGE } from "@/lib/student/tryout-access.mjs";

import PageLoading from "@/components/page-loading";
import { usePortalVerification } from "@/components/portal-guard";

export default function TryoutAccessGuard({ children, feature = "TRYOUT" }) {
  const portal = usePortalVerification();
  const portalStatus = portal?.status;
  // Identity, not the lifetime of a Supabase user/session object, owns this tree.
  const portalUserId = portal?.user?.id;
  const [access, setAccess] = useState({ status: "loading", profile: null });
  useEffect(() => {
    if (portalStatus && portalStatus !== "allowed") return;
    let active = true;
    let generation = 0;
    let identity = portalUserId ?? null;
    async function verify(verifiedUser = null, background = false) {
      const version = ++generation;
      if (!background) setAccess({ status: "loading", profile: null });
      try {
        const result = await loadTryoutAccess(supabase, verifiedUser, feature);
        if (active && version === generation) setAccess({ ...result, userId: identity });
      } catch {
        if (active && version === generation) setAccess({ status: "error", profile: null });
      }
    }
    // Without a portal, resolve identity as part of the initial verification too.
    async function initialize() {
      const version = generation;
      try {
        if (!identity) {
          const { data, error } = await supabase.auth.getUser();
          if (!active || version !== generation) return;
          if (error || !data?.user) throw new Error("Sesi tidak tersedia.");
          identity = data.user.id;
        }
        if (active && version === generation) void verify({ id: identity });
      } catch {
        if (active && version === generation) setAccess({ status: "error", profile: null });
      }
    }
    void initialize();
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      const nextIdentity = session?.user?.id ?? null;
      if (event !== "SIGNED_OUT" && nextIdentity === identity &&
        ["INITIAL_SESSION", "SIGNED_IN", "TOKEN_REFRESHED"].includes(event)) return;
      // Auth callbacks must not await Supabase queries (auth-lock deadlock).
      const changed = event === "SIGNED_OUT" || nextIdentity !== identity;
      identity = nextIdentity;
      ++generation;
      if (changed) setAccess({ status: "loading", profile: null });
      if (event === "SIGNED_OUT" || !nextIdentity) return;
      const version = generation;
      queueMicrotask(() => { if (active && version === generation) void verify(null, !changed); });
    });
    return () => { active = false; ++generation; listener.subscription.unsubscribe(); };
  }, [portalStatus, portalUserId, feature]);

  // Portal owns the only loader during authentication; never mount the quiz here.
  if (portalStatus && portalStatus !== "allowed") return null;
  // Even batched loading -> allowed updates must replace a previous account's tree.
  if (access.status === "allowed") return <Fragment key={access.userId ?? portalUserId}>{children}</Fragment>;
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
