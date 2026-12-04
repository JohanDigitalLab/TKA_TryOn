"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { portalLoginHref, watchPortalAccess } from "@/lib/dashboard/portal-access.mjs";

// Authentication UX only: no account_type gate, especially for Admin operators.
// Keep children in the static shell for Cache Components, as in b86823f.
// Checking content is invisible/inert, not an authorization or data boundary.
export default function PortalGuard({ children }) {
  const [access, setAccess] = useState({ status: "checking" });
  useEffect(() => watchPortalAccess(supabase, (next) => {
    setAccess(next);
    if (next.status === "denied") {
      window.location.replace(portalLoginHref(`${window.location.pathname}${window.location.search}${window.location.hash}`));
    }
  }), []);
  const allowed = access.status === "allowed";
  const failed = access.status === "error";
  return <>
    {access.status !== "denied" && <div key={access.userId || "checking"} inert={!allowed} aria-hidden={!allowed} style={allowed ? undefined : { visibility: "hidden" }}>{children}</div>}
    {!allowed && <div className="fixed inset-0 z-50 grid place-items-center bg-surface-muted p-5 text-center text-ink" aria-busy={!failed}>
      <div><p role={failed ? "alert" : "status"} className="font-semibold text-ink-secondary">{failed ? "Akses belum dapat diperiksa. Tidak ada izin yang diberikan." : access.status === "denied" ? "Mengalihkan ke halaman masuk…" : "Memeriksa akses…"}</p>
        {failed && <button className="mt-4 rounded bg-primary px-4 py-3 font-bold text-on-primary" onClick={() => window.location.reload()}>Periksa ulang</button>}
      </div>
    </div>}
  </>;
}
