import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { MovementsClient } from "@/components/admin/movements-client";
import type { InventoryMovement } from "@/types/database";
import { MOCK_MOVEMENTS } from "@/lib/mock-admin-data";

export const metadata = { title: "Riwayat Stok - Nomibites Admin" };
export const dynamic = "force-dynamic";

export default async function AdminMovementsPage() {
  await requireAdmin();

  let movements: any[] = [];

  try {
    const supabase = createClient();
    const { data } = await supabase
      .from("inventory_movements")
      .select("*, ingredients(name, unit), products(name, variant)")
      .order("created_at", { ascending: false })
      .limit(300);

    movements = (data as any[]) ?? [];
  } catch (err) {
    console.error("Admin movements fetch error:", err);
  }

  if (movements.length === 0) movements = MOCK_MOVEMENTS;

  return <MovementsClient initialMovements={movements} />;
}
