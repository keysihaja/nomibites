import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { FinishedGoodsClient } from "@/components/admin/finished-goods-client";
import type { Product } from "@/types/database";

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
      supabase.from("products").select("*, product_categories(name)").eq("is_active", true).order("name"),
      supabase.from("consignment_items").select("product_id, deposited_qty, sold_qty, remaining_qty"),
      supabase.from("order_items").select("product_id, quantity"),
    ]);

    products = (productsRes.data as Product[]) ?? [];
    consignmentItems = (consignmentRes.data as any[]) ?? [];
    orderItems = (ordersRes.data as any[]) ?? [];
  } catch (err) {
    console.error("Admin finished-goods fetch error:", err);
  }

  return (
    <FinishedGoodsClient
      initialProducts={products}
      consignmentItems={consignmentItems}
      orderItems={orderItems}
    />
  );
}
