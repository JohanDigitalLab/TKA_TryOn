import MobileGuard from "@/components/m/mobile-guard";

// Layar ujian: tanpa bottom nav agar fokus; tetap wajib login.
export default function ExamLayout({ children }) {
  return <MobileGuard>{children}</MobileGuard>;
}
