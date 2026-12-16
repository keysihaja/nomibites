import "server-only";

import { revalidatePath } from "next/cache";
import { getMenuDb } from "@/lib/menu/store";
import { syncFinanceToGoogleSheets } from "@/lib/google-sheets";

export interface OrderLineInput {
  product_id: string;
  quantity: number;
}

export interface CreateOrderInput {
  items: OrderLineInput[];
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  fulfillment: "delivery" | "pickup";
  address: string;
  order_notes?: string;
  payment_method?: string;
  promo_code: string;
  pickup_date?: string | null;
  pickup_time?: string | null;
  terms_accepted?: boolean;
}

export interface CreateOrderResult {
  error?: string;
  success?: string;
  order_id?: string;
  orderId?: string;
  order_number?: string;
  orderNumber?: string;
  public_code?: string;
  publicCode?: string;
  total?: number;
  totalAmount?: number;
}

export interface PromoResult {
  error?: string;
  discount?: number;
  promo_id?: string;
  promo_name?: string;
}

type Row = Record<string, unknown>;

function n(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export async function validatePromoCodeNeon(
  code: string,
  subtotal: number
): Promise<PromoResult> {
  if (!code.trim()) return { discount: 0 };
  const sql = getMenuDb();
  if (!sql) return { error: "Database belum terhubung." };

  try {
    const rows = (await sql`
      select * from public.promotions
      where upper(code) = upper(${code.trim()}) and is_active = true
      limit 1
    `) as Row[];

    const promo = rows[0];
    if (!promo) return { error: "Kode promo tidak ditemukan atau tidak aktif." };

    const today = new Date().toISOString().slice(0, 10);
    const start = promo.start_date ? String(promo.start_date).slice(0, 10) : null;
    const end = promo.end_date ? String(promo.end_date).slice(0, 10) : null;
    if (start && start > today) return { error: "Promo belum berlaku." };
    if (end && end < today) return { error: "Promo sudah berakhir." };
    if (subtotal < n(promo.min_purchase)) {
      return { error: "Belum memenuhi minimum pembelian promo ini." };
    }

    const discount =
      promo.discount_type === "percentage"
        ? Math.round(subtotal * (n(promo.discount_value) / 100) * 100) / 100
        : Math.min(n(promo.discount_value), subtotal);

    return {
      discount,
      promo_id: String(promo.id),
      promo_name: String(promo.name),
    };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Gagal memeriksa kode promo.",
    };
  }
}

function isSaturdayOrSunday(dateStr: string): boolean {
  const d = new Date(dateStr + "T00:00:00");
  if (Number.isNaN(d.getTime())) return false;
  const day = d.getDay(); // 0 Sun, 6 Sat
  return day === 0 || day === 6;
}

export async function createOrderNeon(
  input: CreateOrderInput
): Promise<CreateOrderResult> {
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
    if (!isSaturdayOrSunday(pd)) {
      return { error: "Pengambilan hanya tersedia pada hari Sabtu atau Minggu." };
    }
  }
  if (input.terms_accepted !== true) {
    return { error: "Anda harus menyetujui Syarat & Ketentuan sebelum memesan." };
  }

  const sql = getMenuDb();
  if (!sql) {
    return { error: "Database pesanan belum terhubung. Hubungi admin." };
  }

  try {
    let subtotal = 0;
    const lines: {
      product_id: string;
      product_name: string;
      unit_price: number;
      quantity: number;
      line_total: number;
    }[] = [];

    for (const item of input.items) {
      if (item.quantity <= 0) {
        return { error: "Jumlah pesanan harus lebih dari 0." };
      }

      const rows = (await sql`
        select id, name, variant, selling_price, stock_qty, is_active, is_available
        from public.products
        where id::text = ${item.product_id}
        limit 1
      `) as Row[];

      const product = rows[0];
      if (!product || !product.is_active || !product.is_available) {
        return { error: "Salah satu menu tidak tersedia lagi." };
      }

      const price = n(product.selling_price);
      if (price <= 0) {
        return {
          error: `Harga "${String(product.name)}" belum ditentukan. Silakan pilih menu lain.`,
        };
      }

      const stock = n(product.stock_qty);
      if (stock <= 0) {
        return { error: `Stok "${String(product.name)}" sedang habis.` };
      }
      if (item.quantity > stock) {
        return {
          error: `Stok "${String(product.name)}" tidak cukup (tersedia ${stock} pcs).`,
        };
      }

      subtotal += price * item.quantity;
      lines.push({
        product_id: String(product.id),
        product_name: product.variant
          ? `${String(product.name)} (${String(product.variant)})`
          : String(product.name),
        unit_price: price,
        quantity: item.quantity,
        line_total: price * item.quantity,
      });
    }

    let discount = 0;
    let promoId: string | null = null;
    if (input.promo_code.trim()) {
      const promo = await validatePromoCodeNeon(input.promo_code, subtotal);
      if (promo.error) return { error: `Kode promo: ${promo.error}` };
      discount = promo.discount ?? 0;
      promoId = promo.promo_id ?? null;
    }

    const total = Math.max(0, subtotal - discount);
    const numberRows = (await sql`
      select public.generate_doc_number('ORD') as number
    `) as Row[];
    const orderNumber = String(numberRows[0]?.number ?? "");
    if (!orderNumber) return { error: "Gagal membuat nomor pesanan." };

    const pickupDate = input.fulfillment === "pickup" && input.pickup_date ? input.pickup_date.trim() : null;
    const pickupTime = input.fulfillment === "pickup" && input.pickup_time ? input.pickup_time.trim() : null;
    const publicCode = crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
    const inserted = (await sql`
      insert into public.orders (
        order_number, public_code, customer_name, customer_email, customer_phone,
        fulfillment, address, order_notes, payment_method,
        subtotal, discount_amount, promo_id, total,
        pickup_date, pickup_time, terms_accepted
      ) values (
        ${orderNumber}, ${publicCode}, ${input.customer_name.trim()},
        ${input.customer_email?.trim() || null}, ${(input.customer_phone || "").replace(/[\s\-()]/g, "")},
        ${input.fulfillment}::fulfillment_type,
        ${input.fulfillment === "delivery" ? input.address.trim() : null},
        ${input.order_notes?.trim() || null},
        ${input.payment_method || "Manual Bank Transfer"},
        ${subtotal}, ${discount}, ${promoId}::uuid, ${total},
        ${pickupDate}, ${pickupTime}, ${input.terms_accepted === true}
      )
      returning id, order_number, public_code
    `) as Row[];

    const order = inserted[0];
    if (!order) return { error: "Gagal menyimpan pesanan." };

    for (const line of lines) {
      await sql`
        insert into public.order_items (
          order_id, product_id, product_name, unit_price, quantity, line_total
        ) values (
          ${String(order.id)}::uuid, ${line.product_id}::uuid,
          ${line.product_name}, ${line.unit_price}, ${line.quantity},
          ${line.line_total}
        )
      `;
    }

    revalidatePath("/admin/sales");
    revalidatePath("/admin");

    return {
      success: "Pesanan berhasil dibuat.",
      order_id: String(order.id),
      orderId: String(order.id),
      order_number: String(order.order_number),
      orderNumber: String(order.order_number),
      public_code: String(order.public_code ?? ""),
      publicCode: String(order.public_code ?? ""),
      total,
      totalAmount: total,
    };
  } catch (err) {
    console.error("createOrderNeon error:", err);
    return {
      error: err instanceof Error ? err.message : "Gagal membuat pesanan.",
    };
  }
}

export async function getOrderByPublicCodeNeon(publicCode: string): Promise<Row | null> {
  const sql = getMenuDb();
  if (!sql) return null;
  try {
    const code = publicCode.trim().toUpperCase();
    if (!code) return null;
    const orders = (await sql`
      select o.id, o.order_number, o.public_code, o.fulfillment, o.status,
        o.pickup_date, o.pickup_time, o.total, o.created_at,
        coalesce((
          select json_agg(json_build_object('product_name', i.product_name, 'quantity', i.quantity, 'line_total', i.line_total) order by i.product_name)
          from public.order_items i
          where i.order_id = o.id
        ), '[]'::json) as order_items
      from public.orders o
      where o.public_code = ${code}
      limit 1
    `) as Row[];
    const order = orders[0];
    if (!order) return null;
    return {
      ...order,
      total: n(order.total),
      order_items: ((order.order_items as Row[]) ?? []).map((item) => ({
        ...item,
        quantity: n(item.quantity),
        line_total: n(item.line_total),
      })),
    };
  } catch (err) {
    console.error("getOrderByPublicCodeNeon error:", err);
    return null;
  }
}

export async function listOrdersNeon(): Promise<Row[]> {
  const sql = getMenuDb();
  if (!sql) return [];
  try {
    const orders = (await sql`
      select o.*, 
        coalesce((
          select json_agg(i order by i.product_name)
          from public.order_items i
          where i.order_id = o.id
        ), '[]'::json) as order_items
      from public.orders o
      order by o.created_at desc
    `) as Row[];

    return orders.map((order) => ({
      ...order,
      subtotal: n(order.subtotal),
      discount_amount: n(order.discount_amount),
      total: n(order.total),
      order_items: ((order.order_items as Row[]) ?? []).map((item) => ({
        ...item,
        unit_price: n(item.unit_price),
        quantity: n(item.quantity),
        line_total: n(item.line_total),
      })),
    }));
  } catch (err) {
    console.error("listOrdersNeon error:", err);
    return [];
  }
}

export async function setOrderStatusNeon(
  orderId: string,
  status: "processing" | "ready"
): Promise<{ error?: string; success?: string }> {
  const sql = getMenuDb();
  if (!sql) return { error: "Database belum terhubung." };
  try {
    await sql`
      update public.orders
      set status = ${status}::order_status, updated_at = now()
      where id = ${orderId}::uuid
        and status in ('confirmed', 'processing', 'ready')
    `;
    revalidatePath("/admin/sales");
    return { success: `Status pesanan diubah ke ${status}.` };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Gagal mengubah status." };
  }
}

async function getOrderWithItems(orderId: string) {
  const sql = getMenuDb();
  if (!sql) return null;
  const orders = (await sql`
    select * from public.orders where id = ${orderId}::uuid limit 1
  `) as Row[];
  const order = orders[0];
  if (!order) return null;
  const items = (await sql`
    select * from public.order_items where order_id = ${orderId}::uuid
  `) as Row[];
  return { order, items, sql };
}

export async function confirmOrderNeon(
  orderId: string
): Promise<{ error?: string; success?: string }> {
  try {
    const data = await getOrderWithItems(orderId);
    if (!data) return { error: "Pesanan tidak ditemukan." };
    const { order, items } = data;
    if (order.status !== "pending") {
      return { error: `Hanya pesanan pending yang bisa dikonfirmasi (status: ${order.status}).` };
    }
    if (order.stock_deducted) return { error: "Stok pesanan ini sudah dikurangi." };

    for (const item of items) {
      const stock = n(item.quantity);
      const rows = (await data.sql`
        select stock_qty from public.products where id = ${String(item.product_id)}::uuid
      `) as Row[];
      if (n(rows[0]?.stock_qty) < stock) {
        return { error: `Stok "${String(item.product_name)}" tidak cukup.` };
      }
    }

    for (const item of items) {
      await data.sql`
        update public.products
        set stock_qty = stock_qty - ${n(item.quantity)}, updated_at = now()
        where id = ${String(item.product_id)}::uuid
      `;
      await data.sql`
        insert into public.inventory_movements (
          movement_type, item_type, product_id, quantity,
          reference_type, reference_id, notes
        ) values (
          'out'::movement_type, 'finished_goods'::inventory_item_type,
          ${String(item.product_id)}::uuid, ${n(item.quantity)},
          'order'::movement_reference, ${orderId}::uuid,
          ${"Order confirmed: " + String(order.order_number)}
        )
      `;
    }

    await data.sql`
      update public.orders
      set status = 'confirmed'::order_status, stock_deducted = true, updated_at = now()
      where id = ${orderId}::uuid
    `;

    revalidatePath("/admin/sales");
    revalidatePath("/admin");
    revalidatePath("/catalog");
    revalidatePath("/");
    return { success: "Pesanan dikonfirmasi dan stok menu dikurangi." };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Gagal mengonfirmasi pesanan." };
  }
}

export async function completeOrderNeon(
  orderId: string
): Promise<{ error?: string; success?: string }> {
  try {
    const data = await getOrderWithItems(orderId);
    if (!data) return { error: "Pesanan tidak ditemukan." };
    const { order } = data;
    if (order.status === "completed" || order.status === "cancelled") {
      return { error: `Pesanan sudah berstatus ${order.status}.` };
    }
    if (!order.stock_deducted) {
      return { error: "Konfirmasi pesanan terlebih dahulu sebelum menyelesaikan." };
    }

    await data.sql`
      update public.orders
      set status = 'completed'::order_status, payment_status = 'paid'::payment_status, updated_at = now()
      where id = ${orderId}::uuid
    `;

    if (!order.revenue_recorded) {
      const txRows = (await data.sql`
        insert into public.financial_transactions (
          transaction_type, source, category, amount, transaction_date,
          reference_type, reference_id, description
        ) values (
          'income'::transaction_type, 'sales'::transaction_source, 'Online Sales',
          ${n(order.total)}, current_date, 'order', ${orderId}::uuid,
          ${"Order completed: " + String(order.order_number)}
        )
        returning *
      `) as any[];
      if (txRows[0]) {
        void syncFinanceToGoogleSheets(txRows[0]);
      }
    }

    await data.sql`
      update public.orders set revenue_recorded = true, updated_at = now()
      where id = ${orderId}::uuid
    `;

    revalidatePath("/admin/sales");
    revalidatePath("/admin/finance");
    revalidatePath("/admin");
    return { success: "Pesanan selesai dan pemasukan dicatat." };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Gagal menyelesaikan pesanan." };
  }
}

export async function cancelOrderNeon(
  orderId: string
): Promise<{ error?: string; success?: string }> {
  try {
    const data = await getOrderWithItems(orderId);
    if (!data) return { error: "Pesanan tidak ditemukan." };
    const { order, items } = data;
    if (order.status === "completed" || order.status === "cancelled") {
      return { error: `Pesanan berstatus ${order.status} tidak bisa dibatalkan.` };
    }

    if (order.stock_deducted) {
      for (const item of items) {
        await data.sql`
          update public.products
          set stock_qty = stock_qty + ${n(item.quantity)}, updated_at = now()
          where id = ${String(item.product_id)}::uuid
        `;
        await data.sql`
          insert into public.inventory_movements (
            movement_type, item_type, product_id, quantity,
            reference_type, reference_id, notes
          ) values (
            'in'::movement_type, 'finished_goods'::inventory_item_type,
            ${String(item.product_id)}::uuid, ${n(item.quantity)},
            'order_release'::movement_reference, ${orderId}::uuid,
            ${"Order cancelled: " + String(order.order_number)}
          )
        `;
      }
    }

    await data.sql`
      update public.orders
      set status = 'cancelled'::order_status, updated_at = now()
      where id = ${orderId}::uuid
    `;

    revalidatePath("/admin/sales");
    revalidatePath("/admin");
    revalidatePath("/catalog");
    revalidatePath("/");
    return { success: "Pesanan dibatalkan dan stok dikembalikan." };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Gagal membatalkan pesanan." };
  }
}

export async function refundOrderNeon(
  orderId: string
): Promise<{ error?: string; success?: string }> {
  try {
    const data = await getOrderWithItems(orderId);
    if (!data) return { error: "Pesanan tidak ditemukan." };
    const { order } = data;
    if (order.payment_status !== "paid") {
      return { error: "Hanya pesanan yang sudah dibayar yang bisa direfund." };
    }

    await data.sql`
      update public.orders
      set payment_status = 'refunded'::payment_status, updated_at = now()
      where id = ${orderId}::uuid
    `;

    const refundTxRows = (await data.sql`
      insert into public.financial_transactions (
        transaction_type, source, category, amount, transaction_date,
        reference_type, reference_id, description
      ) values (
        'expense'::transaction_type, 'sales'::transaction_source, 'Refunds',
        ${n(order.total)}, current_date, 'order_refund', ${orderId}::uuid,
        ${"Refund for order " + String(order.order_number)}
      )
      returning *
    `) as any[];
    if (refundTxRows[0]) {
      void syncFinanceToGoogleSheets(refundTxRows[0]);
    }

    revalidatePath("/admin/sales");
    revalidatePath("/admin/finance");
    return { success: "Pesanan direfund dan keuangan diperbarui." };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Gagal merefund pesanan." };
  }
}
