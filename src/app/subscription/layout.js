import PortalGuard from "@/components/portal-guard";

export default function SubscriptionLayout({ children }) {
  return <PortalGuard>{children}</PortalGuard>;
}
