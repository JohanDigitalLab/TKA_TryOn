import PortalGuard from "@/components/portal-guard";

// All student routes require login, never a particular profile/subscription type.
export default function StudentLayout({ children }) {
  return <PortalGuard>{children}</PortalGuard>;
}
