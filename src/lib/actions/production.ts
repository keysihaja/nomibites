"use server";

import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "./products";

export interface ProductionOrderInput {
  product_id: string;
  recipe_id: string;
  planned_batches: number;
  scheduled_date: string | null;
  notes: string;
  status: "draft" | "planned";
}

export async function createProductionOrder(
  input: ProductionOrderInput
): Promise<ActionResult> {
  await requireAdmin();

  if (!input.product_id) return { error: "Please select a product." };
  if (!input.recipe_id) return { error: "Please select a recipe." };
  if (!input.planned_batches || input.planned_batches <= 0) {
    return { error: "Planned batches must be greater than 0." };
  }

  const supabase = createClient();

  // fetch recipe to compute planned output
  const { data: recipe, error: recipeError } = await supabase
    .from("recipes")
    .select("id, batch_output_qty, product_id")
    .eq("id", input.recipe_id)
    .single();

  if (recipeError || !recipe) return { error: "Recipe not found." };
  if (recipe.product_id !== input.product_id) {
    return { error: "The selected recipe does not belong to the selected product." };
  }

  // generate a unique order number
  const { data: number, error: numError } = await supabase.rpc("generate_doc_number", {
    p_prefix: "PRD",
  });
  if (numError || !number) {
    return { error: "Could not generate an order number." };
  }

  const { error } = await supabase.from("production_orders").insert({
    order_number: number,
    product_id: input.product_id,
    recipe_id: input.recipe_id,
    planned_batches: input.planned_batches,
    planned_qty: recipe.batch_output_qty * input.planned_batches,
    status: input.status,
    scheduled_date: input.scheduled_date || null,
    notes: input.notes.trim() || null,
  });

  if (error) return { error: error.message };

  revalidatePath("/admin/production");
  return { success: `Production order ${number} created.` };
}

/**
 * Start production: consumes raw materials via the DB function, which
 * validates stock, records consumptions and prevents double deduction.
 */
export async function startProduction(orderId: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase.rpc("start_production", { p_order_id: orderId });
  if (error) return { error: error.message };
  revalidatePath("/admin/production");
  revalidatePath("/admin/inventory");
  return { success: "Production started — materials consumed and recorded." };
}

/**
 * Complete production: records the ACTUAL output into finished-goods stock.
 */
export async function completeProduction(
  orderId: string,
  actualQty: number
): Promise<ActionResult> {
  await requireAdmin();
  if (!actualQty || actualQty <= 0) {
    return { error: "Actual output must be greater than 0." };
  }
  const supabase = createClient();
  const { error } = await supabase.rpc("complete_production", {
    p_order_id: orderId,
    p_actual_qty: actualQty,
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/production");
  revalidatePath("/admin/inventory");
  return { success: "Production completed — finished-goods stock updated." };
}

/**
 * Cancel production: the DB function reverses consumed materials /
 * added finished stock so the inventory always stays consistent.
 */
export async function cancelProduction(orderId: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase.rpc("cancel_production", { p_order_id: orderId });
  if (error) return { error: error.message };
  revalidatePath("/admin/production");
  revalidatePath("/admin/inventory");
  return { success: "Production order cancelled and stock adjusted." };
}

export async function updateProductionSchedule(
  orderId: string,
  scheduledDate: string | null,
  notes: string
): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase
    .from("production_orders")
    .update({
      scheduled_date: scheduledDate || null,
      notes: notes.trim() || null,
    })
    .eq("id", orderId)
    .in("status", ["draft", "planned"]);
  if (error) return { error: error.message };
  revalidatePath("/admin/production");
  return { success: "Production schedule updated." };
}
