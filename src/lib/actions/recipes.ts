"use server";

import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "./products";

export interface RecipeItemInput {
  ingredient_id: string;
  quantity: number;
  note?: string;
}

export interface RecipeInput {
  id?: string;
  product_id: string;
  name: string;
  batch_output_qty: number;
  notes: string;
  is_active: boolean;
  items: RecipeItemInput[];
}

export async function saveRecipe(input: RecipeInput): Promise<ActionResult> {
  await requireAdmin();

  if (!input.product_id) return { error: "Please select a product." };
  if (!input.name.trim()) return { error: "Recipe name is required." };
  if (!input.batch_output_qty || input.batch_output_qty <= 0) {
    return { error: "Batch output quantity must be greater than 0." };
  }
  if (!input.items.length) {
    return { error: "A recipe needs at least one ingredient." };
  }
  if (input.items.some((i) => !i.ingredient_id || i.quantity <= 0)) {
    return { error: "Every ingredient line needs an ingredient and a quantity > 0." };
  }
  const ids = input.items.map((i) => i.ingredient_id);
  if (new Set(ids).size !== ids.length) {
    return { error: "Duplicate ingredients are not allowed — merge them into one line." };
  }

  const supabase = createClient();

  let recipeId = input.id;
  const values = {
    product_id: input.product_id,
    name: input.name.trim(),
    batch_output_qty: input.batch_output_qty,
    notes: input.notes.trim() || null,
    is_active: input.is_active,
  };

  if (recipeId) {
    const { error } = await supabase.from("recipes").update(values).eq("id", recipeId);
    if (error) return { error: error.message };
  } else {
    const { data, error } = await supabase.from("recipes").insert(values).select("id").single();
    if (error) return { error: error.message };
    recipeId = data.id;
  }

  // replace items
  const { error: delError } = await supabase
    .from("recipe_items")
    .delete()
    .eq("recipe_id", recipeId);
  if (delError) return { error: delError.message };

  const { error: insError } = await supabase.from("recipe_items").insert(
    input.items.map((i) => ({
      recipe_id: recipeId,
      ingredient_id: i.ingredient_id,
      quantity: i.quantity,
      note: i.note?.trim() || null,
    }))
  );
  if (insError) return { error: insError.message };

  // if this recipe is set active, deactivate other versions of the same product
  if (input.is_active) {
    await supabase
      .from("recipes")
      .update({ is_active: false })
      .eq("product_id", input.product_id)
      .neq("id", recipeId);
    await supabase.from("recipes").update({ is_active: true }).eq("id", recipeId);
  }

  revalidatePath("/admin/recipes");
  revalidatePath("/admin/production");
  return { success: input.id ? "Recipe updated." : "Recipe created." };
}

export async function setRecipeActive(recipeId: string, productId: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase.rpc("set_recipe_active_version", {
    p_recipe_id: recipeId,
    p_product_id: productId,
  });

  // fall back to plain updates if the RPC does not exist
  if (error) {
    await supabase
      .from("recipes")
      .update({ is_active: false })
      .eq("product_id", productId);
    const { error: e2 } = await supabase
      .from("recipes")
      .update({ is_active: true })
      .eq("id", recipeId);
    if (e2) return { error: e2.message };
  }

  revalidatePath("/admin/recipes");
  revalidatePath("/admin/production");
  return { success: "Active recipe version updated." };
}

export async function deleteRecipe(recipeId: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();

  // block deletion when the recipe is referenced by production orders
  const { count } = await supabase
    .from("production_orders")
    .select("id", { count: "exact", head: true })
    .eq("recipe_id", recipeId);

  if (count && count > 0) {
    return {
      error:
        "This recipe is used by production orders and cannot be deleted. Deactivate it instead to preserve history.",
    };
  }

  const { error } = await supabase.from("recipes").delete().eq("id", recipeId);
  if (error) return { error: error.message };

  revalidatePath("/admin/recipes");
  revalidatePath("/admin/production");
  return { success: "Recipe deleted." };
}
