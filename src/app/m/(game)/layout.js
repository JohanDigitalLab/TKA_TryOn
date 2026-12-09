import MobileGuard from "@/components/m/mobile-guard";
import GameShell from "@/components/m/game-shell";
import "./game.css";

// Layar game: tanpa bottom nav; komponen game web dipakai apa adanya (layout layar kecil).
export default function GameLayout({ children }) {
  return (
    <MobileGuard>
      <GameShell>{children}</GameShell>
    </MobileGuard>
  );
}
