import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { FinishedGoodsClient } from "@/components/admin/finished-goods-client";
import type { Product } from "@/types/database";
import { MOCK_PRODUCTS, MOCK_CONSIGNMENT, MOCK_ORDERS } from "@/lib/mock-admin-data";

export const metadata = { title: "Stok Produk Jadi - Nomibites Admin" };
export const dynamic = "force-dynamic";

export default async function AdminFinishedGoodsPage() {
  await requireAdmin();

  let products: Product[] = [];
  let consignmentItems: any[] = [];
  let orderItems: any[] = [];

  try {
    const supabase = createClient();
    const [productsRes, consignmentRes, ordersRes] = await Promise.all([
      supabase.from("products").select("*, product_categories(name)").order("name"),
      supabase.from("consignment_items").select("product_id, deposited_qty, sold_qty, remaining_qty"),
      supabase.from("order_items").select("product_id, quantity"),
    ]);

    products = (productsRes.data as Product[]) ?? [];
    consignmentItems = (consignmentRes.data as any[]) ?? [];
    orderItems = (ordersRes.data as any[]) ?? [];
  } catch (err) {
    console.error("Admin finished-goods fetch error:", err);
  }

  if (products.length === 0) products = MOCK_PRODUCTS;
  if (consignmentItems.length === 0) consignmentItems = MOCK_CONSIGNMENT;
  if (orderItems.length === 0) {
    orderItems = MOCK_ORDERS.flatMap((o) => o.order_items);
  }

  return (
    <FinishedGoodsClient
      initialProducts={products}
      consignmentItems={consignmentItems}
      orderItems={orderItems}
    />
  );
}
