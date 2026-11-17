import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { FinanceClient } from "@/components/admin/finance-client";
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

  // Financial summary computed from real transactions
  const revenue = transactions
    .filter((t) => t.transaction_type === "income")
    .reduce((s, t) => s + Number(t.amount), 0);
  const expenses = transactions
    .filter((t) => t.transaction_type === "expense")
    .reduce((s, t) => s + Number(t.amount), 0);

  // COGS proxy: raw material purchases + canteen commission = production-side costs
  const cogs = transactions
    .filter(
      (t) =>
        t.transaction_type === "expense" &&
        (t.category === "Raw Material Purchase" || t.category === "Canteen Commission")
    )
    .reduce((s, t) => s + Number(t.amount), 0);

  const netProfit = revenue - expenses;
  const cashIn = revenue; // all recorded income is cash-in (manual transfer confirmation)
  const cashOut = expenses;

  return (
    <FinanceClient
      initialTransactions={transactions}
      expenseCategories={(catRes.data as ExpenseCategory[]) ?? []}
      summary={{
        revenue,
        expenses,
        cogs,
        operatingExpenses: expenses - cogs,
        netProfit,
        cashIn,
        cashOut,
      }}
    />
  );
}
