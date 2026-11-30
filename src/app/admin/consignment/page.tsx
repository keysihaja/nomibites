import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { ConsignmentClient } from "@/components/admin/consignment-client";
import type { Product } from "@/types/database";
import { MOCK_PRODUCTS } from "@/lib/mock-admin-data";

export const metadata = { title: "Konsinyasi Kantin - Nomibites Admin" };
export const dynamic = "force-dynamic";

export default async function AdminConsignmentPage() {
  await requireAdmin();

  let batches: any[] = [];
  let products: Product[] = [];

  try {
    const supabase = createClient();
    const [batchesRes, productsRes] = await Promise.all([
      supabase
        .from("consignment_batches")
        .select("*, consignment_items(*, products(name, variant))")
        .order("created_at", { ascending: false }),
      supabase.from("products").select("*").eq("is_active", true).order("name"),
    ]);

    batches = (batchesRes.data as never[]) ?? [];
    products = (productsRes.data as Product[]) ?? [];
  } catch (err) {
    console.error("Admin consignment fetch error:", err);
  }

  if (products.length === 0) products = MOCK_PRODUCTS;

  return (
    <ConsignmentClient
      initialBatches={batches}
      products={products}
    />
  );
}
