"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/table";
import { formatIDR, formatDate } from "@/lib/utils";
import { Download, BarChart3, TrendingUp, Store, ShoppingCart, DollarSign, Package } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";

interface ReportsProps {
  salesComparison: {
    directSalesTotal: number;
    consignmentSalesTotal: number;
    canteenCommissionTotal: number;
    netConsignmentIncome: number;
  };
  productSales: {
    name: string;
    quantity: number;
    revenue: number;
  }[];
  monthlyFinancials: {
    month: string;
    revenue: number;
    cogs: number;
    operatingExpenses: number;
    netProfit: number;
  }[];
}

const COLORS = ["#4A2C24", "#C58B52", "#795548", "#E9DDCC", "#2E7D32"];

export function ReportsClient({
  salesComparison,
  productSales,
  monthlyFinancials,
}: ReportsProps) {
  const exportFinancialCSV = () => {
    const headers = ["Bulan", "Pendapatan Diakui", "Beban Operasional", "Laba Bersih"];
    const rows = monthlyFinancials.map((m) => [
      m.month,
      m.revenue,
      m.operatingExpenses,
      m.netProfit,
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `laporan-keuangan-nomibites-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const channelData = [
    { name: "Direct / Website", value: salesComparison.directSalesTotal },
    { name: "Konsinyasi Kantin FEB", value: salesComparison.netConsignmentIncome },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan Bisnis & Analitik"
        description="Analisis performa penjualan multikanal (Website & Kantin FEB), profitabilitas, dan ekspor data."
        action={
          <Button onClick={exportFinancialCSV} variant="secondary">
            <Download className="h-4 w-4 mr-2" /> Ekspor Laporan CSV
          </Button>
        }
      />

      {/* Channel Comparison Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-mutedbrown">
            <ShoppingCart className="h-4 w-4 text-caramel" />
            Penjualan Direct Website
          </div>
          <p className="mt-2 text-2xl font-bold text-chocolate">
            {formatIDR(salesComparison.directSalesTotal)}
          </p>
          <p className="text-xs text-mutedbrown mt-1">Pesanan langsung via customer web</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-mutedbrown">
            <Store className="h-4 w-4 text-caramel" />
            Hasil Bersih Kantin FEB
          </div>
          <p className="mt-2 text-2xl font-bold text-chocolate">
            {formatIDR(salesComparison.netConsignmentIncome)}
          </p>
          <p className="text-xs text-mutedbrown mt-1">
            Setelah dipotong komisi kantin ({formatIDR(salesComparison.canteenCommissionTotal)})
          </p>
        </Card>

        <Card className="p-4 bg-cream/40 border-caramel/30">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-mutedbrown">
            <DollarSign className="h-4 w-4 text-green-700" />
            Total Akumulasi Revenue
          </div>
          <p className="mt-2 text-2xl font-bold text-green-800">
            {formatIDR(salesComparison.directSalesTotal + salesComparison.netConsignmentIncome)}
          </p>
          <p className="text-xs text-mutedbrown mt-1">Total pendapatan usaha masuk</p>
        </Card>
      </div>

      {/* Visual Analytics */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Sales by Channel Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Distribusi Saluran Penjualan</CardTitle>
            <CardDescription>Perbandingan omset antara Website vs Konsinyasi Kantin</CardDescription>
          </CardHeader>
          <CardContent>
            {channelData.every((d) => d.value === 0) ? (
              <p className="py-12 text-center text-sm text-mutedbrown">
                Belum ada data penjualan tercatat.
              </p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={channelData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    >
                      {channelData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: number) => formatIDR(val)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Product Sales Performance */}
        <Card>
          <CardHeader>
            <CardTitle>Performa Penjualan Produk</CardTitle>
            <CardDescription>Volume penjualan menurut jenis brownies dan cookies</CardDescription>
          </CardHeader>
          <CardContent>
            {productSales.length === 0 ? (
              <p className="py-12 text-center text-sm text-mutedbrown">
                Belum ada data penjualan per produk.
              </p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={productSales} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E9DDCC" />
                    <XAxis dataKey="name" stroke="#A89A8A" fontSize={11} />
                    <YAxis stroke="#A89A8A" fontSize={11} />
                    <Tooltip formatter={(val: number) => val} />
                    <Bar dataKey="quantity" name="Unit Terjual (pcs)" fill="#C58B52" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Financial Statement Table */}
      <Card>
        <CardHeader>
          <CardTitle>Laporan Keuangan & Laba Bersih</CardTitle>
          <CardDescription>
            Rekapitulasi berkala pendapatan yang diakui dan beban operasional riil.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {monthlyFinancials.length === 0 ? (
            <p className="py-8 text-center text-sm text-mutedbrown">
              Belum ada pencatatan transaksi untuk periode ini.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-cream-dark bg-cream/50 text-xs font-semibold text-mutedbrown">
                  <tr>
                    <th className="p-3">Periode Bulan</th>
                    <th className="p-3">Total Pendapatan Diakui</th>
                    <th className="p-3">Beban Operasional & Bahan</th>
                    <th className="p-3">Estimasi Laba Bersih</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-dark">
                  {monthlyFinancials.map((row, idx) => (
                    <tr key={idx} className="hover:bg-cream/20">
                      <td className="p-3 font-semibold text-chocolate">{row.month}</td>
                      <td className="p-3 font-medium text-emerald-700">{formatIDR(row.revenue)}</td>
                      <td className="p-3 text-red-700">{formatIDR(row.operatingExpenses)}</td>
                      <td className={`p-3 font-bold ${row.netProfit >= 0 ? "text-emerald-700" : "text-red-700"}`}>
                        {formatIDR(row.netProfit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
