"use server";

import { createClient } from "@/lib/supabase/server";
import { requireAdmin, requireUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "./products";

// ---------------------------------------------------------------------------
// ADMIN: complaints handling
// ---------------------------------------------------------------------------

export async function updateComplaint(
  complaintId: string,
  values: {
    status?: "new" | "in_review" | "responded" | "resolved";
    admin_response?: string;
    internal_notes?: string;
  }
): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase
    .from("complaints")
    .update(values)
    .eq("id", complaintId);
  if (error) return { error: error.message };
  revalidatePath("/admin/feedback");
  return { success: "Complaint updated." };
}

// ---------------------------------------------------------------------------
// ADMIN: promotions
// ---------------------------------------------------------------------------

export interface PromotionInput {
  id?: string;
  name: string;
  code: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_purchase: number;
  bundle_description: string;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
}

export async function savePromotion(input: PromotionInput): Promise<ActionResult> {
  await requireAdmin();

  if (!input.name.trim()) return { error: "Promotion name is required." };
  if (!input.code.trim()) return { error: "Promo code is required." };
  if (input.discount_value <= 0) return { error: "Discount value must be greater than 0." };
  if (input.discount_type === "percentage" && input.discount_value > 100) {
    return { error: "Percentage discount cannot exceed 100%." };
  }
  if (input.min_purchase < 0) return { error: "Minimum purchase cannot be negative." };
  if (input.start_date && input.end_date && input.start_date > input.end_date) {
    return { error: "End date must be after start date." };
  }

  const supabase = createClient();
  const values = {
    name: input.name.trim(),
    code: input.code.trim().toUpperCase(),
    discount_type: input.discount_type,
    discount_value: input.discount_value,
    min_purchase: input.min_purchase,
    bundle_description: input.bundle_description.trim() || null,
    start_date: input.start_date || null,
    end_date: input.end_date || null,
    is_active: input.is_active,
  };

  let error;
  if (input.id) {
    ({ error } = await supabase.from("promotions").update(values).eq("id", input.id));
  } else {
    ({ error } = await supabase.from("promotions").insert(values));
  }

  if (error) {
    if (error.code === "23505") return { error: "This promo code is already in use." };
    return { error: error.message };
  }
  revalidatePath("/admin/promotions");
  return { success: input.id ? "Promotion updated." : "Promotion created." };
}

export async function togglePromotion(id: string, isActive: boolean): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase
    .from("promotions")
    .update({ is_active: isActive })
    .eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/promotions");
  return { success: isActive ? "Promotion activated." : "Promotion deactivated." };
}

export async function deletePromotion(id: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase.from("promotions").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/promotions");
  return { success: "Promotion deleted." };
}

// ---------------------------------------------------------------------------
// ADMIN: site settings (real contact info — no fake data hardcoded)
// ---------------------------------------------------------------------------

export async function saveSiteSettings(
  values: Record<string, string>
): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();

  for (const [key, value] of Object.entries(values)) {
    const { error } = await supabase
      .from("site_settings")
      .upsert({ key, value: value.trim(), updated_at: new Date().toISOString() });
    if (error) return { error: `${key}: ${error.message}` };
  }

  revalidatePath("/admin/settings");
  revalidatePath("/contact");
  revalidatePath("/");
  return { success: "Settings saved." };
}

// ---------------------------------------------------------------------------
// CUSTOMER: feedback, complaints, profile
// ---------------------------------------------------------------------------

export async function submitFeedback(input: {
  rating: number;
  comment: string;
  product_id: string | null;
  order_id: string | null;
}): Promise<ActionResult> {
  const profile = await requireUser();
  if (profile.role !== "customer") {
    return { error: "Only customers can submit feedback." };
  }
  if (!input.rating || input.rating < 1 || input.rating > 5) {
    return { error: "Please provide a rating between 1 and 5." };
  }

  const supabase = createClient();
  const { error } = await supabase.from("feedback").insert({
    customer_id: profile.id,
    rating: input.rating,
    comment: input.comment.trim() || null,
    product_id: input.product_id,
    order_id: input.order_id,
  });

  if (error) return { error: error.message };
  revalidatePath("/account/reviews");
  revalidatePath("/products");
  return { success: "Thank you for your feedback!" };
}

export async function submitComplaint(input: {
  category: string;
  description: string;
  order_id: string | null;
}): Promise<ActionResult> {
  const profile = await requireUser();
  if (profile.role !== "customer") {
    return { error: "Only customers can submit complaints." };
  }
  if (!input.category) return { error: "Please choose a complaint category." };
  if (!input.description.trim()) return { error: "Please describe the complaint." };

  const supabase = createClient();
  const { error } = await supabase.from("complaints").insert({
    customer_id: profile.id,
    category: input.category,
    description: input.description.trim(),
    order_id: input.order_id,
  });

  if (error) return { error: error.message };
  revalidatePath("/account");
  return { success: "Your complaint has been submitted. We will review it soon." };
}

export async function updateMyProfile(input: {
  full_name: string;
  phone: string;
  address: string;
}): Promise<ActionResult> {
  const profile = await requireUser();
  if (!input.full_name.trim()) return { error: "Name is required." };

  const supabase = createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: input.full_name.trim(),
      phone: input.phone.trim() || null,
      address: input.address.trim() || null,
    })
    .eq("id", profile.id);

  if (error) return { error: error.message };
  revalidatePath("/account");
  return { success: "Profile updated." };
}

export async function triggerGoogleSheetsFullSync(): Promise<ActionResult> {
  await requireAdmin();
  const { syncAllDatabaseToGoogleSheets } = await import("@/lib/google-sheets");
  return syncAllDatabaseToGoogleSheets();
}
