import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { MovementsClient } from "@/components/admin/movements-client";
import type { InventoryMovement } from "@/types/database";

export const metadata = { title: "Riwayat Stok - Nomibites Admin" };
export const dynamic = "force-dynamic";

export default async function AdminMovementsPage() {
  await requireAdmin();
  const supabase = createClient();

  const { data: movements } = await supabase
    .from("inventory_movements")
    .select("*, ingredients(name, unit), products(name, variant)")
    .order("created_at", { ascending: false })
    .limit(300);

  return <MovementsClient initialMovements={(movements as any[]) ?? []} />;
}
