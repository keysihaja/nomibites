"use server";

import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "./products";

export interface IngredientInput {
  id?: string;
  name: string;
  category: string;
  unit: string;
  min_stock: number;
  purchase_price: number;
  expiration_date: string | null;
}

export async function saveIngredient(input: IngredientInput): Promise<ActionResult> {
  await requireAdmin();
  if (!input.name.trim()) return { error: "Ingredient name is required." };
  if (!input.unit) return { error: "Unit is required." };
  if (input.min_stock < 0) return { error: "Minimum stock cannot be negative." };
  if (input.purchase_price < 0) return { error: "Purchase price cannot be negative." };

  const supabase = createClient();
  const values = {
    name: input.name.trim(),
    category: input.category.trim() || null,
    unit: input.unit,
    min_stock: input.min_stock,
    purchase_price: input.purchase_price,
    expiration_date: input.expiration_date || null,
  };

  let error;
  if (input.id) {
    ({ error } = await supabase.from("ingredients").update(values).eq("id", input.id));
  } else {
    // new items start at 0 stock; real stock is entered via Stock In / Opname
    ({ error } = await supabase.from("ingredients").insert({ ...values, current_stock: 0 }));
  }

  if (error) return { error: error.message };
  revalidatePath("/admin/inventory");
  return { success: input.id ? "Ingredient updated." : "Ingredient added. Set its current stock via Stock In." };
}

/**
 * Record a stock movement for a raw material.
 * movement: 'in' | 'out' | 'adjustment'
 * For 'adjustment', quantity is the NEW counted stock (opname) — the system
 * computes the delta and stores the correction in the movement history.
 */
export async function recordStockMovement(
  ingredientId: string,
  movement: "in" | "out" | "adjustment",
  quantity: number,
  notes: string
): Promise<ActionResult> {
  await requireAdmin();
  if (!quantity || quantity <= 0) {
    return { error: "Quantity must be greater than 0." };
  }

  const supabase = createClient();

  const { data: ing, error: fetchError } = await supabase
    .from("ingredients")
    .select("id, name, current_stock")
    .eq("id", ingredientId)
    .single();

  if (fetchError || !ing) return { error: "Ingredient not found." };

  let delta: number;
  let movementType: "in" | "out" | "adjustment";

  if (movement === "in") {
    delta = quantity;
    movementType = "in";
  } else if (movement === "out") {
    if (quantity > ing.current_stock) {
      return {
        error: `Cannot remove ${quantity} — current stock is only ${ing.current_stock}.`,
      };
    }
    delta = quantity;
    movementType = "out";
  } else {
    // stock opname: set stock to the counted value
    delta = Math.abs(quantity - ing.current_stock);
    movementType = "adjustment";
    if (delta === 0) return { error: "Counted stock equals current stock — nothing to adjust." };
  }

  const newStock =
    movementType === "in"
      ? ing.current_stock + delta
      : movementType === "out"
        ? ing.current_stock - delta
        : quantity;

  // guard against negative stock at the DB level as well
  if (newStock < 0) return { error: "Stock cannot become negative." };

  const { error: updateError } = await supabase
    .from("ingredients")
    .update({ current_stock: newStock })
    .eq("id", ingredientId);
  if (updateError) return { error: updateError.message };

  const { error: movementError } = await supabase
    .from("inventory_movements")
    .insert({
      movement_type: movementType,
      item_type: "raw_material",
      ingredient_id: ingredientId,
      quantity: delta,
      reference_type: movementType === "adjustment" ? "opname" : "manual",
      notes:
        notes ||
        (movementType === "in"
          ? "Manual stock in"
          : movementType === "out"
            ? "Manual stock out"
            : `Stock opname: set to ${quantity}`),
    });

  if (movementError) return { error: movementError.message };

  revalidatePath("/admin/inventory");
  return { success: "Stock movement recorded." };
}

export async function deactivateIngredient(id: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase
    .from("ingredients")
    .update({ is_active: false })
    .eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/inventory");
  return { success: "Ingredient deactivated. History is preserved." };
}

// ---------------------------------------------------------------------------
// Finished-goods stock (products) — manual movements like product stock opname
// ---------------------------------------------------------------------------

export async function recordProductStockMovement(
  productId: string,
  movement: "in" | "out" | "adjustment",
  quantity: number,
  notes: string
): Promise<ActionResult> {
  await requireAdmin();
  if (!quantity || quantity <= 0) {
    return { error: "Quantity must be greater than 0." };
  }

  const supabase = createClient();
  const { data: product, error: fetchError } = await supabase
    .from("products")
    .select("id, name, stock_qty")
    .eq("id", productId)
    .single();

  if (fetchError || !product) return { error: "Product not found." };

  let delta: number;
  let movementType: "in" | "out" | "adjustment";
  let newStock: number;

  if (movement === "in") {
    delta = quantity;
    movementType = "in";
    newStock = product.stock_qty + quantity;
  } else if (movement === "out") {
    if (quantity > product.stock_qty) {
      return { error: `Cannot remove ${quantity} — current stock is only ${product.stock_qty}.` };
    }
    delta = quantity;
    movementType = "out";
    newStock = product.stock_qty - quantity;
  } else {
    delta = Math.abs(quantity - product.stock_qty);
    movementType = "adjustment";
    newStock = quantity;
    if (delta === 0) return { error: "Counted stock equals current stock — nothing to adjust." };
  }

  const { error: updateError } = await supabase
    .from("products")
    .update({ stock_qty: newStock })
    .eq("id", productId);
  if (updateError) return { error: updateError.message };

  const { error: movementError } = await supabase
    .from("inventory_movements")
    .insert({
      movement_type: movementType,
      item_type: "finished_goods",
      product_id: productId,
      quantity: delta,
      reference_type: movementType === "adjustment" ? "opname" : "manual",
      notes: notes || "Manual finished-goods movement",
    });

  if (movementError) return { error: movementError.message };

  revalidatePath("/admin/inventory");
  return { success: "Finished-goods stock updated." };
}
