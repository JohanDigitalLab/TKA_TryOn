"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

import { portalLoginHref, resolveHomeHref, watchPortalAccess } from "@/lib/dashboard/portal-access.mjs";

export default function HomeRedirectPage() {
  const router = useRouter();

  const [failed, setFailed] = useState(false);
  useEffect(() => watchPortalAccess(supabase, (access) => {
    setFailed(access.status === "error");
    if (access.status === "denied") router.replace(portalLoginHref("/home"));
    if (access.status === "allowed" && access.href) router.replace(access.href);
  }, resolveHomeHref), [router]);

  return <main className="grid min-h-screen place-items-center bg-surface-muted p-5 text-ink"><div>
    <p role={failed ? "alert" : "status"}>{failed ? "Tujuan dashboard belum dapat diperiksa. Silakan coba kembali." : "Membuka dashboard…"}</p>
    {failed && <button className="mt-4 rounded bg-primary px-4 py-3 font-bold text-on-primary" onClick={() => window.location.reload()}>Periksa ulang</button>}
  </div></main>;
}
