"use client";

import Link from "next/link";
import useVirtualpetRoom from "@/components/student/virtualpet/useVirtualpetRoom";
import { isFainted, needsAttention, statusMeta } from "@/lib/m/pet.mjs";
import { PetIllustration } from "@/components/student/virtualpet/VirtualPetRoom";

/** Status Sahabat Virtual di Beranda: hanya tampil bila ada sahabat yang butuh perhatian. Kegagalan dimuat disembunyikan. */
export default function PetStatusCard() {
  const { pet, loaded } = useVirtualpetRoom();
  if (!loaded || !needsAttention(pet)) return null;
  const meta = statusMeta(pet.status);
  const fainted = isFainted(pet);
  return (
    <Link
      href="/m/sahabat"
      aria-label={`${pet.name}: ${meta.label}`}
      className={`m-pet-alert flex items-center gap-3 rounded-3xl border p-3.5 ${fainted || pet.status === "sick" ? "border-rose-200 bg-rose-50" : "border-amber-200 bg-amber-50"}`}
    >
      <span className="size-12 shrink-0"><PetIllustration species={pet.species} status={fainted ? "fainted" : pet.status} small /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-extrabold">{pet.name} · {meta.label}</span>
        <span className="block text-xs text-slate-600">{meta.bubble}</span>
      </span>
      <span className="shrink-0 rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white">{fainted ? "Selamatkan" : "Rawat"}</span>
    </Link>
  );
}
