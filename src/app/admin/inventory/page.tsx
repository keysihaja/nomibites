import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { InventoryClient } from "@/components/admin/inventory-client";
import type { Ingredient, Product } from "@/types/database";

export const metadata = { title: "Bahan Baku - Nomibites Admin" };
export const dynamic = "force-dynamic";

export default async function AdminInventoryPage() {
  await requireAdmin();

  let ingredients: Ingredient[] = [];
  let products: Product[] = [];

  try {
    const supabase = createClient();
    const [ingredientsRes, productsRes] = await Promise.all([
      supabase.from("ingredients").select("*").eq("is_active", true).order("name"),
      supabase.from("products").select("*, product_categories(name)").order("name"),
    ]);
    ingredients = (ingredientsRes.data as Ingredient[]) ?? [];
    products = (productsRes.data as Product[]) ?? [];
  } catch (err) {
    console.error("Admin inventory fetch error:", err);
  }

  return (
    <InventoryClient
      initialIngredients={ingredients}
      initialProducts={products}
    />
  );
}
