import { requireAdmin } from "@/lib/auth";
import { AdminSidebar } from "@/components/admin/sidebar";

export const metadata = { title: "Admin" };

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // server-side role validation — middleware + RLS + this guard
  const profile = await requireAdmin();

  return (
    <div className="min-h-screen bg-cream">
      <AdminSidebar userName={profile.full_name} />
      <div className="lg:pl-64">
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
