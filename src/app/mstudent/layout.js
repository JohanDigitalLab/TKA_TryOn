import PortalGuard from "@/components/portal-guard";

export default function ManagedStudentLayout({ children }) {
  return <PortalGuard>{children}</PortalGuard>;
}
