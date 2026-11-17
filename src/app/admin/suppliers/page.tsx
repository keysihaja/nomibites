import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { SuppliersClient } from "@/components/admin/suppliers-client";
import type { Supplier } from "@/types/database";

export const metadata = { title: "Supplier Management" };
export const dynamic = "force-dynamic";

export default async function AdminSuppliersPage() {
  await requireAdmin();
  const supabase = createClient();

  const { data: suppliers } = await supabase
    .from("suppliers")
    .select("*")
    .order("created_at", { ascending: true });

  return <SuppliersClient initialSuppliers={(suppliers as Supplier[]) ?? []} />;
}
