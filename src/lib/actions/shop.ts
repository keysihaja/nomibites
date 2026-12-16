"use server";

import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { isMenuDatabaseConfigured } from "@/lib/menu/store";
import { createOrderNeon, getOrderByPublicCodeNeon, validatePromoCodeNeon } from "@/lib/orders/store";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "./products";

export interface CartLine {
  product_id: string;
  quantity: number;
}

export interface CheckoutInput {
  items: CartLine[];
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  fulfillment: "delivery" | "pickup";
  address: string;
  order_notes?: string;
  notes?: string;
  payment_method?: string;
  promo_code: string;
  pickup_date?: string | null;
  pickup_time?: string | null;
  terms_accepted?: boolean;
}

export interface CheckoutResult extends ActionResult {
  order_id?: string;
  orderId?: string;
  order_number?: string;
  orderNumber?: string;
  public_code?: string;
  publicCode?: string;
  total?: number;
  totalAmount?: number;
}

function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

/**
 * Validate a promo code against a subtotal. Returns the discount, or an error.
 */
export async function trackOrderByCode(code: string): Promise<{ error?: string; order?: Record<string, unknown> }> {
  const trimmed = (code || "").trim();
  if (!trimmed) return { error: "Masukkan kode lacak." };
  if (!isMenuDatabaseConfigured()) return { error: "Layanan lacak belum tersedia." };
  const order = await getOrderByPublicCodeNeon(trimmed);
  if (!order) return { error: "Pesanan tidak ditemukan." };
  return { order };
}

export async function validatePromoCode(
  code: string,
  subtotal: number
): Promise<{ error?: string; discount?: number; promo_id?: string; promo_name?: string }> {
  if (!code.trim()) return { discount: 0 };

  if (!isSupabaseConfigured() || isMenuDatabaseConfigured()) {
    return validatePromoCodeNeon(code, subtotal);
  }

  const supabase = createClient();
  const today = new Date().toISOString().slice(0, 10);

  const { data: promo } = await supabase
    .from("promotions")
    .select("*")
    .eq("code", code.trim().toUpperCase())
    .eq("is_active", true)
    .single();

  if (!promo) return { error: "Kode promo tidak ditemukan atau tidak aktif." };
  if (promo.start_date && promo.start_date > today) {
    return { error: "Promo belum mulai berlaku." };
  }
  if (promo.end_date && promo.end_date < today) {
    return { error: "Promo sudah berakhir." };
  }
  if (subtotal < promo.min_purchase) {
    return { error: `Minimum pembelian promo ini ${promo.min_purchase}.` };
  }

  const discount =
    promo.discount_type === "percentage"
      ? Math.round(subtotal * (promo.discount_value / 100) * 100) / 100
      : Math.min(promo.discount_value, subtotal);

  return { discount, promo_id: promo.id, promo_name: promo.name };
}

/**
 * Place an order from the customer's cart.
 * Server-side validation of every price (client prices are never trusted),
 * plus server-side promo application. Stock is deducted only when the admin
 * confirms the order.
 *
 * When a database (Neon) is configured, guests can checkout without creating
 * an account. Otherwise the legacy Supabase auth flow is used.
 */
export async function placeOrder(input: CheckoutInput): Promise<CheckoutResult> {
  if (!input.items.length) return { error: "Keranjang masih kosong." };
  if (!input.customer_name.trim()) return { error: "Nama wajib diisi." };
  const phoneRaw = (input.customer_phone || "").replace(/[\s\-()]/g, "");
  if (!/^08\d{8,11}$/.test(phoneRaw)) {
    return { error: "Nomor WhatsApp harus diawali 08 dan terdiri dari 10–13 digit angka." };
  }
  if (input.fulfillment === "delivery" && !input.address.trim()) {
    return { error: "Alamat pengantaran wajib diisi." };
  }
  if (input.fulfillment === "pickup") {
    const pd = (input.pickup_date || "").trim();
    if (!pd) return { error: "Tanggal pengambilan wajib dipilih (Sabtu/Minggu)." };
    const d = new Date(pd + "T00:00:00");
    if (Number.isNaN(d.getTime()) || (d.getDay() !== 0 && d.getDay() !== 6)) {
      return { error: "Pengambilan hanya tersedia pada hari Sabtu atau Minggu." };
    }
  }
  if (input.terms_accepted !== true) {
    return { error: "Anda harus menyetujui Syarat & Ketentuan sebelum memesan." };
  }

  if (isMenuDatabaseConfigured()) {
    return createOrderNeon({
      items: input.items,
      customer_name: input.customer_name,
      customer_phone: input.customer_phone,
      customer_email: input.customer_email,
      fulfillment: input.fulfillment,
      address: input.address,
      order_notes: input.notes || input.order_notes,
      payment_method: input.payment_method,
      promo_code: input.promo_code,
      pickup_date: input.pickup_date ?? null,
      pickup_time: input.pickup_time ?? null,
      terms_accepted: input.terms_accepted === true,
    });
  }

  const profile = await requireUser();
  const supabase = createClient();

  // re-read products server-side — never trust client prices
  const productIds = input.items.map((i) => i.product_id);
  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("id, name, variant, selling_price, is_available, is_active, stock_qty")
    .in("id", productIds);

  if (productsError) return { error: productsError.message };

  const productRows = (products ?? []) as any[];
  const productMap = new Map(productRows.map((p) => [p.id, p]));
  let subtotal = 0;
  const lines: {
    product_id: string;
    product_name: string;
    unit_price: number;
    quantity: number;
    line_total: number;
  }[] = [];

  for (const item of input.items) {
    const p = productMap.get(item.product_id);
    if (!p || !p.is_active || !p.is_available) {
      return { error: "Salah satu produk tidak tersedia lagi." };
    }
    if (item.quantity <= 0) return { error: "Jumlah pesanan harus lebih dari 0." };
    if (p.selling_price <= 0) {
      return { error: `Harga untuk "${p.name}" belum ditentukan — silakan pilih produk lainnya.` };
    }

    // Validasi stok produk jadi
    const availableStock = Number(p.stock_qty ?? 0);
    if (availableStock <= 0) {
      return { error: `Stok produk "${p.name}" saat ini habis. Silakan pilih varian lain.` };
    }
    if (item.quantity > availableStock) {
      return {
        error: `Stok produk "${p.name}" tidak mencukupi (Tersedia: ${availableStock} pcs, dipesan: ${item.quantity} pcs).`,
      };
    }

    subtotal += p.selling_price * item.quantity;
    lines.push({
      product_id: p.id,
      product_name: p.variant ? `${p.name} (${p.variant})` : p.name,
      unit_price: p.selling_price,
      quantity: item.quantity,
      line_total: p.selling_price * item.quantity,
    });
  }

  // promo
  let discount = 0;
  let promoId: string | null = null;
  if (input.promo_code.trim()) {
    const promo = await validatePromoCode(input.promo_code, subtotal);
    if (promo.error) return { error: `Kode promo: ${promo.error}` };
    discount = promo.discount ?? 0;
    promoId = promo.promo_id ?? null;
  }

  const total = Math.max(0, subtotal - discount);

  const { data: orderNumber, error: numError } = await supabase.rpc("generate_doc_number", {
    p_prefix: "ORD",
  });
  if (numError || !orderNumber) return { error: "Gagal membuat pesanan." };

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      order_number: orderNumber,
      customer_id: profile.id,
      customer_name: input.customer_name.trim(),
      customer_email: input.customer_email?.trim() || null,
      customer_phone: input.customer_phone.trim(),
      fulfillment: input.fulfillment,
      address: input.fulfillment === "delivery" ? input.address.trim() : null,
      order_notes: (input.notes || input.order_notes || "").trim() || null,
      payment_method: input.payment_method || "transfer",
      subtotal,
      discount_amount: discount,
      promo_id: promoId,
      total,
      status: "pending",
      payment_status: "unpaid",
    })
    .select("id, order_number")
    .single();

  if (orderError) return { error: orderError.message };

  const { error: itemsError } = await supabase
    .from("order_items")
    .insert(lines.map((l) => ({ ...l, order_id: order.id })));

  if (itemsError) {
    // roll back the order to avoid orphaned records
    await supabase.from("orders").delete().eq("id", order.id);
    return { error: itemsError.message };
  }

  revalidatePath("/admin/sales");
  revalidatePath("/account/orders");

  return {
    success: "Pesanan berhasil dibuat!",
    order_number: order.order_number,
    orderNumber: order.order_number,
    order_id: order.id,
    orderId: order.id,
    total,
    totalAmount: total,
  };
}
