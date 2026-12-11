"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { exitApp, onBackButton, onDeepLink } from "@/lib/m/native";
import { resolveDeepLink } from "@/lib/m/deeplink.mjs";

const AUTH_ROOTS = ["/m/login", "/m/register"];

/** Perilaku native: tombol Back yang rapi, deep link, dan banner offline. */
export default function NativeShell() {
  const router = useRouter();
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  const lastBack = useRef(0);
  const [toast, setToast] = useState("");
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    let off = () => {};
    let cancelled = false;
    onBackButton(() => {
      const path = pathRef.current || "";
      const atRoot = path === "/m/beranda" || path === "/m" || AUTH_ROOTS.includes(path);
      if (!atRoot) {
        if (window.history.length > 1) router.back();
        else router.replace("/m/beranda");
        return;
      }
      const now = Date.now();
      if (now - lastBack.current < 2000) {
        exitApp();
        return;
      }
      lastBack.current = now;
      setToast("Tekan sekali lagi untuk keluar");
      setTimeout(() => setToast(""), 2000);
    }).then((fn) => {
      if (cancelled) fn();
      else off = fn;
    });
    return () => {
      cancelled = true;
      off();
    };
  }, [router]);

  useEffect(() => {
    let off = () => {};
    let cancelled = false;
    onDeepLink((url) => {
      const target = resolveDeepLink(url);
      if (target) router.push(target);
    }).then((fn) => {
      if (cancelled) fn();
      else off = fn;
    });
    return () => {
      cancelled = true;
      off();
    };
  }, [router]);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  return (
    <>
      {offline && (
        <div role="status" className="absolute inset-x-0 top-0 z-50 bg-amber-500 px-3 py-1 text-center text-xs font-semibold text-white">
          Tidak ada koneksi internet
        </div>
      )}
      {toast && (
        <div role="status" className="absolute inset-x-0 bottom-24 z-50 mx-auto w-fit rounded-full bg-slate-900/90 px-4 py-2 text-sm text-white">
          {toast}
        </div>
      )}
    </>
  );
}