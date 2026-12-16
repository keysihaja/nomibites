import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { ProductionClient } from "@/components/admin/production-client";
import type { Product, Ingredient } from "@/types/database";

export const metadata = { title: "Produksi & Kalkulator - Nomibites Admin" };
export const dynamic = "force-dynamic";

export default async function AdminProductionPage() {
  await requireAdmin();

  let orders: any[] = [];
  let products: Product[] = [];
  let recipes: any[] = [];
  let ingredients: Ingredient[] = [];

  try {
    const supabase = createClient();
    const [ordersRes, productsRes, recipesRes, ingredientsRes] = await Promise.all([
      supabase
        .from("production_orders")
        .select("*, products(name, variant), recipes(name, batch_output_qty)")
        .order("created_at", { ascending: false }),
      supabase.from("products").select("*").eq("is_active", true).order("name"),
      supabase
        .from("recipes")
        .select("*, recipe_items(*, ingredients(name, unit, current_stock, min_stock, purchase_price))")
        .order("created_at", { ascending: false }),
      supabase.from("ingredients").select("*").eq("is_active", true).order("name"),
    ]);

    orders = (ordersRes.data as never[]) ?? [];
    products = (productsRes.data as Product[]) ?? [];
    recipes = (recipesRes.data as never[]) ?? [];
    ingredients = (ingredientsRes.data as Ingredient[]) ?? [];
  } catch (err) {
    console.error("Admin production fetch error:", err);
  }

  return (
    <ProductionClient
      initialOrders={orders}
      products={products}
      recipes={recipes}
      ingredients={ingredients}
    />
  );
}
