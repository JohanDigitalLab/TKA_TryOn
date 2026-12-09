"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { loadTryoutAccess, TRYOUT_LIMIT_MESSAGE } from "@/lib/student/tryout-access.mjs";
import { openActivationWhatsApp } from "@/lib/m/activation";
import { Notice } from "@/components/m/ui";

/** Gate akses fitur (percobaan gratis vs langganan), sama dengan TryoutAccessGuard di web. */
export default function AccessGate({ children, feature = "TRYOUT" }) {
  const [state, setState] = useState({ status: "loading" });
  const [retry, setRetry] = useState(0);
  const [note, setNote] = useState("");

  useEffect(() => {
    let active = true;
    async function verify() {
      try {
        const result = await loadTryoutAccess(supabase, null, feature);
        if (active) setState({ status: result.status });
      } catch {
        if (active) setState({ status: "error" });
      }
    }
    void verify();
    return () => {
      active = false;
    };
  }, [feature, retry]);

  if (state.status === "allowed") return children;

  if (state.status === "loading") {
    return <p role="status" className="py-10 text-center text-sm text-slate-500">Memeriksa akses…</p>;
  }

  if (state.status === "blocked") {
    return (
      <div className="space-y-3 py-6 text-center">
        <p className="text-4xl" aria-hidden="true">🎟️</p>
        <p className="text-sm font-semibold text-slate-800">{TRYOUT_LIMIT_MESSAGE}</p>
        <button
          type="button"
          onClick={async () => {
            setNote("");
            try {
              if (!(await openActivationWhatsApp("student"))) setNote("Kontak aktivasi belum tersedia.");
            } catch {
              setNote("Kontak aktivasi belum dapat dibuka.");
            }
          }}
          className="w-full rounded-full bg-indigo-600 px-5 py-3 text-sm font-bold text-white"
        >
          Berlangganan
        </button>
        {note && <Notice tone="warn">{note}</Notice>}
        <Link href="/m/beranda" className="block rounded-full border-2 border-indigo-600 px-5 py-3 text-sm font-bold text-indigo-600">
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3 py-6 text-center">
      <Notice tone="error">Akses fitur belum dapat diverifikasi. Periksa koneksi lalu coba lagi.</Notice>
      <button type="button" onClick={() => { setState({ status: "loading" }); setRetry((value) => value + 1); }} className="w-full rounded-full bg-indigo-600 px-5 py-3 text-sm font-bold text-white">
        Coba lagi
      </button>
    </div>
  );
}
