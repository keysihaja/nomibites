import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { ConsignmentClient } from "@/components/admin/consignment-client";
import type { Product } from "@/types/database";

export const metadata = { title: "Consignment" };
export const dynamic = "force-dynamic";

export default async function AdminConsignmentPage() {
  await requireAdmin();
  const supabase = createClient();

  const [batchesRes, productsRes] = await Promise.all([
    supabase
      .from("consignment_batches")
      .select("*, consignment_items(*, products(name, variant))")
      .order("created_at", { ascending: false }),
    supabase.from("products").select("*").eq("is_active", true).order("name"),
  ]);

  return (
    <ConsignmentClient
      initialBatches={(batchesRes.data as never[]) ?? []}
      products={(productsRes.data as Product[]) ?? []}
    />
  );
}
