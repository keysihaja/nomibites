"use client";

import * as React from "react";
import Link from "next/link";
import {
  Boxes,
  CakeSlice,
  AlertTriangle,
  Factory,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  Clock,
  History,
  CheckCircle2,
  ChevronRight,
  PackageCheck,
  Package,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { OnboardingGuide, useAutoOnboarding } from "@/components/admin/onboarding-guide";
import { formatIDR, formatDate, humanizeStatus, STATUS_STYLES } from "@/lib/utils";
import { HelpCircle } from "lucide-react";
import type { Order, ProductionOrder, FinancialTransaction, Ingredient, Product, InventoryMovement } from "@/types/database";

interface OverviewProps {
  stats: {
    totalRevenue: number;
    totalExpenses: number;
    cogs: number;
    operatingExpenses: number;
    netProfit: number;
    totalOrders: number;
    totalProducts: number;
    totalRawMaterials: number;
    totalFinishedGoodsStock: number;
    lowStockCount: number;
    totalProductions: number;
  };
  recentOrders: (Order & { profiles?: { full_name: string; phone: string | null } | null })[];
  recentTransactions: FinancialTransaction[];
  recentProductions?: (ProductionOrder & { products?: { name: string; variant: string | null } | null })[];
  recentMovements?: (InventoryMovement & { ingredients?: { name: string; unit: string } | null; products?: { name: string; variant: string | null } | null })[];
  activeProductions: (ProductionOrder & { products?: { name: string; variant: string | null } | null })[];
  lowStockMaterials: Ingredient[];
  financialTrend: { date: string; income: number; expense: number }[];
}

export function OverviewClient({
  stats,
  recentOrders,
  recentTransactions,
  recentProductions = [],
  recentMovements = [],
  activeProductions,
  lowStockMaterials,
}: OverviewProps) {
  const { open: guideOpen, setOpen: setGuideOpen } = useAutoOnboarding();

  return (
    <div className="space-y-6">
      <OnboardingGuide open={guideOpen} onClose={() => setGuideOpen(false)} />

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-chocolate sm:text-3xl">
            Dashboard Nomibites
          </h1>
          <p className="mt-1 text-sm text-mutedbrown">
            Pantau stok bahan, hitung produksi, dan kelola pesanan dengan mudah.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setGuideOpen(true)}
            className="border-caramel/40 text-chocolate hover:bg-cream gap-1.5"
          >
            <HelpCircle className="h-4 w-4 text-caramel" />
            Panduan Awal
          </Button>
          <Link href="/admin/production">
            <Button size="sm" className="bg-caramel hover:bg-caramel-dark text-white gap-1.5">
              <Factory className="h-4 w-4" />
              Kalkulator Produksi
            </Button>
          </Link>
        </div>
      </div>

      {/* Simple 4-Step Quick Guide Strip for New Users */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Link
          href="/admin/inventory"
          className="group rounded-xl border border-caramel/20 bg-white p-3.5 shadow-xs transition hover:border-caramel"
        >
          <span className="inline-block rounded-md bg-caramel/15 px-2 py-0.5 text-[10px] font-bold text-caramel">
            1. Bahan Baku
          </span>
          <p className="mt-1.5 text-sm font-semibold text-chocolate group-hover:text-caramel">
            Cek & Tambah Stok
          </p>
          <p className="mt-0.5 text-[11px] text-mutedbrown">Catat bahan yang tersedia</p>
        </Link>

        <Link
          href="/admin/recipes"
          className="group rounded-xl border border-caramel/20 bg-white p-3.5 shadow-xs transition hover:border-caramel"
        >
          <span className="inline-block rounded-md bg-caramel/15 px-2 py-0.5 text-[10px] font-bold text-caramel">
            2. Resep Produk
          </span>
          <p className="mt-1.5 text-sm font-semibold text-chocolate group-hover:text-caramel">
            Atur Takaran Bahan
          </p>
          <p className="mt-0.5 text-[11px] text-mutedbrown">Komposisi tiap 1 batch</p>
        </Link>

        <Link
          href="/admin/production"
          className="group rounded-xl border border-caramel/20 bg-white p-3.5 shadow-xs transition hover:border-caramel"
        >
          <span className="inline-block rounded-md bg-caramel/15 px-2 py-0.5 text-[10px] font-bold text-caramel">
            3. Produksi
          </span>
          <p className="mt-1.5 text-sm font-semibold text-chocolate group-hover:text-caramel">
            Hitung Kebutuhan Bahan
          </p>
          <p className="mt-0.5 text-[11px] text-mutedbrown">Otomatis cek bahan kurang</p>
        </Link>

        <Link
          href="/admin/finance"
          className="group rounded-xl border border-caramel/20 bg-white p-3.5 shadow-xs transition hover:border-caramel"
        >
          <span className="inline-block rounded-md bg-caramel/15 px-2 py-0.5 text-[10px] font-bold text-caramel">
            4. Keuangan & Sales
          </span>
          <p className="mt-1.5 text-sm font-semibold text-chocolate group-hover:text-caramel">
            Pantau Kas & Spreadsheet
          </p>
          <p className="mt-0.5 text-[11px] text-mutedbrown">Pemasukan & pengeluaran</p>
        </Link>
      </div>

      {/* 4 Core MVP Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Bahan Baku */}
        <Link href="/admin/inventory">
          <Card className="hover:border-caramel/50 transition-colors cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-mutedbrown">
                Total Bahan Baku
              </span>
              <div className="rounded-lg bg-caramel/15 p-2 text-caramel">
                <Boxes className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="font-display text-2xl font-bold text-chocolate">
                {stats.totalRawMaterials} <span className="text-sm font-normal text-mutedbrown">jenis</span>
              </div>
              <p className="mt-1 text-xs text-mutedbrown">
                Terdaftar di master inventaris bahan
              </p>
            </CardContent>
          </Card>
        </Link>

        {/* Total Produk Terdaftar */}
        <Link href="/admin/finished-goods">
          <Card className="hover:border-caramel/50 transition-colors cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-mutedbrown">
                Total Produk
              </span>
              <div className="rounded-lg bg-amber-100 p-2 text-amber-800">
                <CakeSlice className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="font-display text-2xl font-bold text-chocolate">
                {stats.totalProducts} <span className="text-sm font-normal text-mutedbrown">produk aktif</span>
              </div>
              <p className="mt-1 text-xs text-mutedbrown">
                Katalog brownies, cookies & bites
              </p>
            </CardContent>
          </Card>
        </Link>

        {/* Total Stok Produk Jadi */}
        <Link href="/admin/finished-goods">
          <Card className="hover:border-caramel/50 transition-colors cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-mutedbrown">
                Stok Produk Jadi
              </span>
              <div className="rounded-lg bg-emerald-100 p-2 text-emerald-700">
                <PackageCheck className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="font-display text-2xl font-bold text-emerald-800">
                {stats.totalFinishedGoodsStock} <span className="text-sm font-normal text-mutedbrown">pcs tersedia</span>
              </div>
              <p className="mt-1 text-xs text-mutedbrown">
                Siap dijual online & offline
              </p>
            </CardContent>
          </Card>
        </Link>

        {/* Bahan Baku Low Stock */}
        <Link href="/admin/inventory">
          <Card className={`hover:border-amber-400 transition-colors cursor-pointer ${stats.lowStockCount > 0 ? "border-amber-300 bg-amber-50/40" : ""}`}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-mutedbrown">
                Bahan Baku Low Stock
              </span>
              <div className={`rounded-lg p-2 ${stats.lowStockCount > 0 ? "bg-amber-100 text-amber-700 animate-pulse" : "bg-cream text-mutedbrown"}`}>
                <AlertTriangle className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className={`font-display text-2xl font-bold ${stats.lowStockCount > 0 ? "text-amber-800" : "text-chocolate"}`}>
                {stats.lowStockCount} <span className="text-sm font-normal text-mutedbrown">bahan</span>
              </div>
              <p className="mt-1 text-xs text-mutedbrown">
                {stats.lowStockCount > 0 ? "⚠️ Segera restock untuk produksi" : "✓ Semua bahan mencukupi"}
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Low Stock Warning Banner if any */}
      {lowStockMaterials.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
              <div>
                <h4 className="text-sm font-semibold text-amber-900">
                  {lowStockMaterials.length} Bahan Baku Mencapai atau Berada di Bawah Batas Minimum:
                </h4>
                <p className="text-xs text-amber-800 mt-0.5">
                  {lowStockMaterials.map(m => `${m.name} (${m.current_stock} ${m.unit})`).join(", ")}
                </p>
              </div>
            </div>
            <Link href="/admin/inventory">
              <Button size="sm" className="bg-amber-700 hover:bg-amber-800 text-white shrink-0 text-xs">
                Restock / Stock In
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Main Operational Tables: Riwayat Produksi & Riwayat Perubahan Stok */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Riwayat Produksi Terakhir */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Factory className="h-4 w-4 text-caramel" />
                Produksi Terakhir
              </CardTitle>
              <CardDescription>Batch produksi terbaru beserta status dan output</CardDescription>
            </div>
            <Link href="/admin/production">
              <Button variant="ghost" size="sm" className="text-caramel">
                Buka Produksi <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentProductions.length === 0 ? (
              <div className="py-8 text-center text-sm text-mutedbrown">
                <p>Belum ada rencana atau batch produksi.</p>
                <Link href="/admin/production" className="text-xs text-caramel hover:underline mt-1 inline-block">
                  Mulai hitung kebutuhan bahan & batch produksi
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-cream-dark">
                {recentProductions.map((p) => (
                  <div key={p.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="font-medium text-chocolate">{p.order_number}</p>
                      <p className="text-xs text-mutedbrown">
                        {p.products?.name || "Produk"} • Target: {p.planned_qty} pcs
                        {p.actual_qty !== null && p.actual_qty !== undefined && (
                          <span className="font-semibold text-emerald-700 ml-1">
                            (Hasil: {p.actual_qty} pcs)
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-mutedbrown/70 mt-0.5">
                        {formatDate(p.created_at)}
                      </p>
                    </div>
                    <div className="text-right">
                      <Badge className={STATUS_STYLES[p.status] || "bg-gray-100 text-gray-800"}>
                        {humanizeStatus(p.status)}
                      </Badge>
                      <p className="mt-1 text-xs text-mutedbrown">
                        {p.planned_batches} batch
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Riwayat Perubahan Stok Terbaru */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <History className="h-4 w-4 text-caramel" />
                Riwayat Perubahan Stok
              </CardTitle>
              <CardDescription>Pencatatan mutasi bahan baku dan produk jadi</CardDescription>
            </div>
            <Link href="/admin/movements">
              <Button variant="ghost" size="sm" className="text-caramel">
                Audit Lengkap <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentMovements.length === 0 ? (
              <p className="py-8 text-center text-sm text-mutedbrown">
                Belum ada data mutasi inventaris.
              </p>
            ) : (
              <div className="divide-y divide-cream-dark">
                {recentMovements.map((m) => {
                  const isRaw = m.item_type === "raw_material";
                  const itemName = isRaw ? (m.ingredients?.name || "Bahan Baku") : (m.products?.name || "Produk");
                  const unit = isRaw ? (m.ingredients?.unit || "") : "pcs";
                  const isPositive = m.quantity > 0;

                  return (
                    <div key={m.id} className="flex items-center justify-between py-3">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded ${
                            isRaw ? "bg-amber-100 text-amber-800" : "bg-chocolate/10 text-chocolate"
                          }`}>
                            {isRaw ? "Bahan" : "Produk"}
                          </span>
                          <p className="font-medium text-chocolate text-sm">{itemName}</p>
                        </div>
                        <p className="text-xs text-mutedbrown mt-0.5">
                          {formatDate(m.created_at)} • {m.notes || m.movement_type}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className={`font-mono text-sm font-bold ${
                          isPositive ? "text-emerald-700" : "text-rose-700"
                        }`}>
                          {isPositive ? `+${m.quantity}` : m.quantity} {unit}
                        </span>
                        <p className="text-[11px] text-mutedbrown">
                          {humanizeStatus(m.movement_type)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Summary: Order Website & Transaksi */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-base">Pesanan Pelanggan Website</CardTitle>
              <CardDescription>Pesanan e-commerce terintegrasi</CardDescription>
            </div>
            <Link href="/admin/sales">
              <Button variant="ghost" size="sm" className="text-caramel">
                Lihat Pesanan <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentOrders.length === 0 ? (
              <p className="py-6 text-center text-sm text-mutedbrown">
                Belum ada pesanan customer.
              </p>
            ) : (
              <div className="divide-y divide-cream-dark">
                {recentOrders.slice(0, 4).map((ord) => (
                  <div key={ord.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-medium text-chocolate text-sm">{ord.order_number}</p>
                      <p className="text-xs text-mutedbrown">
                        {ord.customer_name} • {formatDate(ord.created_at)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-chocolate text-sm">
                        {formatIDR((ord as any).total_amount ?? ord.total ?? 0)}
                      </p>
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

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-base">Ringkasan Arus Keuangan</CardTitle>
              <CardDescription>Pencatatan pendapatan vs pengeluaran</CardDescription>
            </div>
            <Link href="/admin/finance">
              <Button variant="ghost" size="sm" className="text-caramel">
                Detail Keuangan <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 py-2">
              <div className="rounded-lg bg-green-50/70 p-3 border border-green-200">
                <p className="text-xs font-medium text-green-800">Total Pendapatan</p>
                <p className="text-lg font-bold text-green-700 mt-1">{formatIDR(stats.totalRevenue)}</p>
              </div>
              <div className="rounded-lg bg-rose-50/70 p-3 border border-rose-200">
                <p className="text-xs font-medium text-rose-800">Total Pengeluaran</p>
                <p className="text-lg font-bold text-rose-700 mt-1">{formatIDR(stats.totalExpenses)}</p>
              </div>
              <div className="rounded-lg bg-cream/60 p-2.5 border border-cream-dark">
                <p className="text-[11px] font-medium text-mutedbrown">HPP (Bahan & Komisi)</p>
                <p className="text-sm font-semibold text-chocolate mt-0.5">{formatIDR(stats.cogs)}</p>
              </div>
              <div className="rounded-lg bg-cream/60 p-2.5 border border-cream-dark">
                <p className="text-[11px] font-medium text-mutedbrown">Biaya Operasional</p>
                <p className="text-sm font-semibold text-chocolate mt-0.5">{formatIDR(stats.operatingExpenses)}</p>
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-mutedbrown px-1 pb-2 border-b border-cream-dark">
              <span>Estimasi Laba Bersih:</span>
              <span className={`font-bold ${stats.netProfit >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                {formatIDR(stats.netProfit)}
              </span>
            </div>
            {recentTransactions.length === 0 ? (
              <p className="pt-4 pb-2 text-center text-xs text-mutedbrown">
                Belum ada transaksi keuangan tercatat.
              </p>
            ) : (
              <div className="mt-2 divide-y divide-cream-dark">
                {recentTransactions.slice(0, 3).map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between py-2 text-xs">
                    <div>
                      <p className="font-medium text-chocolate">{tx.category}</p>
                      <p className="text-[11px] text-mutedbrown">
                        {formatDate(tx.transaction_date)} • {tx.description}
                      </p>
                    </div>
                    <span className={`font-mono font-semibold ${tx.transaction_type === "income" ? "text-emerald-700" : "text-rose-700"}`}>
                      {tx.transaction_type === "income" ? "+" : "-"}{formatIDR(tx.amount)}
                    </span>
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
