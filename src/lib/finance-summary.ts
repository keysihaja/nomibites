import type { FinancialTransaction } from "@/types/database";

export interface FinancialSummary {
  revenue: number;
  expenses: number;
  cogs: number;
  operatingExpenses: number;
  netProfit: number;
  cashIn: number;
  cashOut: number;
}

/**
 * Computes consistent financial cashflow and profit metrics used by both
 * the Admin Dashboard overview and the Finance detail page.
 */
export function summarizeFinancialTransactions(
  transactions: FinancialTransaction[]
): FinancialSummary {
  const revenue = transactions
    .filter((t) => t.transaction_type === "income")
    .reduce((s, t) => s + Number(t.amount), 0);

  const expenses = transactions
    .filter((t) => t.transaction_type === "expense")
    .reduce((s, t) => s + Number(t.amount), 0);

  const cogs = transactions
    .filter(
      (t) =>
        t.transaction_type === "expense" &&
        (t.category === "Raw Material Purchase" || t.category === "Canteen Commission")
    )
    .reduce((s, t) => s + Number(t.amount), 0);

  const netProfit = revenue - expenses;

  return {
    revenue,
    expenses,
    cogs,
    operatingExpenses: expenses - cogs,
    netProfit,
    cashIn: revenue,
    cashOut: expenses,
  };
}
