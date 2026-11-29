"use client";

import { useTheme } from "@/components/theme-provider";

export default function SiteFooter() {
  const { theme } = useTheme();
  const light = theme === "light";

  return (
    <footer
      className="border-t border-slate-200 bg-slate-50 text-slate-400"
    >
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 px-5 py-6 text-xs md:flex-row lg:px-8">
        <p>© 2026 TKA TryOn. All rights reserved.</p>
        <div className="flex items-center gap-3">
          <p>SKILL ON • CONFIDENCE ON</p>
          <span data-theme-fallback className="flex shrink-0 items-center" />
        </div>
      </div>
    </footer>
  );
}
