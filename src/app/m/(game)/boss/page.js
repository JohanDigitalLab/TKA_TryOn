"use client";

import AccessGate from "@/components/m/access-gate";
import BossFightArena from "@/components/student/fightboss/BossFightArena";

export default function MobileBoss() {
  return (
    <AccessGate feature="GAMIFICATION">
      <BossFightArena />
    </AccessGate>
  );
}
