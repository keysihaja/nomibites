import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { FinanceClient } from "@/components/admin/finance-client";
import { summarizeFinancialTransactions } from "@/lib/finance-summary";
import type { FinancialTransaction, ExpenseCategory } from "@/types/database";

export const metadata = { title: "Finance" };
export const dynamic = "force-dynamic";

export default async function AdminFinancePage() {
  await requireAdmin();
  const supabase = createClient();

  const [txRes, catRes] = await Promise.all([
    supabase
      .from("financial_transactions")
      .select("*")
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase.from("expense_categories").select("*").eq("is_active", true).order("name"),
  ]);

  const transactions = (txRes.data as FinancialTransaction[]) ?? [];
  const summary = summarizeFinancialTransactions(transactions);

  return (
    <FinanceClient
      initialTransactions={transactions}
      expenseCategories={(catRes.data as ExpenseCategory[]) ?? []}
      summary={summary}
    />
  );
}
