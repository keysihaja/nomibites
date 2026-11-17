"use server";

import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "./products";

// ---------------------------------------------------------------------------
// SUPPLIERS
// ---------------------------------------------------------------------------

export interface SupplierInput {
  id?: string;
  name: string;
  contact_person: string;
  phone: string;
  address: string;
  category: string;
  notes: string;
}

export async function saveSupplier(input: SupplierInput): Promise<ActionResult> {
  await requireAdmin();
  if (!input.name.trim()) return { error: "Supplier name is required." };

  const supabase = createClient();
  const values = {
    name: input.name.trim(),
    contact_person: input.contact_person.trim() || null,
    phone: input.phone.trim() || null,
    address: input.address.trim() || null,
    category: input.category.trim() || null,
    notes: input.notes.trim() || null,
  };

  let error;
  if (input.id) {
    ({ error } = await supabase.from("suppliers").update(values).eq("id", input.id));
  } else {
    ({ error } = await supabase.from("suppliers").insert(values));
  }

  if (error) return { error: error.message };
  revalidatePath("/admin/suppliers");
  return { success: input.id ? "Supplier updated." : "Supplier added." };
}

/**
 * Deactivate a supplier (soft delete — purchase history is preserved).
 */
export async function deactivateSupplier(id: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase
    .from("suppliers")
    .update({ is_active: false })
    .eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/suppliers");
  return { success: "Supplier deactivated. Purchase history is preserved." };
}

export async function activateSupplier(id: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase
    .from("suppliers")
    .update({ is_active: true })
    .eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/suppliers");
  return { success: "Supplier reactivated." };
}

// ---------------------------------------------------------------------------
// PURCHASE ORDERS
// ---------------------------------------------------------------------------

export interface POItemInput {
  ingredient_id: string;
  quantity: number;
  unit_price: number;
}

export interface POInput {
  id?: string;
  supplier_id: string;
  expected_delivery_date: string | null;
  notes: string;
  status: "draft" | "requested" | "ordered";
  items: POItemInput[];
  purchase_request_id?: string | null;
}

export async function savePurchaseOrder(input: POInput): Promise<ActionResult> {
  await requireAdmin();

  if (!input.supplier_id) return { error: "Please select a supplier." };
  if (!input.items.length) return { error: "A purchase order needs at least one item." };
  if (input.items.some((i) => !i.ingredient_id || i.quantity <= 0)) {
    return { error: "Every line needs an ingredient and quantity > 0." };
  }
  if (input.items.some((i) => i.unit_price < 0)) {
    return { error: "Unit price cannot be negative." };
  }
  const ids = input.items.map((i) => i.ingredient_id);
  if (new Set(ids).size !== ids.length) {
    return { error: "Duplicate ingredients — merge them into one line." };
  }

  const supabase = createClient();

  const total = input.items.reduce((s, i) => s + i.quantity * i.unit_price, 0);
  const values = {
    supplier_id: input.supplier_id,
    expected_delivery_date: input.expected_delivery_date || null,
    notes: input.notes.trim() || null,
    status: input.status,
    total_cost: total,
    purchase_request_id: input.purchase_request_id ?? null,
  };

  let poId = input.id;

  if (poId) {
    const { data: existing } = await supabase
      .from("purchase_orders")
      .select("status")
      .eq("id", poId)
      .single();
    if (!existing) return { error: "Purchase order not found." };
    if (!["draft", "requested", "ordered"].includes(existing.status)) {
      return { error: "Only draft/requested/ordered POs can be edited." };
    }
    const { error } = await supabase.from("purchase_orders").update(values).eq("id", poId);
    if (error) return { error: error.message };
    const { error: delError } = await supabase
      .from("purchase_order_items")
      .delete()
      .eq("po_id", poId)
      .eq("received_qty", 0);
    if (delError) return { error: delError.message };
  } else {
    const { data: number, error: numError } = await supabase.rpc("generate_doc_number", {
      p_prefix: "PO",
    });
    if (numError || !number) return { error: "Could not generate a PO number." };

    const { data, error } = await supabase
      .from("purchase_orders")
      .insert({ ...values, po_number: number })
      .select("id")
      .single();
    if (error) return { error: error.message };
    poId = data.id;
  }

  const { error: insError } = await supabase.from("purchase_order_items").insert(
    input.items.map((i) => ({
      po_id: poId,
      ingredient_id: i.ingredient_id,
      quantity: i.quantity,
      unit_price: i.unit_price,
      line_total: i.quantity * i.unit_price,
    }))
  );
  if (insError) return { error: insError.message };

  // link back from a purchase request, if this PO originated from one
  if (input.purchase_request_id) {
    await supabase
      .from("purchase_requests")
      .update({ converted_po_id: poId, status: "ordered" })
      .eq("id", input.purchase_request_id);
  }

  revalidatePath("/admin/procurement");
  return {
    success:
      input.status === "ordered"
        ? "Purchase order created and marked as ordered."
        : "Purchase order saved.",
  };
}

export async function markPoOrdered(poId: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase
    .from("purchase_orders")
    .update({ status: "ordered", order_date: new Date().toISOString().slice(0, 10) })
    .eq("id", poId)
    .in("status", ["draft", "requested"]);
  if (error) return { error: error.message };
  revalidatePath("/admin/procurement");
  return { success: "Purchase order marked as ordered." };
}

export async function cancelPurchaseOrder(poId: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();
  const { data: po } = await supabase
    .from("purchase_orders")
    .select("status")
    .eq("id", poId)
    .single();

  if (!po) return { error: "Purchase order not found." };
  if (po.status === "received") return { error: "A fully received PO cannot be cancelled." };
  if (po.status === "partially_received") {
    return {
      error:
        "This PO has partial receipts. Stock already received stays recorded; fully cancelling is not allowed.",
    };
  }

  const { error } = await supabase
    .from("purchase_orders")
    .update({ status: "cancelled" })
    .eq("id", poId);
  if (error) return { error: error.message };
  revalidatePath("/admin/procurement");
  return { success: "Purchase order cancelled." };
}

/**
 * Receive goods (supports partial receipts). Delegates to the DB function
 * which updates stock, movement history, PO status and records the
 * purchase expense — all in one atomic transaction.
 */
export async function receiveGoods(
  poId: string,
  items: { po_item_id: string; quantity: number }[],
  notes: string
): Promise<ActionResult> {
  await requireAdmin();

  const valid = items.filter((i) => i.quantity > 0);
  if (!valid.length) {
    return { error: "Enter a received quantity for at least one item." };
  }

  const supabase = createClient();
  const { data, error } = await supabase.rpc("receive_goods", {
    p_po_id: poId,
    p_items: JSON.stringify(valid),
    p_notes: notes.trim() || null,
  });

  if (error) return { error: error.message };
  revalidatePath("/admin/procurement");
  revalidatePath("/admin/inventory");
  revalidatePath("/admin/finance");
  return { success: "Goods received — stock, history and finance updated." };
}

// ---------------------------------------------------------------------------
// PURCHASE REQUESTS (created from the material calculator)
// ---------------------------------------------------------------------------

export interface PRInput {
  production_order_id: string | null;
  notes: string;
  items: { ingredient_id: string; required_qty: number; available_stock: number; qty_to_purchase: number; unit: string }[];
}

export async function createPurchaseRequest(input: PRInput): Promise<ActionResult> {
  await requireAdmin();
  if (!input.items.length) return { error: "Nothing to request — no shortages." };
  if (input.items.some((i) => i.qty_to_purchase <= 0)) {
    return { error: "Purchase quantities must be greater than 0." };
  }

  const supabase = createClient();
  const { data: number, error: numError } = await supabase.rpc("generate_doc_number", {
    p_prefix: "PR",
  });
  if (numError || !number) return { error: "Could not generate a request number." };

  const { data: pr, error } = await supabase
    .from("purchase_requests")
    .insert({
      request_number: number,
      production_order_id: input.production_order_id,
      notes: input.notes.trim() || null,
      status: "requested",
    })
    .select("id")
    .single();
  if (error) return { error: error.message };

  const { error: itemError } = await supabase.from("purchase_request_items").insert(
    input.items.map((i) => ({
      request_id: pr.id,
      ingredient_id: i.ingredient_id,
      required_qty: i.required_qty,
      available_stock: i.available_stock,
      qty_to_purchase: i.qty_to_purchase,
      unit: i.unit,
    }))
  );
  if (itemError) return { error: itemError.message };

  revalidatePath("/admin/procurement");
  return { success: `Purchase request ${number} created.` };
}

export async function cancelPurchaseRequest(prId: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase
    .from("purchase_requests")
    .update({ status: "cancelled" })
    .eq("id", prId)
    .in("status", ["draft", "requested"]);
  if (error) return { error: error.message };
  revalidatePath("/admin/procurement");
  return { success: "Purchase request cancelled." };
}
