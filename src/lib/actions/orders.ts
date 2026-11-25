"use server";

import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import type { Order } from "@/types/database";

/** Reload the sales table from the database via a Server Action. */
export async function getOrders(): Promise<Order[]> {
  await requireAdmin();
  const supabase = createClient();
  const { data, error } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Order[];
}
