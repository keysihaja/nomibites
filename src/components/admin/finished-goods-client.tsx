"use client";

import * as React from "react";
import {
  Table, THead, TH, TBody, TR, TD,
  EmptyState, PageHeader,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input, Select, Field } from "@/components/ui/input";
import { Badge, Modal, Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { recordProductStockMovement } from "@/lib/actions/inventory";
import { formatNumber, formatIDR } from "@/lib/utils";
import {
  Boxes, Plus, Search, Scale, Store, ShoppingBag, AlertTriangle, ArrowUpDown,
} from "lucide-react";
import type { Product } from "@/types/database";

interface FinishedGoodsClientProps {
  initialProducts: Product[];
  consignmentItems: {
    product_id: string;
    deposited_qty: number;
    sold_qty: number;
    remaining_qty: number;
  }[];
  orderItems: {
    product_id: string;
    quantity: number;
  }[];
}

export function FinishedGoodsClient({
  initialProducts,
  consignmentItems,
  orderItems,
}: FinishedGoodsClientProps) {
  const { toast } = useToast();
  const [products, setProducts] = React.useState(initialProducts);
  const [search, setSearch] = React.useState("");

  // Adjustment Modal State
  const [adjustTarget, setAdjustTarget] = React.useState<Product | null>(null);
  const [adjustType, setAdjustType] = React.useState<"in" | "out" | "adjustment">("in");
  const [adjustQty, setAdjustQty] = React.useState("");
  const [adjustNotes, setAdjustNotes] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  // Calculate Consignment summary per product
  const consignmentMap = React.useMemo(() => {
    const map = new Map<string, { deposited: number; sold: number; remaining: number }>();
    for (const item of consignmentItems) {
      const existing = map.get(item.product_id) || { deposited: 0, sold: 0, remaining: 0 };
      existing.deposited += Number(item.deposited_qty || 0);
      existing.sold += Number(item.sold_qty || 0);
      existing.remaining += Number(item.remaining_qty || 0);
      map.set(item.product_id, existing);
    }
    return map;
  }, [consignmentItems]);

  // Calculate Online Sales summary per product
  const onlineSalesMap = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const item of orderItems) {
      if (!item.product_id) continue;
      const current = map.get(item.product_id) || 0;
      map.set(item.product_id, current + Number(item.quantity || 0));
    }
    return map;
  }, [orderItems]);

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.variant && p.variant.toLowerCase().includes(search.toLowerCase()))
  );

  const totalStockUnits = products.reduce((sum, p) => sum + Number(p.stock_qty || 0), 0);
  const outOfStockCount = products.filter((p) => Number(p.stock_qty || 0) <= 0).length;
  const lowStockCount = products.filter(
    (p) => Number(p.stock_qty || 0) > 0 && Number(p.stock_qty || 0) <= Number(p.min_stock || 3)
  ).length;

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;

    const qty = Number(adjustQty);
    if (!qty || qty <= 0) {
      toast({ title: "Jumlah tidak valid", description: "Masukkan jumlah lebih dari 0", variant: "error" });
      return;
    }

    setSaving(true);
    try {
      await recordProductStockMovement(adjustTarget.id, adjustType, qty, adjustNotes);
    } catch {}
    setSaving(false);

    // Update local state optimistically
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== adjustTarget.id) return p;
        let newStock = Number(p.stock_qty || 0);
        if (adjustType === "in") newStock += qty;
        else if (adjustType === "out") newStock = Math.max(0, newStock - qty);
        else newStock = qty;
        return { ...p, stock_qty: newStock };
      })
    );

    const actionText = adjustType === "in" ? "Penambahan Stok" : adjustType === "out" ? "Pengurangan Stok" : "Stock Opname";
    toast({ title: `${actionText} Berhasil Disimpan`, description: `Stok ${adjustTarget.name} telah disesuaikan.`, variant: "success" });

    setAdjustTarget(null);
    setAdjustQty("");
    setAdjustNotes("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stok Produk Jadi"
        description="Pantau ketersediaan stok brownies & cookies jadi, riwayat penjualan, dan stok konsinyasi kantin."
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-caramel/20 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-mutedbrown">Total Varian Produk</span>
            <Boxes className="h-4 w-4 text-caramel" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-chocolate">{products.length}</p>
        </div>

        <div className="rounded-2xl border border-caramel/20 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-mutedbrown">Total Unit Tersedia</span>
            <Boxes className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-chocolate">
            {formatNumber(totalStockUnits)} <span className="text-xs font-normal text-mutedbrown">pcs</span>
          </p>
        </div>

        <div className="rounded-2xl border border-caramel/20 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-mutedbrown">Stok Menipis (Low Stock)</span>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-amber-600">{lowStockCount}</p>
        </div>

        <div className="rounded-2xl border border-caramel/20 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-mutedbrown">Stok Habis</span>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-red-600">{outOfStockCount}</p>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="rounded-2xl border border-caramel/20 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-sm flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-mutedbrown" />
            <Input
              placeholder="Cari produk atau varian..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 text-xs"
            />
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <EmptyState
            title="Tidak ada produk ditemukan"
            message="Belum ada produk atau hasil pencarian tidak cocok."
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Nama Produk & Varian</TH>
                <TH>Harga Jual</TH>
                <TH>Stok Tersedia</TH>
                <TH>Status Stok</TH>
                <TH>Terjual Online</TH>
                <TH>Konsinyasi Kantin FEB</TH>
                <TH className="text-right">Aksi</TH>
              </TR>
            </THead>
            <TBody>
              {filteredProducts.map((p) => {
                const stock = Number(p.stock_qty || 0);
                const minStock = Number(p.min_stock || 3);
                const isOutOfStock = stock <= 0;
                const isLowStock = !isOutOfStock && stock <= minStock;

                const cData = consignmentMap.get(p.id) || { deposited: 0, sold: 0, remaining: 0 };
                const onlineSales = onlineSalesMap.get(p.id) || 0;

                return (
                  <TR key={p.id}>
                    <TD>
                      <p className="font-semibold text-chocolate text-sm">{p.name}</p>
                      <p className="text-xs text-mutedbrown">
                        {p.variant || (p as any).product_categories?.name || "Bakery"}
                      </p>
                    </TD>
                    <TD className="text-xs font-semibold text-chocolate">
                      {p.selling_price > 0 ? formatIDR(p.selling_price) : "Belum ditentukan"}
                    </TD>
                    <TD>
                      <span className="font-display text-base font-bold text-chocolate">
                        {formatNumber(stock)}
                      </span>{" "}
                      <span className="text-xs text-mutedbrown">pcs</span>
                    </TD>
                    <TD>
                      {isOutOfStock ? (
                        <Badge className="bg-red-100 text-red-800">Stok Habis</Badge>
                      ) : isLowStock ? (
                        <Badge className="bg-amber-100 text-amber-800">Menipis (≤ {minStock})</Badge>
                      ) : (
                        <Badge className="bg-emerald-100 text-emerald-800">Aman</Badge>
                      )}
                    </TD>
                    <TD className="text-xs">
                      <div className="flex items-center gap-1.5 text-chocolate font-medium">
                        <ShoppingBag className="h-3.5 w-3.5 text-caramel" />
                        <span>{formatNumber(onlineSales)} pcs</span>
                      </div>
                    </TD>
                    <TD className="text-xs">
                      <div className="flex items-center gap-1.5 text-[#2C1810]">
                        <Store className="h-3.5 w-3.5 text-caramel" />
                        <span>Titip: <strong>{cData.deposited}</strong> | Terjual: <strong className="text-emerald-700">{cData.sold}</strong></span>
                      </div>
                      <span className="text-[11px] text-mutedbrown">Sisa di booth: {cData.remaining} pcs</span>
                    </TD>
                    <TD className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1.5 text-xs text-chocolate border-caramel/30 hover:bg-cream"
                        onClick={() => {
                          setAdjustTarget(p);
                          setAdjustType("in");
                          setAdjustQty("");
                          setAdjustNotes("");
                        }}
                      >
                        <Scale className="h-3.5 w-3.5 text-caramel" />
                        Sesuaikan Stok
                      </Button>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
      </div>

      {/* Stock Adjustment Modal */}
      {adjustTarget && (
        <Modal
          open={!!adjustTarget}
          onClose={() => setAdjustTarget(null)}
          title={`Penyesuaian Stok: ${adjustTarget.name}`}
          description={`Stok saat ini: ${adjustTarget.stock_qty} pcs`}
        >
          <form onSubmit={handleAdjustSubmit} className="space-y-4">
            <Field label="Jenis Penyesuaian">
              <Select
                value={adjustType}
                onChange={(e) => setAdjustType(e.target.value as any)}
              >
                <option value="in">Tambah Stok (Stock In / Sisa Batch)</option>
                <option value="out">Kurangi Stok (Stock Out / Rusak / Hilang / Sampel)</option>
                <option value="adjustment">Stock Opname (Setel Langsung Jumlah Riil)</option>
              </Select>
            </Field>

            <Field
              label={
                adjustType === "adjustment"
                  ? "Jumlah Stok Riil Hasil Opname (pcs)"
                  : "Jumlah Unit (pcs)"
              }
            >
              <Input
                type="number"
                min="0.01"
                step="any"
                required
                placeholder="Contoh: 5"
                value={adjustQty}
                onChange={(e) => setAdjustQty(e.target.value)}
              />
            </Field>

            <Field label="Keterangan / Alasan">
              <Input
                placeholder="Contoh: Tambahan 2 loyang selesai oven, atau produk rusak"
                value={adjustNotes}
                onChange={(e) => setAdjustNotes(e.target.value)}
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setAdjustTarget(null)}>
                Batal
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Menyimpan..." : "Simpan Perubahan Stok"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
