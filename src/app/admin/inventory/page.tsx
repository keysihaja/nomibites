import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { InventoryClient } from "@/components/admin/inventory-client";
import type { Ingredient, Product } from "@/types/database";
import { MOCK_INGREDIENTS, MOCK_PRODUCTS } from "@/lib/mock-admin-data";

export const metadata = { title: "Bahan Baku - Nomibites Admin" };
export const dynamic = "force-dynamic";

export default async function AdminInventoryPage() {
  await requireAdmin();

  let ingredients: Ingredient[] = [];
  let products: Product[] = [];

  try {
    const supabase = createClient();
    const [ingredientsRes, productsRes] = await Promise.all([
      supabase.from("ingredients").select("*").order("name"),
      supabase.from("products").select("*, product_categories(name)").order("name"),
    ]);
    ingredients = (ingredientsRes.data as Ingredient[]) ?? [];
    products = (productsRes.data as Product[]) ?? [];
  } catch (err) {
    console.error("Admin inventory fetch error:", err);
  }

  if (ingredients.length === 0) ingredients = MOCK_INGREDIENTS;
  if (products.length === 0) products = MOCK_PRODUCTS;

  return (
    <InventoryClient
      initialIngredients={ingredients}
      initialProducts={products}
    />
  );
}
