"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme-provider";

export default function ThemeToggle() {
  const { theme, toggleTheme, ready } = useTheme();
  const dark = theme === "dark";
  const label = `Aktifkan mode ${dark ? "terang" : "gelap"}`;

  // A dedicated row reserves real layout space instead of covering page controls.
  return (
    <div
      data-global-theme-toolbar
      className="flex min-h-16 shrink-0 justify-end border-b border-slate-200 bg-white py-2 dark:border-slate-700 dark:bg-slate-900"
      style={{
        paddingRight: "max(1rem, env(safe-area-inset-right))",
        paddingTop: "max(0.5rem, env(safe-area-inset-top))",
      }}
    >
      <button
        type="button"
        onClick={toggleTheme}
        disabled={!ready}
        aria-label={label}
        title={label}
        data-global-theme-toggle
        className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-800 shadow-sm transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-amber-300 dark:hover:bg-slate-800"
      >
        {dark ? <Sun size={22} aria-hidden="true" /> : <Moon size={22} aria-hidden="true" />}
      </button>
    </div>
  );
}
