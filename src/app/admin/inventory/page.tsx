import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { InventoryClient } from "@/components/admin/inventory-client";
import type { Ingredient, Product } from "@/types/database";

export const metadata = { title: "Bahan Baku - Nomibites Admin" };
export const dynamic = "force-dynamic";

export default async function AdminInventoryPage() {
  await requireAdmin();
  const supabase = createClient();

  const [ingredientsRes, productsRes] = await Promise.all([
    supabase.from("ingredients").select("*").order("name"),
    supabase.from("products").select("*, product_categories(name)").order("name"),
  ]);

  return (
    <InventoryClient
      initialIngredients={(ingredientsRes.data as Ingredient[]) ?? []}
      initialProducts={(productsRes.data as Product[]) ?? []}
    />
  );
}
