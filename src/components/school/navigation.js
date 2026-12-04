import Link from "next/link";

// Navigation is discovery only; every private destination checks owner context.
export default function SchoolNavigation() {
  return <nav aria-label="Navigasi sekolah" className="flex flex-wrap gap-4 text-sm font-bold text-accent-strong">
    <Link href="/school">Dashboard sekolah</Link>
    <Link href="/school/profile">Profil sekolah & anggota</Link>
    <Link href="/school/operator">Akun & peran operator</Link>
    <Link href="/school/manage">Kelola sekolah</Link>
    <Link href="/school/messages">Pesan & tiket</Link>
    <Link href="/teacher">Tugas guru</Link>
    <Link href="/school/agenda">Agenda SET</Link>
    <Link href="/school/register">Pengajuan sekolah</Link>
  </nav>;
}
