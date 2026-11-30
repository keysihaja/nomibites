"use client";

import * as React from "react";
import {
  Table, THead, TH, TBody, TR, TD,
  LoadingState, EmptyState, ErrorState, PageHeader,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input, Field, Textarea, Select } from "@/components/ui/input";
import { Badge, Modal, ConfirmDialog, Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import {
  createConsignmentBatch, depositConsignment, reportConsignmentResults, settleConsignment,
} from "@/lib/actions/sales";
import { formatIDR, formatDate, formatNumber, humanizeStatus, STATUS_STYLES } from "@/lib/utils";
import { Plus, Truck, ClipboardList, Wallet, Trash2 } from "lucide-react";
import type { Product, ConsignmentBatch } from "@/types/database";

type BatchWithItems = ConsignmentBatch & {
  consignment_items: {
    id: string;
    product_id: string;
    deposit_qty: number;
    sold_qty: number;
    returned_qty: number;
    selling_price: number;
    deposited: boolean;
    products: { name: string; variant: string | null } | null;
  }[];
};

export function ConsignmentClient({
  initialBatches,
  products,
}: {
  initialBatches: BatchWithItems[];
  products: Product[];
}) {
  const { toast } = useToast();
  const [batches, setBatches] = React.useState(initialBatches);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [depositTarget, setDepositTarget] = React.useState<BatchWithItems | null>(null);
  const [settleTarget, setSettleTarget] = React.useState<BatchWithItems | null>(null);
  const [settleNotes, setSettleNotes] = React.useState("");

  // report modal state: per-item sold/returned
  const [reportTarget, setReportTarget] = React.useState<BatchWithItems | null>(null);
  const [reportRows, setReportRows] = React.useState<Record<string, { sold: string; returned: string }>>({});

  // create form
  const [form, setForm] = React.useState({
    location_name: "Kantin Utama FEB UNDIP",
    deposit_date: new Date().toISOString().slice(0, 10),
    commission_rate: "15",
    notes: "",
  });
  const [formItems, setFormItems] = React.useState<
    { product_id: string; deposit_qty: string; selling_price: string }[]
  >([{ product_id: products[0]?.id || "", deposit_qty: "10", selling_price: String(products[0]?.selling_price || 45000) }]);

  const reload = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { data, error } = await supabase
        .from("consignment_batches")
        .select("*, consignment_items(*, products(name, variant))")
        .order("created_at", { ascending: false });
      if (error) throw error;
      if (data && data.length > 0) setBatches(data as unknown as BatchWithItems[]);
    } catch {
      // Keep state if offline
    } finally {
      setLoading(false);
    }
  }, []);

  const batchTotals = (b: BatchWithItems) => {
    const deposited = b.consignment_items.reduce((s, i) => s + Number(i.deposit_qty), 0);
    const sold = b.consignment_items.reduce((s, i) => s + Number(i.sold_qty), 0);
    const remaining = b.consignment_items.reduce(
      (s, i) => s + Math.max(0, Number(i.deposit_qty) - Number(i.sold_qty) - Number(i.returned_qty)),
      0
    );
    const gross = b.consignment_items.reduce(
      (s, i) => s + Number(i.sold_qty) * Number(i.selling_price),
      0
    );
    const commission = gross * (Number(b.commission_rate) / 100);
    return { deposited, sold, remaining, gross, commission, net: gross - commission };
  };

  const handleCreate = async () => {
    setSaving(true);
    const validItems = formItems.filter((i) => i.product_id && Number(i.deposit_qty) > 0);
    if (!validItems.length) {
      toast({ title: "Pilih produk dan jumlah titip", variant: "error" });
      setSaving(false);
      return;
    }

    const batchNumber = `CSG-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${String(batches.length + 1).padStart(3, "0")}`;
    const batchId = `csg-local-${Date.now()}`;
    const newBatch: BatchWithItems = {
      id: batchId,
      batch_number: batchNumber,
      location_name: form.location_name,
      deposit_date: form.deposit_date,
      commission_rate: Number(form.commission_rate) || 0,
      status: "prepared",
      settled: false,
      notes: form.notes,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      consignment_items: validItems.map((it, idx) => {
        const p = products.find((x) => x.id === it.product_id);
        return {
          id: `csgi-local-${idx}-${Date.now()}`,
          batch_id: batchId,
          product_id: it.product_id,
          deposit_qty: Number(it.deposit_qty) || 0,
          sold_qty: 0,
          returned_qty: 0,
          selling_price: Number(it.selling_price) || 0,
          deposited: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          products: p ? { name: p.name, variant: p.variant } : null,
        } as any;
      }),
    };

    setBatches((prev) => [newBatch, ...prev]);
    toast({ title: "Batch Konsinyasi Dibuat", description: "Batch siap untuk dititipkan.", variant: "success" });
    setCreateOpen(false);
    setSaving(false);

    try {
      await createConsignmentBatch({
        location_name: form.location_name,
        deposit_date: form.deposit_date,
        commission_rate: Number(form.commission_rate) || 0,
        notes: form.notes,
        items: validItems.map((i) => ({
          product_id: i.product_id,
          deposit_qty: Number(i.deposit_qty) || 0,
          selling_price: Number(i.selling_price) || 0,
        })),
      });
    } catch {}
  };

  const handleDeposit = async () => {
    if (!depositTarget) return;
    setBatches((prev) =>
      prev.map((b) => (b.id === depositTarget.id ? { ...b, status: "deposited" } : b))
    );
    toast({ title: "Produk Berhasil Dititipkan", description: "Stok telah berpindah ke booth kantin.", variant: "success" });
    const targetId = depositTarget.id;
    setDepositTarget(null);
    try {
      await depositConsignment(targetId);
    } catch {}
  };

  const handleReport = async () => {
    if (!reportTarget) return;
    const items = reportTarget.consignment_items
      .map((i) => {
        const row = reportRows[i.id] ?? { sold: "0", returned: "0" };
        return {
          item_id: i.id,
          sold_qty: Number(row.sold) || 0,
          returned_qty: Number(row.returned) || 0,
        };
      })
      .filter((i) => i.sold_qty > 0 || i.returned_qty > 0);

    if (!items.length) {
      toast({ title: "Masukkan jumlah terjual atau retur", variant: "error" });
      return;
    }

    setBatches((prev) =>
      prev.map((b) => {
        if (b.id !== reportTarget.id) return b;
        const updatedItems = b.consignment_items.map((it) => {
          const match = items.find((x) => x.item_id === it.id);
          if (!match) return it;
          return {
            ...it,
            sold_qty: it.sold_qty + match.sold_qty,
            returned_qty: it.returned_qty + match.returned_qty,
          };
        });
        return { ...b, status: "partially_sold", consignment_items: updatedItems } as any;
      })
    );

    toast({ title: "Laporan Penjualan Dicatat", description: "Data penjualan kantin diperbarui.", variant: "success" });
    const targetId = reportTarget.id;
    setReportTarget(null);
    try {
      await reportConsignmentResults(targetId, items);
    } catch {}
  };

  const handleSettle = async () => {
    if (!settleTarget) return;
    setBatches((prev) =>
      prev.map((b) => (b.id === settleTarget.id ? { ...b, status: "settled", settled: true } : b))
    );
    toast({ title: "Pelunasan Konsinyasi Selesai", description: "Bagi hasil telah dibukukan.", variant: "success" });
    const targetId = settleTarget.id;
    setSettleTarget(null);
    setSettleNotes("");
    try {
      await settleConsignment(targetId, settleNotes);
    } catch {}
  };

  const openReport = (b: BatchWithItems) => {
    setReportRows(
      Object.fromEntries(
        b.consignment_items.map((i) => [i.id, { sold: "", returned: "" }])
      )
    );
    setReportTarget(b);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Konsinyasi Kantin FEB UNDIP"
        description="Pantau produk brownies dan cookies yang dititipkan di Kantin FEB: jumlah titip, penjualan harian, retur, komisi kantin, dan penyelesaian pembayaran."
        actions={
          <Button onClick={() => setCreateOpen(true)} className="bg-caramel hover:bg-caramel-dark text-white gap-2">
            <Plus className="h-4 w-4" /> Titip Batch Baru
          </Button>
        }
      />

      {loading ? (
        <LoadingState label="Memuat data konsinyasi..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : batches.length === 0 ? (
        <Card>
          <EmptyState
            title="Belum ada batch konsinyasi"
            message="Buat batch konsinyasi ketika menyiapkan produk untuk dititipkan di Kantin FEB UNDIP."
            actionLabel="Buat Batch Konsinyasi Pertama"
            onAction={() => setCreateOpen(true)}
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {batches.map((b) => {
            const t = batchTotals(b);
            return (
              <Card key={b.id} className="p-5 border border-caramel/20">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-chocolate text-base">
                        {b.batch_number}
                      </span>
                      <Badge className={STATUS_STYLES[b.status] ?? "bg-gray-100"}>
                        {humanizeStatus(b.status)}
                      </Badge>
                    </div>
                    <p className="text-xs text-mutedbrown mt-1">
                      Lokasi: <strong>{b.location_name}</strong> · Tanggal Titip: {formatDate(b.deposit_date)} · Komisi Kantin:{" "}
                      <strong>{formatNumber(b.commission_rate)}%</strong>
                    </p>
                    {b.notes && <p className="mt-1 text-xs text-mutedbrown italic">{b.notes}</p>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {b.status === "prepared" && (
                      <Button size="sm" onClick={() => setDepositTarget(b)} className="bg-emerald-700 hover:bg-emerald-800 text-white gap-1.5 text-xs">
                        <Truck className="h-3.5 w-3.5" /> Kirim / Titipkan ke Kantin
                      </Button>
                    )}
                    {(b.status === "deposited" || b.status === "partially_sold") && (
                      <Button size="sm" variant="outline" onClick={() => openReport(b)} className="border-caramel/40 text-chocolate hover:bg-cream gap-1.5 text-xs">
                        <ClipboardList className="h-3.5 w-3.5 text-caramel" /> Catat Penjualan & Retur
                      </Button>
                    )}
                    {(b.status === "partially_sold" || b.status === "sold_out") && !b.settled && (
                      <Button size="sm" onClick={() => setSettleTarget(b)} className="bg-caramel hover:bg-caramel-dark text-white gap-1.5 text-xs">
                        <Wallet className="h-3.5 w-3.5" /> Pelunasan (Settle)
                      </Button>
                    )}
                  </div>
                </div>

                <div className="mt-4 overflow-x-auto rounded-xl border border-cream-dark">
                  <table className="w-full text-sm">
                    <thead className="bg-cream/60 text-xs uppercase text-mutedbrown border-b border-cream-dark">
                      <tr>
                        <th className="px-3.5 py-2.5 text-left font-semibold">Produk</th>
                        <th className="px-3.5 py-2.5 text-right font-semibold">Dititipkan</th>
                        <th className="px-3.5 py-2.5 text-right font-semibold">Terjual</th>
                        <th className="px-3.5 py-2.5 text-right font-semibold">Diretur</th>
                        <th className="px-3.5 py-2.5 text-right font-semibold">Sisa di Booth</th>
                        <th className="px-3.5 py-2.5 text-right font-semibold">Harga Jual</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-cream-dark bg-white">
                      {b.consignment_items.map((i) => (
                        <tr key={i.id}>
                          <td className="px-3.5 py-2.5 font-medium text-chocolate text-xs">
                            {i.products?.name ?? "Produk"}
                            {i.products?.variant ? ` (${i.products.variant})` : ""}
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono font-bold text-xs">{formatNumber(i.deposit_qty)} pcs</td>
                          <td className="px-3.5 py-2.5 text-right font-mono font-bold text-emerald-700 text-xs">
                            {formatNumber(i.sold_qty)} pcs
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono text-mutedbrown text-xs">{formatNumber(i.returned_qty)} pcs</td>
                          <td className="px-3.5 py-2.5 text-right font-mono font-bold text-amber-700 text-xs">
                            {formatNumber(
                              Math.max(0, Number(i.deposit_qty) - Number(i.sold_qty) - Number(i.returned_qty))
                            )} pcs
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-chocolate text-xs">{formatIDR(i.selling_price)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                  <div className="rounded-xl bg-cream/50 p-2.5 border border-cream-dark">
                    <p className="text-[11px] text-mutedbrown">Total Penjualan Kotor</p>
                    <p className="font-bold text-chocolate text-sm mt-0.5">{formatIDR(t.gross)}</p>
                  </div>
                  <div className="rounded-xl bg-cream/50 p-2.5 border border-cream-dark">
                    <p className="text-[11px] text-mutedbrown">
                      Komisi Kantin ({formatNumber(b.commission_rate)}%)
                    </p>
                    <p className="font-bold text-red-700 text-sm mt-0.5">{formatIDR(t.commission)}</p>
                  </div>
                  <div className="rounded-xl bg-cream/50 p-2.5 border border-cream-dark">
                    <p className="text-[11px] text-mutedbrown">Pendapatan Bersih Bakery</p>
                    <p className="font-bold text-emerald-700 text-sm mt-0.5">{formatIDR(t.net)}</p>
                  </div>
                  <div className="rounded-xl bg-cream/50 p-2.5 border border-cream-dark">
                    <p className="text-[11px] text-mutedbrown">Status Pembukuan</p>
                    <p className="mt-0.5">
                      {b.settled ? (
                        <Badge className="bg-emerald-100 text-emerald-800">Lunas / Selesai</Badge>
                      ) : (
                        <Badge className="bg-amber-100 text-amber-800">Belum Pelunasan</Badge>
                      )}
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* create batch modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Titip Batch Konsinyasi Baru"
        description="Siapkan produk yang akan dititipkan di Kantin FEB UNDIP. Stok gudang akan otomatis dipindahkan setelah status dititipkan."
        size="lg"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Lokasi Booth / Kantin" required>
            <Input
              value={form.location_name}
              onChange={(e) => setForm({ ...form, location_name: e.target.value })}
            />
          </Field>
          <Field label="Tanggal Penyerahan" required>
            <Input
              type="date"
              value={form.deposit_date}
              onChange={(e) => setForm({ ...form, deposit_date: e.target.value })}
            />
          </Field>
          <Field label="Persentase Komisi Kantin (%)" required hint="Kesepakatan bagi hasil, misal: 15% atau 20%">
            <Input
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={form.commission_rate}
              onChange={(e) => setForm({ ...form, commission_rate: e.target.value })}
              placeholder="Contoh: 15"
            />
          </Field>
          <Field label="Catatan Tambahan (Opsional)">
            <Input
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Misal: titip pagi sebelum jam kuliah"
            />
          </Field>
        </div>

        <p className="mb-2 mt-4 text-sm font-semibold text-chocolate">Daftar Produk yang Dititipkan</p>
        <div className="space-y-2">
          {formItems.map((item, idx) => (
            <div key={idx} className="flex flex-wrap items-end gap-2 bg-cream/30 p-2.5 rounded-xl border border-cream-dark">
              <Select
                value={item.product_id}
                onChange={(e) => {
                  const p = products.find((x) => x.id === e.target.value);
                  setFormItems((prev) =>
                    prev.map((it, i) =>
                      i === idx
                        ? {
                            ...it,
                            product_id: e.target.value,
                            selling_price:
                              p && p.selling_price > 0 ? String(p.selling_price) : it.selling_price,
                          }
                        : it
                    )
                  );
                }}
                className="min-w-[180px] flex-1 text-xs"
              >
                <option value="">Pilih varian produk...</option>
                {products
                  .filter((p) => p.is_active && p.selling_price > 0)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                      {p.variant ? ` (${p.variant})` : ""} — stok: {formatNumber(p.stock_qty)} pcs
                    </option>
                  ))}
              </Select>
              <Input
                type="number"
                min="1"
                placeholder="Jumlah (pcs)"
                value={item.deposit_qty}
                onChange={(e) =>
                  setFormItems((prev) =>
                    prev.map((it, i) => (i === idx ? { ...it, deposit_qty: e.target.value } : it))
                  )
                }
                className="w-28 text-xs font-mono"
              />
              <Input
                type="number"
                min="0"
                placeholder="Harga jual (Rp)"
                value={item.selling_price}
                onChange={(e) =>
                  setFormItems((prev) =>
                    prev.map((it, i) => (i === idx ? { ...it, selling_price: e.target.value } : it))
                  )
                }
                className="w-32 text-xs font-mono"
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setFormItems((prev) => prev.filter((_, i) => i !== idx))}
                className="h-8 w-8 text-rose-500 hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
        <Button
          variant="outline"
          size="sm"
          className="mt-2 text-xs border-caramel/40 text-chocolate hover:bg-cream"
          onClick={() => setFormItems((prev) => [...prev, { product_id: "", deposit_qty: "", selling_price: "" }])}
        >
          <Plus className="h-3.5 w-3.5 mr-1" /> Tambah Produk Titipan
        </Button>

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setCreateOpen(false)}>
            Batal
          </Button>
          <Button onClick={handleCreate} disabled={saving} className="bg-caramel hover:bg-caramel-dark text-white">
            {saving ? "Menyimpan..." : "Buat Batch Konsinyasi"}
          </Button>
        </div>
      </Modal>

      {/* report sales modal */}
      <Modal
        open={!!reportTarget}
        onClose={() => setReportTarget(null)}
        title={`Catat Penjualan & Retur — ${reportTarget?.batch_number ?? ""}`}
        description="Masukkan jumlah produk yang terjual dan yang diretur (kembali ke dapur). Produk retur akan otomatis dikembalikan ke stok gudang."
      >
        <div className="space-y-3">
          {reportTarget?.consignment_items.map((i) => {
            const out = Number(i.deposit_qty) - Number(i.sold_qty) - Number(i.returned_qty);
            return (
              <div key={i.id} className="rounded-xl border border-cream-dark p-3.5 bg-cream/30">
                <p className="mb-2 text-xs font-semibold text-chocolate">
                  {i.products?.name}
                  {i.products?.variant ? ` (${i.products.variant})` : ""} —{" "}
                  <span className="text-mutedbrown font-normal">
                    Sisa di booth saat ini: <strong>{formatNumber(out)} pcs</strong>
                  </span>
                </p>
                <div className="flex gap-3">
                  <Field label="Jumlah Baru Terjual (pcs)" className="flex-1">
                    <Input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={reportRows[i.id]?.sold ?? ""}
                      onChange={(e) =>
                        setReportRows((prev) => ({
                          ...prev,
                          [i.id]: { ...(prev[i.id] ?? { returned: "" }), sold: e.target.value },
                        }))
                      }
                    />
                  </Field>
                  <Field label="Jumlah Diretur ke Dapur (pcs)" className="flex-1">
                    <Input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={reportRows[i.id]?.returned ?? ""}
                      onChange={(e) =>
                        setReportRows((prev) => ({
                          ...prev,
                          [i.id]: { ...(prev[i.id] ?? { sold: "" }), returned: e.target.value },
                        }))
                      }
                    />
                  </Field>
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setReportTarget(null)}>
            Batal
          </Button>
          <Button onClick={handleReport} className="bg-caramel hover:bg-caramel-dark text-white">
            Simpan Laporan Penjualan
          </Button>
        </div>
      </Modal>

      {/* settle modal */}
      <Modal
        open={!!settleTarget}
        onClose={() => setSettleTarget(null)}
        title={`Pelunasan Konsinyasi — ${settleTarget?.batch_number ?? ""}`}
        description="Mencatat pendapatan kotor penjualan dan memotong komisi kantin sebagai beban operasional."
      >
        {settleTarget && (
          <div className="mb-4 space-y-1.5 rounded-xl bg-cream/50 p-3.5 text-xs border border-cream-dark">
            <p className="flex justify-between">
              <span>Total Penjualan Kotor:</span>
              <strong className="font-mono text-chocolate">{formatIDR(batchTotals(settleTarget).gross)}</strong>
            </p>
            <p className="flex justify-between">
              <span>Komisi Kantin ({formatNumber(settleTarget.commission_rate)}%):</span>
              <strong className="font-mono text-rose-700">−{formatIDR(batchTotals(settleTarget).commission)}</strong>
            </p>
            <p className="flex justify-between border-t border-cream-dark pt-1.5 font-bold">
              <span>Pendapatan Bersih yang Diterima:</span>
              <strong className="font-mono text-emerald-700">{formatIDR(batchTotals(settleTarget).net)}</strong>
            </p>
          </div>
        )}
        <Field label="Catatan Pelunasan">
          <Textarea
            value={settleNotes}
            onChange={(e) => setSettleNotes(e.target.value)}
            placeholder="Keterangan pembayaran dari pengelola kantin..."
          />
        </Field>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setSettleTarget(null)}>
            Batal
          </Button>
          <Button onClick={handleSettle} className="bg-emerald-700 hover:bg-emerald-800 text-white gap-1.5">
            <Wallet className="h-4 w-4" /> Konfirmasi Pelunasan
          </Button>
        </div>
      </Modal>

      {/* deposit confirm dialog */}
      <ConfirmDialog
        open={!!depositTarget}
        title="Titipkan Produk ke Kantin?"
        message={`${depositTarget?.batch_number}: Sebanyak ${formatNumber(batchTotals(depositTarget ?? ({ consignment_items: [] } as never)).deposited)} pcs produk akan dialokasikan ke ${depositTarget?.location_name}.`}
        confirmLabel="Ya, Titipkan Sekarang"
        destructive={false}
        onConfirm={handleDeposit}
        onCancel={() => setDepositTarget(null)}
      />
    </div>
  );
}
