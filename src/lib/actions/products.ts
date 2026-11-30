"use server";

import { requireAdmin } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import {
  isMenuDatabaseConfigured,
  saveMenuCategory,
  saveMenuItem,
  setMenuItemActive,
} from "@/lib/menu/store";

export interface ActionResult {
  error?: string;
  success?: string;
}

export interface ProductInput {
  id?: string;
  name: string;
  category_id: string | null;
  variant: string;
  description: string;
  selling_price: number;
  stock_qty: number;
  min_stock: number;
  is_available: boolean;
  image_url: string | null;
}

const NO_DATABASE_MESSAGE =
  "Database menu belum terhubung. Tambahkan DATABASE_URL di environment Vercel, lalu coba lagi.";

export async function saveProduct(input: ProductInput): Promise<ActionResult> {
  await requireAdmin();

  if (!isMenuDatabaseConfigured()) {
    return { error: NO_DATABASE_MESSAGE };
  }

  return saveMenuItem(input);
}

/**
 * Soft delete: deactivate the product so historical orders/recipes stay intact.
 */
export async function deactivateProduct(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!isMenuDatabaseConfigured()) return { error: NO_DATABASE_MESSAGE };
  return setMenuItemActive(id, false);
}

export async function activateProduct(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!isMenuDatabaseConfigured()) return { error: NO_DATABASE_MESSAGE };
  return setMenuItemActive(id, true);
}

export async function saveCategory(name: string): Promise<ActionResult> {
  await requireAdmin();
  if (!isMenuDatabaseConfigured()) return { error: NO_DATABASE_MESSAGE };
  return saveMenuCategory(name);
}

export async function refreshStorefront(): Promise<void> {
  revalidatePath("/");
  revalidatePath("/catalog");
  revalidatePath("/admin/products");
}
