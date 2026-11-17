import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { ProcurementClient } from "@/components/admin/procurement-client";
import type { Supplier, Ingredient } from "@/types/database";

export const metadata = { title: "Procurement & Purchase Orders" };
export const dynamic = "force-dynamic";

export default async function AdminProcurementPage() {
  await requireAdmin();
  const supabase = createClient();

  const [posRes, prsRes, suppliersRes, ingredientsRes] = await Promise.all([
    supabase
      .from("purchase_orders")
      .select("*, suppliers(name, contact_person, phone), purchase_order_items(*, ingredients(name, unit))")
      .order("created_at", { ascending: false }),
    supabase
      .from("purchase_requests")
      .select("*, purchase_request_items(*, ingredients(name, unit))")
      .order("created_at", { ascending: false }),
    supabase.from("suppliers").select("*").eq("is_active", true).order("name"),
    supabase.from("ingredients").select("*").eq("is_active", true).order("name"),
  ]);

  return (
    <ProcurementClient
      initialPOs={(posRes.data as any) ?? []}
      initialPRs={(prsRes.data as any) ?? []}
      suppliers={(suppliersRes.data as Supplier[]) ?? []}
      ingredients={(ingredientsRes.data as Ingredient[]) ?? []}
    />
  );
}
