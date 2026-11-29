"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTheme } from "@/components/theme-provider";

export default function ThemeToggle() {
  const { theme, toggleTheme, ready } = useTheme();
  const [target, setTarget] = useState(null);

  useEffect(() => {
    let active = true;
    const syncTarget = () => {
      if (!active) return;
      const slot = Array.from(document.querySelectorAll("[data-theme-slot]"))
        .find((element) => element.getClientRects().length > 0);
      setTarget(slot || document.querySelector("[data-theme-fallback]"));
    };
    const observer = new MutationObserver(syncTarget);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style", "hidden"] });
    window.addEventListener("resize", syncTarget);
    queueMicrotask(syncTarget);
    return () => {
      active = false;
      observer.disconnect();
      window.removeEventListener("resize", syncTarget);
    };
  }, []);

  if (!ready || !target) return null;
  const dark = theme === "dark";
  const label = `Aktifkan mode ${dark ? "terang" : "gelap"}`;

  return createPortal(
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      data-global-theme-toggle
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-amber-300 dark:hover:bg-slate-800"
    >
      {dark ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
    </button>,
    target,
  );
}
