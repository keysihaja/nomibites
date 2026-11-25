import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { ReportsClient } from "@/components/admin/reports-client";

export const metadata = { title: "Reports & Analytics" };
export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  await requireAdmin();
  const supabase = createClient();

  const [ordersRes, settlementsRes, orderItemsRes, transactionsRes] = await Promise.all([
    supabase.from("orders").select("total_amount, status").neq("status", "cancelled"),
    supabase.from("consignment_settlements").select("gross_sales, commission_amount, net_amount"),
    supabase.from("order_items").select("product_name, quantity, line_total"),
    supabase.from("financial_transactions").select("*").order("transaction_date", { ascending: true }),
  ]);

  const orders = (ordersRes.data as any[]) ?? [];
  const settlements = (settlementsRes.data as any[]) ?? [];
  const orderItems = (orderItemsRes.data as any[]) ?? [];
  const transactions = (transactionsRes.data as any[]) ?? [];

  const directSalesTotal = orders.reduce((sum, o) => sum + Number(o.total_amount), 0);
  const consignmentSalesTotal = settlements.reduce((sum, s) => sum + Number(s.gross_sales), 0);
  const canteenCommissionTotal = settlements.reduce((sum, s) => sum + Number(s.commission_amount), 0);
  const netConsignmentIncome = settlements.reduce((sum, s) => sum + Number(s.net_amount), 0);

  // Group product sales
  const productMap = new Map<string, { qty: number; revenue: number }>();
  for (const item of orderItems) {
    const cur = productMap.get(item.product_name) ?? { qty: 0, revenue: 0 };
    cur.qty += Number(item.quantity);
    cur.revenue += Number(item.line_total);
    productMap.set(item.product_name, cur);
  }

  const productSales = Array.from(productMap.entries()).map(([name, data]) => ({
    name,
    quantity: data.qty,
    revenue: data.revenue,
  }));

  // Group monthly financials
  const monthMap = new Map<string, { rev: number; exp: number }>();
  for (const tx of transactions) {
    const month = tx.transaction_date.slice(0, 7); // YYYY-MM
    const cur = monthMap.get(month) ?? { rev: 0, exp: 0 };
    if (tx.transaction_type === "income") {
      cur.rev += Number(tx.amount);
    } else {
      cur.exp += Number(tx.amount);
    }
    monthMap.set(month, cur);
  }

  const monthlyFinancials = Array.from(monthMap.entries()).map(([month, data]) => ({
    month,
    revenue: data.rev,
    cogs: 0,
    operatingExpenses: data.exp,
    netProfit: data.rev - data.exp,
  }));

  return (
    <ReportsClient
      salesComparison={{
        directSalesTotal,
        consignmentSalesTotal,
        canteenCommissionTotal,
        netConsignmentIncome,
      }}
      productSales={productSales}
      monthlyFinancials={monthlyFinancials}
    />
  );
}
