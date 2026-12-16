import { requireAdmin } from "@/lib/auth";
import { SalesClient } from "@/components/admin/sales-client";
import { getOrdersForAdmin } from "@/lib/actions/sales";
import type { Order } from "@/types/database";

export const metadata = { title: "Penjualan & Pesanan - Nomibites Admin" };
export const dynamic = "force-dynamic";

export default async function AdminSalesPage() {
  await requireAdmin();

  let orders: any[] = [];

  try {
    orders = await getOrdersForAdmin();
  } catch (err) {
    console.error("Admin sales fetch error:", err);
  }

  return <SalesClient initialOrders={orders as Order[]} />;
}
