import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { SalesClient } from "@/components/admin/sales-client";
import type { Order } from "@/types/database";

export const metadata = { title: "Sales" };
export const dynamic = "force-dynamic";

export default async function AdminSalesPage() {
  await requireAdmin();
  const supabase = createClient();

  const { data } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .order("created_at", { ascending: false });

  return <SalesClient initialOrders={(data as Order[]) ?? []} />;
}
