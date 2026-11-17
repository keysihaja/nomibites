import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { RecipesClient } from "@/components/admin/recipes-client";
import type { Product, Ingredient } from "@/types/database";

export const metadata = { title: "Recipes & BOM" };
export const dynamic = "force-dynamic";

export default async function AdminRecipesPage() {
  await requireAdmin();
  const supabase = createClient();

  const [recipesRes, productsRes, ingredientsRes] = await Promise.all([
    supabase
      .from("recipes")
      .select("*, products(name, variant), recipe_items(*, ingredients(name, unit))")
      .order("created_at", { ascending: false }),
    supabase.from("products").select("*").eq("is_active", true).order("name"),
    supabase.from("ingredients").select("*").eq("is_active", true).order("name"),
  ]);

  return (
    <RecipesClient
      initialRecipes={(recipesRes.data as never[]) ?? []}
      products={(productsRes.data as Product[]) ?? []}
      ingredients={(ingredientsRes.data as Ingredient[]) ?? []}
    />
  );
}
