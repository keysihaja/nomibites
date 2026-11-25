import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { CustomersClient } from "@/components/admin/customers-client";

export const metadata = { title: "Customer Database" };
export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  await requireAdmin();
  const supabase = createClient();

  const [profilesRes, ordersRes, consignmentBatchesRes, settlementsRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("role", "customer").order("created_at", { ascending: false }),
    supabase.from("orders").select("id, customer_id, total_amount, status"),
    supabase.from("consignment_batches").select("id, consignment_items(sold_qty)"),
    supabase.from("consignment_settlements").select("gross_sales, net_amount"),
  ]);

  const profiles = (profilesRes.data as any[]) ?? [];
  const orders = ordersRes.data ?? [];
  const batches = (consignmentBatchesRes.data as any[]) ?? [];
  const settlements = (settlementsRes.data as any[]) ?? [];

  // Group customer stats
  const customerMap = new Map<string, { count: number; spend: number }>();
  for (const ord of orders) {
    if (!ord.customer_id) continue;
    const cur = customerMap.get(ord.customer_id) ?? { count: 0, spend: 0 };
    cur.count += 1;
    if (ord.status !== "cancelled") {
      cur.spend += Number(ord.total_amount);
    }
    customerMap.set(ord.customer_id, cur);
  }

  const customersWithStats = profiles.map((p) => {
    const stats = customerMap.get(p.id) ?? { count: 0, spend: 0 };
    return {
      ...p,
      orders_count: stats.count,
      total_spend: stats.spend,
    };
  });

  // Calculate canteen totals
  let totalUnitsSold = 0;
  for (const b of batches) {
    for (const it of b.consignment_items || []) {
      totalUnitsSold += Number(it.sold_qty || 0);
    }
  }

  const totalGrossSales = settlements.reduce((sum, s) => sum + Number(s.gross_sales || 0), 0);

  return (
    <CustomersClient
      customers={customersWithStats}
      canteenSummary={{
        totalConsignmentBatches: batches.length,
        totalUnitsSold,
        totalGrossSales,
      }}
    />
  );
}
