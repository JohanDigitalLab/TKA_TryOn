"use client";

import AccessGate from "@/components/m/access-gate";
import MapAdventure from "@/components/student/mapadventure/MapAdventure";

export default function MobileMap() {
  return (
    <AccessGate feature="GAMIFICATION">
      <MapAdventure />
    </AccessGate>
  );
}
