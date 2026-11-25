import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { SESSION_COOKIE } from "@/lib/session";
import { runQuerySpec } from "@/lib/supabase/server";

const ALLOWED_TABLES = new Set([
  "products",
  "product_categories",
  "ingredients",
  "recipes",
  "recipe_items",
  "production_orders",
  "production_consumptions",
  "inventory_movements",
  "suppliers",
  "purchase_requests",
  "purchase_request_items",
  "purchase_orders",
  "purchase_order_items",
  "goods_receipts",
  "goods_receipt_items",
  "orders",
  "order_items",
  "consignment_batches",
  "consignment_items",
  "consignment_settlements",
  "expense_categories",
  "financial_transactions",
  "promotions",
  "feedback",
  "complaints",
  "profiles",
  "site_settings",
]);

export async function POST(request: Request) {
  const userId = cookies().get(SESSION_COOKIE)?.value;
  if (!userId) {
    return NextResponse.json({ error: { message: "Unauthorized" } }, { status: 401 });
  }

  const { rows } = await query<any>(
    "select role from public.profiles where id = $1::uuid",
    [userId],
    userId
  );
  if (rows[0]?.role !== "admin") {
    return NextResponse.json({ error: { message: "Forbidden" } }, { status: 403 });
  }

  let spec: any;
  try {
    spec = await request.json();
  } catch {
    return NextResponse.json({ error: { message: "Invalid request" } }, { status: 400 });
  }

  if (!spec || typeof spec.table !== "string" || !ALLOWED_TABLES.has(spec.table)) {
    return NextResponse.json({ error: { message: "Table not allowed" } }, { status: 403 });
  }
  if (spec.mode && spec.mode !== "select") {
    return NextResponse.json({ error: { message: "Writes must use Server Actions" } }, { status: 403 });
  }

  const result = await runQuerySpec({ ...spec, mode: "select" }, userId);
  return NextResponse.json(result);
}
