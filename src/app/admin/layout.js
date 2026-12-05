import PortalGuard from "@/components/portal-guard";
import { AdminToastProvider } from "@/components/admin/admin-toast";

// Seluruh halaman di bawah /admin: wajib login dan account_type = ADMIN.
// Belum login -> "/" (halaman utama); tipe akun lain -> getHomeHref(profil).
export default function AdminLayout({ children }) {
  return (
    <PortalGuard allowedTypes={["ADMIN"]}>
      <AdminToastProvider>{children}</AdminToastProvider>
    </PortalGuard>
  );
}
