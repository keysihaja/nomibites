"use server";

import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { isMenuDatabaseConfigured } from "@/lib/menu/store";
import {
  cancelOrderNeon,
  completeOrderNeon,
  confirmOrderNeon,
  listOrdersNeon,
  refundOrderNeon,
  setOrderStatusNeon,
} from "@/lib/orders/store";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "./products";

// ---------------------------------------------------------------------------
// Website order lifecycle (admin side)
// ---------------------------------------------------------------------------

function useNeon(): boolean {
  return isMenuDatabaseConfigured();
}

export async function getOrdersForAdmin(): Promise<Record<string, unknown>[]> {
  await requireAdmin();

  if (useNeon()) return listOrdersNeon();

  try {
    const supabase = createClient();
    const { data } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false });
    return (data as Record<string, unknown>[]) ?? [];
  } catch (err) {
    console.error("getOrdersForAdmin error:", err);
    return [];
  }
}

export async function confirmOrder(orderId: string): Promise<ActionResult> {
  await requireAdmin();
  if (useNeon()) return confirmOrderNeon(orderId);

  const supabase = createClient();
  const { error } = await supabase.rpc("confirm_order", { p_order_id: orderId });
  if (error) return { error: error.message };
  revalidatePath("/admin/sales");
  revalidatePath("/admin/inventory");
  revalidatePath("/admin/finished-goods");
  revalidatePath("/admin/movements");
  revalidatePath("/admin");
  revalidatePath("/catalog");
  revalidatePath("/");
  return { success: "Pesanan dikonfirmasi — stok produk jadi otomatis dikurangi dan dicatat dalam riwayat mutasi." };
}

/**
 * Move an order through processing/ready (no stock impact).
 */
export async function setOrderStatus(
  orderId: string,
  status: "processing" | "ready"
): Promise<ActionResult> {
  await requireAdmin();
  if (useNeon()) return setOrderStatusNeon(orderId, status);

  const supabase = createClient();
  const { error } = await supabase
    .from("orders")
    .update({ status })
    .eq("id", orderId)
    .in("status", ["confirmed", "processing", "ready"]);
  if (error) return { error: error.message };
  revalidatePath("/admin/sales");
  return { success: `Status pesanan diubah ke ${status}.` };
}

/**
 * Complete an order and record payment — income is recorded exactly once
 * by the DB function.
 */
export async function completeOrder(orderId: string): Promise<ActionResult> {
  await requireAdmin();
  if (useNeon()) return completeOrderNeon(orderId);

  const supabase = createClient();
  const { error } = await supabase.rpc("complete_order", { p_order_id: orderId });
  if (error) return { error: error.message };
  revalidatePath("/admin/sales");
  revalidatePath("/admin/finance");
  return { success: "Pesanan selesai, pembayaran diterima dan pendapatan dicatat." };
}

export async function cancelOrder(orderId: string): Promise<ActionResult> {
  await requireAdmin();
  if (useNeon()) return cancelOrderNeon(orderId);

  const supabase = createClient();
  const { error } = await supabase.rpc("cancel_order", { p_order_id: orderId });
  if (error) return { error: error.message };
  revalidatePath("/admin/sales");
  revalidatePath("/admin/inventory");
  revalidatePath("/admin/finished-goods");
  revalidatePath("/admin/movements");
  revalidatePath("/admin");
  revalidatePath("/catalog");
  return { success: "Pesanan dibatalkan — stok produk jadi dikembalikan ke inventaris." };
}

export async function refundOrder(orderId: string): Promise<ActionResult> {
  await requireAdmin();
  if (useNeon()) return refundOrderNeon(orderId);

  const supabase = createClient();

  const { data: order } = await supabase
    .from("orders")
    .select("id, order_number, total, payment_status, status")
    .eq("id", orderId)
    .single();

  if (!order) return { error: "Pesanan tidak ditemukan." };
  if (order.payment_status !== "paid") {
    return { error: "Hanya pesanan yang sudah dibayar yang bisa direfund." };
  }

  const { error: updError } = await supabase
    .from("orders")
    .update({ payment_status: "refunded" })
    .eq("id", orderId);
  if (updError) return { error: updError.message };

  // record the refund as a negative-income correction via expense transaction
  const { error: txError } = await supabase.from("financial_transactions").insert({
    transaction_type: "expense",
    source: "sales",
    category: "Refunds",
    amount: order.total,
    reference_type: "order_refund",
    reference_id: orderId,
    description: `Refund for order ${order.order_number}`,
  });
  if (txError) {
    // revert payment status to keep data consistent
    await supabase.from("orders").update({ payment_status: "paid" }).eq("id", orderId);
    return { error: txError.message };
  }

  revalidatePath("/admin/sales");
  revalidatePath("/admin/finance");
  return { success: "Pesanan direfund dan keuangan diperbarui." };
}

// ---------------------------------------------------------------------------
// CONSIGNMENT (Kantin FEB)
// ---------------------------------------------------------------------------

export interface ConsignmentItemInput {
  product_id: string;
  deposit_qty: number;
  selling_price: number;
}

export interface ConsignmentBatchInput {
  location_name: string;
  deposit_date: string;
  commission_rate: number;
  notes: string;
  items: ConsignmentItemInput[];
}

export async function createConsignmentBatch(
  input: ConsignmentBatchInput
): Promise<ActionResult> {
  await requireAdmin();

  if (!input.location_name.trim()) return { error: "Location name is required." };
  if (input.commission_rate < 0 || input.commission_rate > 100) {
    return { error: "Commission rate must be between 0 and 100." };
  }
  if (!input.items.length) return { error: "Add at least one product to the batch." };
  if (input.items.some((i) => !i.product_id || i.deposit_qty <= 0)) {
    return { error: "Every line needs a product and deposit quantity > 0." };
  }
  if (input.items.some((i) => i.selling_price < 0)) {
    return { error: "Selling price cannot be negative." };
  }

  const supabase = createClient();

  const { data: number, error: numError } = await supabase.rpc("generate_doc_number", {
    p_prefix: "CNB",
  });
  if (numError || !number) return { error: "Could not generate a batch number." };

  const { data: batch, error } = await supabase
    .from("consignment_batches")
    .insert({
      batch_number: number,
      location_name: input.location_name.trim(),
      deposit_date: input.deposit_date || new Date().toISOString().slice(0, 10),
      commission_rate: input.commission_rate,
      notes: input.notes.trim() || null,
      status: "prepared",
    })
    .select("id")
    .single();
  if (error) return { error: error.message };

  const { error: itemError } = await supabase.from("consignment_items").insert(
    input.items.map((i) => ({
      batch_id: batch.id,
      product_id: i.product_id,
      deposit_qty: i.deposit_qty,
      selling_price: i.selling_price,
    }))
  );
  if (itemError) return { error: itemError.message };

  revalidatePath("/admin/consignment");
  return { success: `Consignment batch ${number} created (status: Prepared).` };
}

/**
 * Deposit: moves stock out of the warehouse to the canteen — done once.
 */
export async function depositConsignment(batchId: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase.rpc("deposit_consignment", { p_batch_id: batchId });
  if (error) return { error: error.message };
  revalidatePath("/admin/consignment");
  revalidatePath("/admin/inventory");
  return { success: "Batch deposited — stock moved out of the warehouse." };
}

/**
 * Record sold/returned quantities. Returns go back to warehouse stock.
 */
export async function reportConsignmentResults(
  batchId: string,
  items: { item_id: string; sold_qty: number; returned_qty: number }[]
): Promise<ActionResult> {
  await requireAdmin();
  if (!items.length) return { error: "Nothing to report." };

  const supabase = createClient();
  const { error } = await supabase.rpc("report_consignment_results", {
    p_batch_id: batchId,
    p_items: JSON.stringify(items),
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/consignment");
  revalidatePath("/admin/inventory");
  return { success: "Sales results recorded. Returned items are back in stock." };
}

/**
 * Settle: computes gross, canteen commission and net payment;
 * records finance entries exactly once.
 */
export async function settleConsignment(
  batchId: string,
  notes: string
): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase.rpc("settle_consignment", {
    p_batch_id: batchId,
    p_notes: notes.trim() || null,
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/consignment");
  revalidatePath("/admin/finance");
  return { success: "Batch settled — payment and commission recorded." };
}
