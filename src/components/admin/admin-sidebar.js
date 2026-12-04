"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAdminAccess } from './admin-access';
import { adminMenu } from '@/lib/admin/navigation.mjs';
export { ADMIN_MENU } from '@/lib/admin/navigation.mjs';

export default function AdminSidebar() {
  const pathname = usePathname();
  const access = useAdminAccess();
  return <nav aria-label="Navigasi admin bersama" className="flex flex-wrap gap-2 border-b border-line bg-surface p-4 text-ink-body">
    {adminMenu(access).map(item => <Link key={item.href} href={item.href} aria-current={pathname === item.href ? 'page' : undefined} className="min-h-11 rounded-lg border border-line px-3 py-2 text-sm font-semibold hover:bg-accent-soft aria-[current=page]:bg-accent-soft">{item.label}</Link>)}
    {!access.ready && <span role="status" className="p-2 text-sm text-ink-muted">Memeriksa menu berizin…</span>}
    {access.error && <span role="alert">Menu terbatas: pemeriksaan akses gagal. Muat ulang untuk mencoba kembali.</span>}
  </nav>;
}
