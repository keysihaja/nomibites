"use client";

import * as React from "react";
import {
  Table, THead, TH, TBody, TR, TD,
  EmptyState, PageHeader,
} from "@/components/ui/table";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/card";
import { formatNumber, formatDateTime, humanizeStatus } from "@/lib/utils";
import {
  History, ArrowDownToLine, ArrowUpFromLine, Scale, Search, Filter, Wheat, CakeSlice,
} from "lucide-react";
import type { InventoryMovement } from "@/types/database";

interface MovementWithDetails extends InventoryMovement {
  ingredients?: { name: string; unit: string } | null;
  products?: { name: string; variant: string | null } | null;
}

interface MovementsClientProps {
  initialMovements: MovementWithDetails[];
}

export function MovementsClient({ initialMovements }: MovementsClientProps) {
  const [movements] = React.useState(initialMovements);
  const [search, setSearch] = React.useState("");
  const [itemTypeFilter, setItemTypeFilter] = React.useState<string>("all");
  const [movementTypeFilter, setMovementTypeFilter] = React.useState<string>("all");

  const filtered = movements.filter((m) => {
    const itemName = m.item_type === "raw_material"
      ? m.ingredients?.name || "Bahan Baku"
      : m.products?.name || "Produk Jadi";

    const matchesSearch =
      itemName.toLowerCase().includes(search.toLowerCase()) ||
      (m.notes && m.notes.toLowerCase().includes(search.toLowerCase())) ||
      (m.reference_type && m.reference_type.toLowerCase().includes(search.toLowerCase()));

    const matchesItemType = itemTypeFilter === "all" || m.item_type === itemTypeFilter;
    const matchesMovementType = movementTypeFilter === "all" || m.movement_type === movementTypeFilter;

    return matchesSearch && matchesItemType && matchesMovementType;
  });

  const getMovementBadge = (type: string) => {
    switch (type) {
      case "in":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
            <ArrowDownToLine className="h-3 w-3" /> Masuk (In)
          </span>
        );
      case "out":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800">
            <ArrowUpFromLine className="h-3 w-3" /> Keluar (Out)
          </span>
        );
      case "adjustment":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
            <Scale className="h-3 w-3" /> Penyesuaian (Opname)
          </span>
        );
      default:
        return <Badge className="bg-gray-100 text-gray-800">{humanizeStatus(type)}</Badge>;
    }
  };

  const getReferenceLabel = (ref: string) => {
    switch (ref) {
      case "production":
        return "Konsumsi / Hasil Produksi";
      case "production_reversal":
        return "Pembatalan Produksi";
      case "order":
        return "Penjualan / Pesanan Online";
      case "order_release":
        return "Pembatalan Pesanan";
      case "consignment_deposit":
        return "Titip Kantin FEB";
      case "consignment_return":
        return "Retur dari Kantin FEB";
      case "purchase":
        return "Pembelian Bahan Baku";
      case "opname":
        return "Stock Opname Riil";
      case "manual":
        return "Penyesuaian Manual";
      default:
        return humanizeStatus(ref);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Riwayat Pergerakan Stok"
        description="Audit trail lengkap seluruh mutasi persediaan bahan baku dan produk jadi secara real-time."
      />

      <div className="rounded-2xl border border-caramel/20 bg-white p-5 shadow-xs space-y-4">
        {/* Filters */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-mutedbrown" />
            <Input
              placeholder="Cari item, catatan, atau sumber..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 text-xs"
            />
          </div>

          <Select
            value={itemTypeFilter}
            onChange={(e) => setItemTypeFilter(e.target.value)}
            className="text-xs"
          >
            <option value="all">Semua Jenis Item (Bahan & Produk)</option>
            <option value="raw_material">Bahan Baku Saja</option>
            <option value="finished_goods">Produk Jadi Saja</option>
          </Select>

          <Select
            value={movementTypeFilter}
            onChange={(e) => setMovementTypeFilter(e.target.value)}
            className="text-xs"
          >
            <option value="all">Semua Tipe Pergerakan</option>
            <option value="in">Stok Masuk (In)</option>
            <option value="out">Stok Keluar (Out)</option>
            <option value="adjustment">Penyesuaian / Opname</option>
          </Select>
        </div>

        {/* Table */}
        {filtered.length === 0 ? (
          <EmptyState
            title="Belum ada riwayat pergerakan stok"
            message="Semua transaksi produksi, penjualan, dan penyesuaian stok akan tercatat otomatis di sini."
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Waktu & Tanggal</TH>
                <TH>Item</TH>
                <TH>Kategori Item</TH>
                <TH>Jenis Pergerakan</TH>
                <TH>Jumlah Perubahan</TH>
                <TH>Sumber Transaksi</TH>
                <TH>Catatan</TH>
              </TR>
            </THead>
            <TBody>
              {filtered.map((m) => {
                const isRaw = m.item_type === "raw_material";
                const itemName = isRaw
                  ? m.ingredients?.name || "Bahan Baku"
                  : m.products?.name || "Produk Jadi";
                const itemUnit = isRaw ? m.ingredients?.unit || "unit" : "pcs";

                return (
                  <TR key={m.id}>
                    <TD className="text-xs text-mutedbrown whitespace-nowrap">
                      {formatDateTime(m.created_at)}
                    </TD>
                    <TD>
                      <p className="font-semibold text-chocolate text-xs">{itemName}</p>
                      {!isRaw && m.products?.variant && (
                        <p className="text-[11px] text-mutedbrown">{m.products.variant}</p>
                      )}
                    </TD>
                    <TD>
                      {isRaw ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-caramel">
                          <Wheat className="h-3 w-3" /> Bahan Baku
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-chocolate">
                          <CakeSlice className="h-3 w-3" /> Produk Jadi
                        </span>
                      )}
                    </TD>
                    <TD>{getMovementBadge(m.movement_type)}</TD>
                    <TD>
                      <span
                        className={`font-display text-sm font-bold ${
                          m.movement_type === "in"
                            ? "text-emerald-700"
                            : m.movement_type === "out"
                            ? "text-red-700"
                            : "text-amber-700"
                        }`}
                      >
                        {m.movement_type === "in" ? "+" : m.movement_type === "out" ? "-" : "±"}
                        {formatNumber(m.quantity)}
                      </span>{" "}
                      <span className="text-[11px] text-mutedbrown">{itemUnit}</span>
                    </TD>
                    <TD className="text-xs">
                      <span className="rounded-lg bg-cream/60 px-2 py-1 text-[11px] font-medium text-chocolate">
                        {getReferenceLabel(m.reference_type)}
                      </span>
                    </TD>
                    <TD className="text-xs text-mutedbrown max-w-xs truncate">
                      {m.notes || "-"}
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
      </div>
    </div>
  );
}
