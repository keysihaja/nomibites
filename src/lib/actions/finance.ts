"use server";

import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "./products";

// ---------------------------------------------------------------------------
// Manual finance entries (auto entries come from sales/consignment/procurement)
// ---------------------------------------------------------------------------

export interface ManualTransactionInput {
  transaction_type: "income" | "expense";
  category: string;
  amount: number;
  transaction_date: string;
  description: string;
}

export async function createManualTransaction(
  input: ManualTransactionInput
): Promise<ActionResult> {
  await requireAdmin();

  if (input.amount <= 0) return { error: "Amount must be greater than 0." };
  if (!input.category.trim()) return { error: "Category is required." };
  if (!input.description.trim()) return { error: "Description is required." };

  const supabase = createClient();
  const { error } = await supabase.from("financial_transactions").insert({
    transaction_type: input.transaction_type,
    source: "manual",
    category: input.category.trim(),
    amount: input.amount,
    transaction_date: input.transaction_date || new Date().toISOString().slice(0, 10),
    description: input.description.trim(),
  });

  if (error) return { error: error.message };
  revalidatePath("/admin/finance");
  revalidatePath("/admin");
  return { success: "Transaction recorded." };
}

export async function deleteManualTransaction(id: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();

  // only manual transactions may be deleted — automatic ones are audit records
  const { count, error: checkError } = await supabase
    .from("financial_transactions")
    .select("id", { count: "exact", head: true })
    .eq("id", id)
    .eq("source", "manual");

  if (checkError) return { error: checkError.message };
  if (!count) {
    return {
      error:
        "Automatic transactions (from sales, consignment or purchases) cannot be deleted — they mirror real business events.",
    };
  }

  const { error } = await supabase.from("financial_transactions").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/finance");
  revalidatePath("/admin");
  return { success: "Transaction deleted." };
}

export async function saveExpenseCategory(name: string): Promise<ActionResult> {
  await requireAdmin();
  if (!name.trim()) return { error: "Category name is required." };
  const supabase = createClient();
  const { error } = await supabase.from("expense_categories").insert({ name: name.trim() });
  if (error) return { error: error.message };
  revalidatePath("/admin/finance");
  return { success: "Expense category added." };
}
