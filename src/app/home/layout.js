import PortalGuard from "@/components/portal-guard";

export default function HomeLayout({ children }) {
  return <PortalGuard>{children}</PortalGuard>;
}
