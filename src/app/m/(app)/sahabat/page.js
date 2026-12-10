"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import AccessGate from "@/components/m/access-gate";
import VirtualPetRoom from "@/components/student/virtualpet/VirtualPetRoom";
import "./sahabat.css";

export default function MobilePet() {
  return (
    <AccessGate feature="GAMIFICATION">
      <div className="m-pet-room">
        <header id="sticky-header" style={{ marginBottom: 0 }} className="sticky top-0 z-30 border-b border-slate-200 bg-white px-3 pt-[env(safe-area-inset-top)]">
          <Link href="/m/aktivitas" className="flex min-h-11 items-center gap-1 text-sm font-bold text-indigo-600 dark:text-white">
            <ChevronLeft size={18} aria-hidden="true" />
            Permainan
          </Link>
        </header>
        <VirtualPetRoom />
      </div>
    </AccessGate>
  );
}
