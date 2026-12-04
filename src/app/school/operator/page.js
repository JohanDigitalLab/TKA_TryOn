"use client";

import Link from "next/link";
import { Empty, Panel, PortalPage } from "@/components/school/portal";
import { IncomingTransfers } from "@/components/school/transfers";

function Operator({ portal }) {
  if (portal.guest) return <Panel title="Akun staf sekolah"><p>Masuk dengan akunmu sendiri untuk memeriksa peran sekolah. Tipe akun bukan izin administrasi.</p></Panel>;
  return <div className="space-y-6">
    <Panel title="Akun & peran sekolah (baca-saja)">
      <p className="break-all">Email akun: {portal.user.email}</p>
      {!portal.context.memberships.length && <Empty>Belum ada membership sekolah aktif.</Empty>}
      <ul className="space-y-2">{portal.context.memberships.map(m => <li key={`${m.school_id}:${m.role}`}>{m.school_name} · {m.role}{m.is_primary ? " · Koordinator utama" : ""}</li>)}</ul>
      <p>Peran berasal dari membership aktif, bukan afiliasi profil atau account_type. Editor nama, WhatsApp, avatar, penambahan dan pelepasan operator legacy belum tersedia karena kontrak owner belum direkonsiliasi. Tidak ada unggah atau provisioning akun di halaman ini.</p>
      <Link className="underline" href="/school/manage">Kelola membership siswa dan transfer koordinator</Link>
    </Panel>
    <IncomingTransfers portal={portal} />
  </div>;
}
export default function SchoolOperatorPage() {
  return <PortalPage title="Akun & peran operator">{portal => <Operator portal={portal} />}</PortalPage>;
}
