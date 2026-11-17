"use client";

import * as React from "react";
import Link from "next/link";
import {
  DollarSign,
  ShoppingCart,
  CakeSlice,
  Boxes,
  AlertTriangle,
  Factory,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Store,
  Calendar,
  CheckCircle2,
  Clock,
  ChevronRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatIDR, formatDate, humanizeStatus, STATUS_STYLES } from "@/lib/utils";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  LineChart,
  Line,
} from "recharts";
import type { Order, ProductionOrder, FinancialTransaction, Ingredient, Product } from "@/types/database";

interface OverviewProps {
  stats: {
    totalRevenue: number;
    totalExpenses: number;
    netProfit: number;
    totalOrders: number;
    totalProducts: number;
    totalRawMaterials: number;
    lowStockCount: number;
    totalProductions: number;
  };
  recentOrders: (Order & { profiles?: { full_name: string; phone: string | null } | null })[];
  recentTransactions: FinancialTransaction[];
  activeProductions: (ProductionOrder & { products?: { name: string; variant: string | null } | null })[];
  lowStockMaterials: Ingredient[];
  financialTrend: { date: string; income: number; expense: number }[];
}

export function OverviewClient({
  stats,
  recentOrders,
  recentTransactions,
  activeProductions,
  lowStockMaterials,
  financialTrend,
}: OverviewProps) {
  const [period, setPeriod] = React.useState<"today" | "week" | "month" | "all">("month");

  return (
    <div className="space-y-6">
      {/* Header with period toggle */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-chocolate sm:text-3xl">
            Business Overview
          </h1>
          <p className="mt-1 text-sm text-mutedbrown">
            Ringkasan performa terintegrasi Bites Numi (ERP, SCM, dan CRM).
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-caramel/30 bg-white p-1 shadow-sm">
          {(["today", "week", "month", "all"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                period === p
                  ? "bg-caramel text-white"
                  : "text-charcoal hover:bg-cream"
              }`}
            >
              {p === "today"
                ? "Hari Ini"
                : p === "week"
                ? "Minggu Ini"
                : p === "month"
                ? "Bulan Ini"
                : "Semua"}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Revenue */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-mutedbrown">
              Total Revenue
            </span>
            <div className="rounded-lg bg-green-100 p-2 text-green-700">
              <DollarSign className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="font-display text-2xl font-bold text-chocolate">
              {formatIDR(stats.totalRevenue)}
            </div>
            <p className="mt-1 flex items-center text-xs text-mutedbrown">
              <span className="font-medium text-green-700">Penjualan Diakui</span>
              <span className="ml-1">(Direct + Kantin Settled)</span>
            </p>
          </CardContent>
        </Card>

        {/* Estimated Net Profit */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-mutedbrown">
              Net Profit (Est.)
            </span>
            <div className={`rounded-lg p-2 ${stats.netProfit >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
              <TrendingUp className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className={`font-display text-2xl font-bold ${stats.netProfit >= 0 ? "text-emerald-700" : "text-red-700"}`}>
              {formatIDR(stats.netProfit)}
            </div>
            <p className="mt-1 text-xs text-mutedbrown">
              Revenue - Pengeluaran ({formatIDR(stats.totalExpenses)})
            </p>
          </CardContent>
        </Card>

        {/* Total Orders */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-mutedbrown">
              Total Orders
            </span>
            <div className="rounded-lg bg-caramel/20 p-2 text-caramel">
              <ShoppingCart className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="font-display text-2xl font-bold text-chocolate">
              {stats.totalOrders}
            </div>
            <p className="mt-1 text-xs text-mutedbrown">
              Pesanan online pelanggan website
            </p>
          </CardContent>
        </Card>

        {/* Low Stock Materials */}
        <Card className={stats.lowStockCount > 0 ? "border-amber-300 bg-amber-50/40" : ""}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-mutedbrown">
              Bahan Menipis
            </span>
            <div className={`rounded-lg p-2 ${stats.lowStockCount > 0 ? "bg-amber-100 text-amber-700" : "bg-cream text-mutedbrown"}`}>
              <AlertTriangle className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className={`font-display text-2xl font-bold ${stats.lowStockCount > 0 ? "text-amber-800" : "text-chocolate"}`}>
              {stats.lowStockCount} <span className="text-sm font-normal text-mutedbrown">bahan</span>
            </div>
            <p className="mt-1 text-xs text-mutedbrown">
              {stats.lowStockCount > 0 ? "Perlu restock via Procurement" : "Semua stok mencukupi"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-medium text-mutedbrown">Produk Aktif</p>
          <p className="mt-1 text-xl font-bold text-chocolate">{stats.totalProducts}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-mutedbrown">Bahan Baku Terdaftar</p>
          <p className="mt-1 text-xl font-bold text-chocolate">{stats.totalRawMaterials}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-mutedbrown">Batch Produksi</p>
          <p className="mt-1 text-xl font-bold text-chocolate">{stats.totalProductions}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-mutedbrown">Total Pengeluaran</p>
          <p className="mt-1 text-xl font-bold text-red-700">{formatIDR(stats.totalExpenses)}</p>
        </Card>
      </div>

      {/* Financial Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Arus Keuangan & Pendapatan</CardTitle>
          <CardDescription>
            Grafik perbandingan Pemasukan vs Pengeluaran berdasarkan pencatatan transaksi nyata.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {financialTrend.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-mutedbrown">
              <TrendingUp className="h-8 w-8 text-caramel/40" />
              <p className="mt-2 text-sm">Belum ada data transaksi keuangan.</p>
              <p className="text-xs">Data akan terisi otomatis saat pesanan, konsinyasi, atau PO dicatat.</p>
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={financialTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E9DDCC" />
                  <XAxis dataKey="date" stroke="#A89A8A" fontSize={12} />
                  <YAxis
                    stroke="#A89A8A"
                    fontSize={12}
                    tickFormatter={(v) => `${(v / 1000).toLocaleString()}k`}
                  />
                  <Tooltip
                    formatter={(val: number) => formatIDR(val)}
                    contentStyle={{ backgroundColor: "#FFFFFF", borderRadius: "8px", borderColor: "#C58B52" }}
                  />
                  <Legend />
                  <Bar dataKey="income" name="Pemasukan" fill="#2E7D32" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" name="Pengeluaran" fill="#C62828" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Two Columns: Recent Orders & Alerts/Upcoming */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Orders */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Pesanan Website Terbaru</CardTitle>
              <CardDescription>Pesanan online yang masuk dari customer</CardDescription>
            </div>
            <Link href="/admin/sales">
              <Button variant="ghost" size="sm" className="text-caramel">
                Lihat Semua <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentOrders.length === 0 ? (
              <p className="py-8 text-center text-sm text-mutedbrown">
                Belum ada pesanan masuk.
              </p>
            ) : (
              <div className="divide-y divide-cream-dark">
                {recentOrders.map((ord) => (
                  <div key={ord.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="font-medium text-chocolate">{ord.order_number}</p>
                      <p className="text-xs text-mutedbrown">
                        {ord.customer_name} • {formatDate(ord.created_at)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-chocolate">{formatIDR(ord.total_amount)}</p>
                      <Badge className={STATUS_STYLES[ord.status] || "bg-gray-100 text-gray-800"}>
                        {humanizeStatus(ord.status)}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Low Stock Alerts */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Peringatan Stok Bahan</CardTitle>
              <CardDescription>Bahan baku di bawah batas stok minimum</CardDescription>
            </div>
            <Link href="/admin/procurement">
              <Button variant="ghost" size="sm" className="text-caramel">
                Buat PO <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {lowStockMaterials.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-emerald-700">
                <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                <p className="mt-2 text-sm font-medium">Stok bahan baku dalam kondisi aman</p>
              </div>
            ) : (
              <div className="divide-y divide-cream-dark">
                {lowStockMaterials.map((mat) => (
                  <div key={mat.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="font-medium text-chocolate">{mat.name}</p>
                      <p className="text-xs text-mutedbrown">
                        Kategori: {mat.category || "Umum"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-red-600">
                        {mat.current_stock} {mat.unit}
                      </p>
                      <p className="text-xs text-mutedbrown">
                        Min: {mat.min_stock} {mat.unit}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Production & Financial Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Active Production */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Rencana & Aktivitas Produksi</CardTitle>
              <CardDescription>Batch produksi yang sedang direncanakan atau berjalan</CardDescription>
            </div>
            <Link href="/admin/production">
              <Button variant="ghost" size="sm" className="text-caramel">
                Kelola Produksi <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {activeProductions.length === 0 ? (
              <p className="py-8 text-center text-sm text-mutedbrown">
                Tidak ada batch produksi aktif saat ini.
              </p>
            ) : (
              <div className="divide-y divide-cream-dark">
                {activeProductions.map((p) => (
                  <div key={p.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="font-medium text-chocolate">{p.production_number}</p>
                      <p className="text-xs text-mutedbrown">
                        {p.products?.name || "Produk"} • Target: {p.target_quantity} pcs ({p.batch_count} batch)
                      </p>
                    </div>
                    <div className="text-right">
                      <Badge className={STATUS_STYLES[p.status] || "bg-gray-100 text-gray-800"}>
                        {humanizeStatus(p.status)}
                      </Badge>
                      <p className="mt-1 text-xs text-mutedbrown">
                        Tgl: {p.planned_date ? formatDate(p.planned_date) : "-"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Transactions */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Transaksi Keuangan Terkini</CardTitle>
              <CardDescription>Catatan arus kas masuk dan keluar terbaru</CardDescription>
            </div>
            <Link href="/admin/finance">
              <Button variant="ghost" size="sm" className="text-caramel">
                Lihat Keuangan <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentTransactions.length === 0 ? (
              <p className="py-8 text-center text-sm text-mutedbrown">
                Belum ada transaksi keuangan.
              </p>
            ) : (
              <div className="divide-y divide-cream-dark">
                {recentTransactions.slice(0, 5).map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="font-medium text-chocolate">{tx.category}</p>
                      <p className="text-xs text-mutedbrown">
                        {formatDate(tx.transaction_date)} • Sumber: {tx.source}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`font-semibold ${tx.transaction_type === "income" ? "text-emerald-700" : "text-red-700"}`}>
                        {tx.transaction_type === "income" ? "+" : "-"} {formatIDR(tx.amount)}
                      </p>
                      <Badge className={tx.transaction_type === "income" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}>
                        {tx.transaction_type === "income" ? "Pemasukan" : "Pengeluaran"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
