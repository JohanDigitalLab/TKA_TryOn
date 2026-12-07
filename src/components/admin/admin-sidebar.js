"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import BrandLogo from "@/components/brand-logo";
import { supabase } from "@/lib/supabase";

export const ADMIN_ACTIVE_MENU_STORAGE_KEY = "tka-admin-active-menu";

// Satu sumber kebenaran menu sidebar admin.
// item.href  -> navigasi rute; item.section -> judul grup; sisanya view internal.
export const ADMIN_MENU = [
  { icon: "◫", label: "Dashboard" },
  { icon: "▤", label: "Bank Soal", section: "KONTEN AKADEMIK", href: "/admin/bank/questions" },
  { icon: "❝", label: "Stimulus", href: "/admin/stimuli", superAdminOnly: true },
  { icon: "⇪", label: "Import Bank Soal", href: "/admin/bank/import" },
  { icon: "▥", label: "Paket Simulasi", section: "UJIAN & EVALUASI" },
  { icon: "▣", label: "Hasil Ujian" },
  { icon: "☰", label: "Pengguna", section: "MASTER DATA", href: "/admin/master/users" },
  { icon: "▦", label: "Mata Pelajaran", href: "/admin/master/subjects" },
  { icon: "⊞", label: "Tema dan Topik", href: "/admin/master/topics" },
  { icon: "⌂", label: "Sekolah", href: "/admin/master/schools" },
  { icon: "◈", label: "Tipe Sekolah", href: "/admin/master/school-types" },
  { icon: "≡", label: "Jenjang Pendidikan", href: "/admin/master/education-levels" },
  { icon: "⚙", label: "Settings", href: "/admin/master/settings" },
  { icon: "♙", label: "Manajemen Admin", section: "MANAJEMEN" },
  { icon: "⚙", label: "Pengaturan" },
];

export function getVisibleAdminMenu(isSuperAdmin) {
  let currentSection = "";
  return ADMIN_MENU.filter((item) => {
    if (item.section) currentSection = item.section;
    if (item.superAdminOnly && !isSuperAdmin) return false;
    return currentSection !== "MANAJEMEN" || isSuperAdmin;
  });
}

export default function AdminSidebar({ active, onSelect }) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const triggerRef = useRef(null);

  useEffect(() => {
    let activeSession = true;

    async function checkSuperAdmin() {
      try {
        const { data: userData } = await supabase.auth.getUser();
        const userId = userData?.user?.id;
        if (!activeSession || !userId) return;

        const { data, error } = await supabase
          .from("user_global_roles")
          .select("role")
          .eq("user_id", userId)
          .eq("role", "super_admin")
          .maybeSingle();

        if (activeSession && !error) {
          setIsSuperAdmin(Boolean(data));
        }
      } catch {
        if (activeSession) setIsSuperAdmin(false);
      }
    }

    void checkSuperAdmin();
    return () => {
      activeSession = false;
    };
  }, []);

  const visibleMenu = useMemo(() => getVisibleAdminMenu(isSuperAdmin), [isSuperAdmin]);

  useEffect(() => {
    if (!mobileOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        setMobileOpen(false);
        triggerRef.current?.focus();
      }
    }

    const desktopMedia = window.matchMedia("(min-width: 1024px)");
    function handleMediaChange(event) {
      if (event.matches) {
        setMobileOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    desktopMedia.addEventListener("change", handleMediaChange);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      desktopMedia.removeEventListener("change", handleMediaChange);
    };
  }, [mobileOpen]);

  const activeLabel = active ? active.replace(/^Master:\s*/, "") : "Dashboard";

  return (
    <>
      <div className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/10 bg-slate-950 px-4 py-3 text-white lg:hidden">
        <div className="flex min-w-0 items-center gap-3">
          <BrandLogo className="h-9 w-10 shrink-0" />

          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-wide">TKA TryOut</p>

            <p className="truncate text-[11px] text-slate-400">{activeLabel}</p>
          </div>
        </div>

        <button
          ref={triggerRef}
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-expanded={mobileOpen}
          aria-controls="admin-navigation-aside"
          aria-label="Buka menu navigasi admin"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
        >
          <span aria-hidden="true" className="text-lg leading-none">☰</span>
          <span>Menu</span>
        </button>
      </div>

      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        id="admin-navigation-aside"
        aria-label="Menu navigasi admin"
        className={`${
          mobileOpen
            ? "fixed inset-y-0 left-0 z-50 block w-72 max-w-[85vw] overflow-y-auto shadow-2xl"
            : "hidden w-64"
        } shrink-0 bg-slate-950 text-white lg:static lg:z-auto lg:block lg:min-h-screen lg:w-64 lg:max-w-none lg:overflow-visible lg:shadow-none`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-6 py-6">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo className="h-12 w-14 shrink-0" />

            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold tracking-wide">TKA TryOut</h1>

              <p className="truncate text-xs text-slate-400">SKILL ON • CONFIDENCE ON</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              triggerRef.current?.focus();
            }}
            aria-label="Tutup menu navigasi admin"
            className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-lg leading-none text-slate-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 lg:hidden"
          >
            ✕
          </button>
        </div>

        <div className="px-4 py-5">
          <nav className="space-y-1">
            {visibleMenu.map((item) => (
              <div key={item.label}>
                {item.section && (
                  <p className="mb-2 mt-5 px-3 text-[10px] font-bold tracking-widest text-slate-500">
                    {item.section}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    if (item.href) {
                      router.push(item.href);
                      return;
                    }
                    if (onSelect) {
                      onSelect(item.label);
                      return;
                    }
                    try {
                      if (item.label === "Dashboard") {
                        sessionStorage.removeItem(ADMIN_ACTIVE_MENU_STORAGE_KEY);
                      } else {
                        sessionStorage.setItem(ADMIN_ACTIVE_MENU_STORAGE_KEY, item.label);
                      }
                    } catch {
                      /* Storage may be unavailable. */
                    }
                    router.push("/admin");
                  }}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition ${
                    active === item.label || active === `Master: ${item.label}`
                      ? "bg-blue-600 font-semibold text-white"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="w-5 text-center text-lg">{item.icon}</span>

                  {item.label}
                </button>
              </div>
            ))}
          </nav>
        </div>

        <div className="border-t border-white/10 px-6 py-5">
          <p className="text-xs text-slate-500">TKA TryOut Administration</p>

          <p className="mt-1 text-xs text-slate-400">Platform v1.0</p>
        </div>
      </aside>
    </>
  );
}
