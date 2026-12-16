import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { RecipesClient } from "@/components/admin/recipes-client";
import type { Product, Ingredient } from "@/types/database";
import {
  MOCK_RECIPES,
  MOCK_PRODUCTS,
  MOCK_INGREDIENTS,
  alignMockRecipesWithCatalog,
} from "@/lib/mock-admin-data";

export const metadata = { title: "Resep Produk - Nomibites Admin" };
export const dynamic = "force-dynamic";

export default async function AdminRecipesPage() {
  await requireAdmin();

  let recipes: any[] = [];
  let products: Product[] = [];
  let ingredients: Ingredient[] = [];

  try {
    const supabase = createClient();
    const [recipesRes, productsRes, ingredientsRes] = await Promise.all([
      supabase
        .from("recipes")
        .select("*, products(name, variant), recipe_items(*, ingredients(name, unit))")
        .order("created_at", { ascending: false }),
      supabase.from("products").select("*").eq("is_active", true).order("name"),
      supabase.from("ingredients").select("*").eq("is_active", true).order("name"),
    ]);

    recipes = (recipesRes.data as never[]) ?? [];
    products = (productsRes.data as Product[]) ?? [];
    ingredients = (ingredientsRes.data as Ingredient[]) ?? [];
  } catch (err) {
    console.error("Admin recipes fetch error:", err);
  }

  if (products.length === 0) products = MOCK_PRODUCTS;
  if (ingredients.length === 0) ingredients = MOCK_INGREDIENTS;
  if (recipes.length === 0) {
    recipes = alignMockRecipesWithCatalog(MOCK_RECIPES, products, ingredients);
  }

  return (
    <RecipesClient
      initialRecipes={recipes}
      products={products}
      ingredients={ingredients}
    />
  );
}
