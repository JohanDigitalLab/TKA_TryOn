"use client";

import AdminSidebar from "@/components/admin/admin-sidebar";
import AdminAvatarMenu from "@/components/admin/admin-avatar-menu";

export const inputClass = "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100 disabled:text-slate-500";
export const labelClass = "block text-sm font-semibold text-slate-800";
export const buttonClass = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60";
export const secondaryButtonClass = `${buttonClass} bg-white text-slate-700 hover:bg-slate-50`;
export const primaryButtonClass = `${buttonClass} bg-blue-700 text-white hover:bg-blue-800`;
export const tableClass = "min-w-full divide-y divide-slate-200 text-sm";
export const tableHeadClass = "bg-slate-50 text-left text-xs font-bold uppercase tracking-wide text-slate-500";
export const cardClass = "rounded-2xl border border-slate-200 bg-white shadow-sm";

export function AdminTableCard({ children }) {
  return <div className={`overflow-x-auto ${cardClass}`}>{children}</div>;
}

export function AdminBreadcrumb({ breadcrumb }) {
  const parts = String(breadcrumb || "")
    .split("/")
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length < 3) {
    return <p className="text-xs text-slate-400">{breadcrumb}</p>;
  }

  return (
    <p className="text-xs text-slate-400">
      <span className="sm:hidden">{`${parts[0]} / ... / ${parts[parts.length - 1]}`}</span>
      <span className="hidden sm:inline">{parts.join(" / ")}</span>
    </p>
  );
}

// Keep sidebar outside content styling: editor/button rules must never leak into navigation.
export default function AdminWorkspace({ active, title, breadcrumb, children, contentClassName = "", overlays }) {
  return <div className="min-h-screen bg-slate-50 text-slate-800 lg:flex">
    <AdminSidebar active={active} />
    <main className="min-w-0 flex-1">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4 md:px-8">
        <div className="min-w-0 flex-1"><AdminBreadcrumb breadcrumb={breadcrumb} /><h2 className="mt-1 text-xl font-bold">{title}</h2></div>
        <div className="flex items-center gap-3">
          <AdminAvatarMenu />
        </div>
      </header>
      <div className={`mx-auto max-w-7xl space-y-5 p-5 md:p-8 ${contentClassName}`}>{children}</div>
    </main>
    {overlays}
  </div>;
}
