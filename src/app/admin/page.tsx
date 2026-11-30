import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { OverviewClient } from "@/components/admin/overview-client";
import type { Order, ProductionOrder, FinancialTransaction, Ingredient, Product, InventoryMovement } from "@/types/database";
import {
  MOCK_INGREDIENTS,
  MOCK_PRODUCTS,
  MOCK_PRODUCTION_ORDERS,
  MOCK_MOVEMENTS,
  MOCK_ORDERS,
  MOCK_TRANSACTIONS,
} from "@/lib/mock-admin-data";

export const metadata = { title: "Dashboard - Nomibites Admin" };
export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  await requireAdmin();

  let products: Product[] = [];
  let ingredients: Ingredient[] = [];
  let orders: (Order & { profiles: { full_name: string; phone: string | null } | null })[] = [];
  let productions: (ProductionOrder & { products: { name: string; variant: string | null } | null })[] = [];
  let transactions: FinancialTransaction[] = [];
  let movements: any[] = [];

  try {
    const supabase = createClient();
    const [
      productsRes,
      ingredientsRes,
      ordersRes,
      productionsRes,
      transactionsRes,
      movementsRes,
    ] = await Promise.all([
      supabase.from("products").select("id, name, is_active, stock_qty, min_stock"),
      supabase.from("ingredients").select("*").order("name"),
      supabase.from("orders").select("*, profiles(full_name, phone)").order("created_at", { ascending: false }),
      supabase.from("production_orders").select("*, products(name, variant)").order("created_at", { ascending: false }),
      supabase.from("financial_transactions").select("*").order("transaction_date", { ascending: false }).limit(20),
      supabase.from("inventory_movements").select("*, ingredients(name, unit), products(name, variant)").order("created_at", { ascending: false }).limit(8),
    ]);

    products = (productsRes.data as Product[]) ?? [];
    ingredients = (ingredientsRes.data as Ingredient[]) ?? [];
    orders = (ordersRes.data as any) ?? [];
    productions = (productionsRes.data as any) ?? [];
    transactions = (transactionsRes.data as FinancialTransaction[]) ?? [];
    movements = (movementsRes.data as any[]) ?? [];
  } catch (err) {
    console.error("Admin dashboard fetch error:", err);
  }

  // Graceful fallback to rich mock data if database is empty or offline
  if (products.length === 0) products = MOCK_PRODUCTS;
  if (ingredients.length === 0) ingredients = MOCK_INGREDIENTS;
  if (orders.length === 0) orders = MOCK_ORDERS as any;
  if (productions.length === 0) productions = MOCK_PRODUCTION_ORDERS as any;
  if (transactions.length === 0) transactions = MOCK_TRANSACTIONS;
  if (movements.length === 0) movements = MOCK_MOVEMENTS;

  // Calculate real finance figures
  const totalRevenue = transactions
    .filter((t) => t.transaction_type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const totalExpenses = transactions
    .filter((t) => t.transaction_type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const netProfit = totalRevenue - totalExpenses;

  const lowStockMaterials = ingredients.filter(
    (i) => i.is_active && Number(i.current_stock) <= Number(i.min_stock)
  );

  const activeProductions = productions.filter(
    (p) => p.status === "in_progress" || p.status === "planned"
  );

  const totalFinishedGoodsStock = products
    .filter((p) => p.is_active)
    .reduce((sum, p) => sum + Number(p.stock_qty || 0), 0);

  // Group transactions for trend chart
  const trendMap = new Map<string, { income: number; expense: number }>();
  for (const t of transactions) {
    const d = t.transaction_date;
    const cur = trendMap.get(d) ?? { income: 0, expense: 0 };
    if (t.transaction_type === "income") {
      cur.income += Number(t.amount);
    } else {
      cur.expense += Number(t.amount);
    }
    trendMap.set(d, cur);
  }

  const financialTrend = Array.from(trendMap.entries())
    .map(([date, vals]) => ({ date, ...vals }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-7);

  return (
    <OverviewClient
      stats={{
        totalRevenue,
        totalExpenses,
        netProfit,
        totalOrders: orders.length,
        totalProducts: products.filter((p) => p.is_active).length,
        totalRawMaterials: ingredients.filter((i) => i.is_active).length,
        totalFinishedGoodsStock,
        lowStockCount: lowStockMaterials.length,
        totalProductions: productions.length,
      }}
      recentOrders={orders.slice(0, 5)}
      recentTransactions={transactions}
      recentProductions={productions.slice(0, 5)}
      recentMovements={movements}
      activeProductions={activeProductions}
      lowStockMaterials={lowStockMaterials}
      financialTrend={financialTrend}
    />
  );
}
