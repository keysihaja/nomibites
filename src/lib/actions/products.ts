"use server";

import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export interface ActionResult {
  error?: string;
  success?: string;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export interface ProductInput {
  id?: string;
  name: string;
  category_id: string | null;
  variant: string;
  description: string;
  selling_price: number;
  min_stock: number;
  is_available: boolean;
  image_url: string | null;
}

function validateProduct(input: ProductInput): string | null {
  if (!input.name.trim()) return "Product name is required.";
  if (input.selling_price < 0) return "Price cannot be negative.";
  if (input.min_stock < 0) return "Minimum stock cannot be negative.";
  return null;
}

export async function saveProduct(input: ProductInput): Promise<ActionResult> {
  await requireAdmin();

  const validationError = validateProduct(input);
  if (validationError) return { error: validationError };

  const supabase = createClient();

  const values = {
    name: input.name.trim(),
    category_id: input.category_id || null,
    variant: input.variant.trim() || null,
    description: input.description.trim() || null,
    selling_price: input.selling_price,
    min_stock: input.min_stock,
    is_available: input.is_available,
    image_url: input.image_url,
    slug: slugify(input.name + (input.variant ? ` ${input.variant}` : "")),
  };

  let error;
  if (input.id) {
    ({ error } = await supabase.from("products").update(values).eq("id", input.id));
  } else {
    ({ error } = await supabase.from("products").insert(values));
  }

  if (error) {
    if (error.code === "23505") return { error: "A product with this name/variant already exists." };
    return { error: error.message };
  }

  revalidatePath("/admin/products");
  revalidatePath("/products");
  return { success: input.id ? "Product updated." : "Product added." };
}

/**
 * Soft delete: deactivate the product so historical orders/recipes stay intact.
 */
export async function deactivateProduct(id: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase
    .from("products")
    .update({ is_active: false, is_available: false })
    .eq("id", id);

  if (error) return { error: error.message };
  revalidatePath("/admin/products");
  revalidatePath("/products");
  return { success: "Product deactivated. Historical data is preserved." };
}

export async function activateProduct(id: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase
    .from("products")
    .update({ is_active: true })
    .eq("id", id);

  if (error) return { error: error.message };
  revalidatePath("/admin/products");
  return { success: "Product reactivated." };
}

export async function saveCategory(name: string): Promise<ActionResult> {
  await requireAdmin();
  if (!name.trim()) return { error: "Category name is required." };
  const supabase = createClient();
  const { error } = await supabase
    .from("product_categories")
    .insert({ name: name.trim(), slug: slugify(name) });

  if (error) return { error: error.message };
  revalidatePath("/admin/products");
  return { success: "Category added." };
}
