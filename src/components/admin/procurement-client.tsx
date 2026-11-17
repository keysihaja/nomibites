"use client";

import * as React from "react";
import {
  Table, THead, TH, TBody, TR, TD,
  LoadingState, EmptyState, PageHeader,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input, Field, Textarea, Select } from "@/components/ui/input";
import { Badge, Modal, ConfirmDialog, Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import {
  savePurchaseOrder,
  markPoOrdered,
  cancelPurchaseOrder,
  receiveGoods,
  cancelPurchaseRequest,
  type POInput,
} from "@/lib/actions/procurement";
import { formatIDR, formatDate, formatNumber, humanizeStatus, STATUS_STYLES } from "@/lib/utils";
import {
  Plus,
  Truck,
  PackageCheck,
  CheckCircle2,
  XCircle,
  FileText,
  AlertTriangle,
  ArrowRight,
  Eye,
} from "lucide-react";
import type { Supplier, Ingredient, PurchaseOrder, PurchaseOrderItem, PurchaseRequest, PurchaseRequestItem } from "@/types/database";

type POWithDetails = PurchaseOrder & {
  suppliers: { name: string; contact_person: string | null; phone: string | null } | null;
  purchase_order_items: (PurchaseOrderItem & {
    ingredients: { name: string; unit: string } | null;
  })[];
};

type PRWithDetails = PurchaseRequest & {
  purchase_request_items: (PurchaseRequestItem & {
    ingredients: { name: string; unit: string } | null;
  })[];
};

interface ProcurementProps {
  initialPOs: POWithDetails[];
  initialPRs: PRWithDetails[];
  suppliers: Supplier[];
  ingredients: Ingredient[];
}

export function ProcurementClient({
  initialPOs,
  initialPRs,
  suppliers,
  ingredients,
}: ProcurementProps) {
  const { toast } = useToast();
  const [tab, setTab] = React.useState<"po" | "pr">("po");
  const [pos, setPOs] = React.useState(initialPOs);
  const [prs, setPRs] = React.useState(initialPRs);

  // PO Form Modal
  const [poModalOpen, setPoModalOpen] = React.useState(false);
  const [savingPo, setSavingPo] = React.useState(false);
  const [poForm, setPoForm] = React.useState<{
    id?: string;
    supplier_id: string;
    expected_delivery_date: string;
    notes: string;
    status: "draft" | "requested" | "ordered";
    purchase_request_id?: string | null;
  }>({
    supplier_id: suppliers[0]?.id || "",
    expected_delivery_date: "",
    notes: "",
    status: "draft",
  });
  const [poItems, setPoItems] = React.useState<
    { ingredient_id: string; quantity: number; unit_price: number }[]
  >([{ ingredient_id: ingredients[0]?.id || "", quantity: 1, unit_price: 0 }]);

  // Detail Modal
  const [detailPO, setDetailPO] = React.useState<POWithDetails | null>(null);

  // Receive Goods Modal
  const [receiveModalOpen, setReceiveModalOpen] = React.useState(false);
  const [receivingPo, setReceivingPo] = React.useState<POWithDetails | null>(null);
  const [receiveInputs, setReceiveInputs] = React.useState<{ po_item_id: string; quantity: number }[]>([]);
  const [receiveNotes, setReceiveNotes] = React.useState("");
  const [submittingReceive, setSubmittingReceive] = React.useState(false);

  // Cancel Confirmation
  const [cancelTargetId, setCancelTargetId] = React.useState<string | null>(null);
  const [cancelling, setCancelling] = React.useState(false);

  // Calculate PO Total
  const poTotal = poItems.reduce((acc, it) => acc + (it.quantity * it.unit_price || 0), 0);

  const openNewPO = (fromPr?: PRWithDetails) => {
    if (fromPr) {
      setPoForm({
        supplier_id: suppliers[0]?.id || "",
        expected_delivery_date: "",
        notes: `Converted from PR #${fromPr.request_number}`,
        status: "ordered",
        purchase_request_id: fromPr.id,
      });
      setPoItems(
        fromPr.purchase_request_items.map((it) => {
          const ing = ingredients.find((i) => i.id === it.ingredient_id);
          return {
            ingredient_id: it.ingredient_id,
            quantity: Number(it.qty_to_purchase),
            unit_price: Number(ing?.purchase_price || 0),
          };
        })
      );
    } else {
      setPoForm({
        supplier_id: suppliers[0]?.id || "",
        expected_delivery_date: "",
        notes: "",
        status: "draft",
      });
      setPoItems([{ ingredient_id: ingredients[0]?.id || "", quantity: 1, unit_price: 0 }]);
    }
    setPoModalOpen(true);
  };

  const handleSavePO = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!poForm.supplier_id) {
      toast({ title: "Validation error", description: "Pilih supplier.", variant: "error" });
      return;
    }
    setSavingPo(true);
    const res = await savePurchaseOrder({
      ...poForm,
      expected_delivery_date: poForm.expected_delivery_date || null,
      items: poItems,
    });
    setSavingPo(false);

    if (res.error) {
      toast({ title: "Gagal menyimpan PO", description: res.error, variant: "error" });
    } else {
      toast({ title: "Berhasil", description: res.success || "Purchase order disimpan.", variant: "success" });
      setPoModalOpen(false);
      window.location.reload();
    }
  };

  const openReceiveModal = (po: POWithDetails) => {
    setReceivingPo(po);
    setReceiveInputs(
      po.purchase_order_items.map((it) => ({
        po_item_id: it.id,
        quantity: Math.max(0, it.quantity - it.received_qty),
      }))
    );
    setReceiveNotes("");
    setReceiveModalOpen(true);
  };

  const handleReceiveGoods = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receivingPo) return;
    setSubmittingReceive(true);
    const res = await receiveGoods(receivingPo.id, receiveInputs, receiveNotes);
    setSubmittingReceive(false);

    if (res.error) {
      toast({ title: "Gagal penerimaan barang", description: res.error, variant: "error" });
    } else {
      toast({ title: "Barang Diterima!", description: "Stok bahan dan transaksi keuangan telah diperbarui otomatis.", variant: "success" });
      setReceiveModalOpen(false);
      window.location.reload();
    }
  };

  const handleMarkOrdered = async (poId: string) => {
    const res = await markPoOrdered(poId);
    if (res.error) {
      toast({ title: "Gagal", description: res.error, variant: "error" });
    } else {
      toast({ title: "Sukses", description: "Status diubah menjadi Ordered.", variant: "success" });
      window.location.reload();
    }
  };

  const handleCancelPO = async () => {
    if (!cancelTargetId) return;
    setCancelling(true);
    const res = await cancelPurchaseOrder(cancelTargetId);
    setCancelling(false);
    setCancelTargetId(null);

    if (res.error) {
      toast({ title: "Gagal membatalkan", description: res.error, variant: "error" });
    } else {
      toast({ title: "Dibatalkan", description: "Purchase Order telah dibatalkan.", variant: "success" });
      window.location.reload();
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Procurement & Pengadaan Bahan"
        description="Kelola rekomendasi pengadaan, pesanan pembelian (PO), dan penerimaan bahan baku."
        action={
          <Button onClick={() => openNewPO()}>
            <Plus className="h-4 w-4" /> Buat Purchase Order
          </Button>
        }
      />

      {/* Tabs */}
      <div className="flex border-b border-caramel/20">
        <button
          onClick={() => setTab("po")}
          className={`flex items-center gap-2 border-b-2 px-6 py-3 text-sm font-semibold transition-colors ${
            tab === "po"
              ? "border-caramel text-chocolate"
              : "border-transparent text-mutedbrown hover:text-chocolate"
          }`}
        >
          <Truck className="h-4 w-4" />
          Purchase Orders ({pos.length})
        </button>
        <button
          onClick={() => setTab("pr")}
          className={`flex items-center gap-2 border-b-2 px-6 py-3 text-sm font-semibold transition-colors ${
            tab === "pr"
              ? "border-caramel text-chocolate"
              : "border-transparent text-mutedbrown hover:text-chocolate"
          }`}
        >
          <FileText className="h-4 w-4" />
          Rekomendasi Pembelian / PR ({prs.length})
        </button>
      </div>

      {tab === "po" ? (
        /* PO List */
        pos.length === 0 ? (
          <EmptyState
            title="Belum ada Purchase Order"
            message="Buat purchase order untuk memesan bahan baku ke toko supplier seperti Toko Sri Rejeki Banyumanik."
            actionLabel="Buat PO Baru"
            onAction={() => openNewPO()}
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>No. PO</TH>
                <TH>Supplier</TH>
                <TH>Tgl Order</TH>
                <TH>Estimasi Tiba</TH>
                <TH>Total Biaya</TH>
                <TH>Status</TH>
                <TH className="text-right">Aksi</TH>
              </TR>
            </THead>
            <TBody>
              {pos.map((po) => (
                <TR key={po.id}>
                  <TD className="font-semibold text-chocolate">{po.po_number}</TD>
                  <TD>
                    <p className="font-medium text-charcoal">{po.suppliers?.name || "Supplier"}</p>
                    {po.suppliers?.phone && (
                      <p className="text-xs text-mutedbrown">{po.suppliers.phone}</p>
                    )}
                  </TD>
                  <TD className="text-mutedbrown">{formatDate(po.order_date)}</TD>
                  <TD className="text-mutedbrown">
                    {po.expected_delivery_date ? formatDate(po.expected_delivery_date) : "-"}
                  </TD>
                  <TD className="font-bold text-chocolate">{formatIDR(po.total_cost)}</TD>
                  <TD>
                    <Badge className={STATUS_STYLES[po.status] || "bg-gray-100 text-gray-800"}>
                      {humanizeStatus(po.status)}
                    </Badge>
                  </TD>
                  <TD className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDetailPO(po)}
                        title="Lihat Detail Item"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      {po.status === "draft" && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleMarkOrdered(po.id)}
                        >
                          Kirim PO
                        </Button>
                      )}
                      {(po.status === "ordered" || po.status === "partially_received") && (
                        <Button
                          variant="accent"
                          size="sm"
                          onClick={() => openReceiveModal(po)}
                        >
                          <PackageCheck className="h-4 w-4" /> Terima Barang
                        </Button>
                      )}
                      {["draft", "requested", "ordered"].includes(po.status) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => setCancelTargetId(po.id)}
                        >
                          <XCircle className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )
      ) : (
        /* PR List (Recommendations) */
        prs.length === 0 ? (
          <EmptyState
            title="Tidak ada rekomendasi pembelian saat ini"
            message="Kalkulator Bahan Otomatis di halaman Production Planning akan menghasilkan rekomendasi saat stok bahan tidak mencukupi target batch."
          />
        ) : (
          <div className="space-y-4">
            {prs.map((pr) => (
              <Card key={pr.id} className="p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg font-bold text-chocolate">
                        {pr.request_number}
                      </h3>
                      <Badge className={STATUS_STYLES[pr.status] || "bg-gray-100 text-gray-800"}>
                        {humanizeStatus(pr.status)}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-mutedbrown">
                      Dibuat pada {formatDate(pr.created_at)} • Catatan: {pr.notes || "Otomatis dari Calculator"}
                    </p>
                  </div>
                  {pr.status === "requested" && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          const res = await cancelPurchaseRequest(pr.id);
                          if (res.success) window.location.reload();
                        }}
                      >
                        Abaikan
                      </Button>
                      <Button size="sm" onClick={() => openNewPO(pr)}>
                        Konversi ke PO <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>

                {/* Items in PR */}
                <div className="mt-4 rounded-lg border border-cream-dark bg-cream/40 p-3">
                  <p className="mb-2 text-xs font-semibold uppercase text-mutedbrown">
                    Kekurangan Bahan Baku Yang Diperlukan:
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                    {pr.purchase_request_items.map((it) => (
                      <div
                        key={it.id}
                        className="rounded-md border border-caramel/20 bg-white p-2 text-sm"
                      >
                        <p className="font-semibold text-chocolate">
                          {it.ingredients?.name || "Bahan"}
                        </p>
                        <div className="mt-1 flex justify-between text-xs text-mutedbrown">
                          <span>Kebutuhan: {it.required_qty} {it.unit}</span>
                          <span>Stok: {it.available_stock} {it.unit}</span>
                        </div>
                        <p className="mt-1 font-bold text-amber-700">
                          Harus Dibeli: +{it.qty_to_purchase} {it.unit}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )
      )}

      {/* PO Create / Edit Modal */}
      <Modal
        open={poModalOpen}
        onClose={() => setPoModalOpen(false)}
        title="Buat Purchase Order (PO)"
        description="Pesan bahan baku ke supplier. Biaya akan otomatis tercatat ke keuangan saat barang diterima."
      >
        <form onSubmit={handleSavePO} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Pilih Supplier" required>
              <Select
                value={poForm.supplier_id}
                onChange={(e) => setPoForm({ ...poForm, supplier_id: e.target.value })}
                required
              >
                <option value="">-- Pilih Toko / Supplier --</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.category ? `(${s.category})` : ""}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Status Awal">
              <Select
                value={poForm.status}
                onChange={(e) =>
                  setPoForm({
                    ...poForm,
                    status: e.target.value as "draft" | "requested" | "ordered",
                  })
                }
              >
                <option value="draft">Draft (Rencana)</option>
                <option value="ordered">Langsung Dipesan (Ordered)</option>
              </Select>
            </Field>

            <Field label="Estimasi Tanggal Pengiriman / Tiba">
              <Input
                type="date"
                value={poForm.expected_delivery_date}
                onChange={(e) =>
                  setPoForm({ ...poForm, expected_delivery_date: e.target.value })
                }
              />
            </Field>

            <Field label="Catatan Pemesanan">
              <Input
                placeholder="cth: Ambil langsung di toko Banyumanik"
                value={poForm.notes}
                onChange={(e) => setPoForm({ ...poForm, notes: e.target.value })}
              />
            </Field>
          </div>

          <div className="mt-4 border-t border-cream-dark pt-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-chocolate">Daftar Bahan Yang Dipesan</p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setPoItems([
                    ...poItems,
                    { ingredient_id: ingredients[0]?.id || "", quantity: 1, unit_price: 0 },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" /> Tambah Baris
              </Button>
            </div>

            <div className="mt-3 space-y-2">
              {poItems.map((item, idx) => {
                const ing = ingredients.find((i) => i.id === item.ingredient_id);
                return (
                  <div key={idx} className="flex flex-wrap items-end gap-2 rounded-lg bg-cream/30 p-2">
                    <div className="min-w-[150px] flex-1">
                      <label className="text-xs text-mutedbrown">Bahan Baku</label>
                      <Select
                        value={item.ingredient_id}
                        onChange={(e) => {
                          const selected = ingredients.find((i) => i.id === e.target.value);
                          setPoItems(
                            poItems.map((it, i) =>
                              i === idx
                                ? {
                                    ...it,
                                    ingredient_id: e.target.value,
                                    unit_price: selected?.purchase_price || it.unit_price,
                                  }
                                : it
                            )
                          );
                        }}
                      >
                        {ingredients.map((ing) => (
                          <option key={ing.id} value={ing.id}>
                            {ing.name} ({ing.unit})
                          </option>
                        ))}
                      </Select>
                    </div>

                    <div className="w-28">
                      <label className="text-xs text-mutedbrown">Jumlah ({ing?.unit || "unit"})</label>
                      <Input
                        type="number"
                        min="0.1"
                        step="any"
                        value={item.quantity}
                        onChange={(e) =>
                          setPoItems(
                            poItems.map((it, i) =>
                              i === idx ? { ...it, quantity: Number(e.target.value) } : it
                            )
                          )
                        }
                      />
                    </div>

                    <div className="w-36">
                      <label className="text-xs text-mutedbrown">Harga Satuan (Rp)</label>
                      <Input
                        type="number"
                        min="0"
                        value={item.unit_price}
                        onChange={(e) =>
                          setPoItems(
                            poItems.map((it, i) =>
                              i === idx ? { ...it, unit_price: Number(e.target.value) } : it
                            )
                          )
                        }
                      />
                    </div>

                    <div className="w-32 py-2 text-right">
                      <p className="text-xs text-mutedbrown">Subtotal</p>
                      <p className="font-semibold text-chocolate">
                        {formatIDR(item.quantity * item.unit_price)}
                      </p>
                    </div>

                    {poItems.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-red-500"
                        onClick={() => setPoItems(poItems.filter((_, i) => i !== idx))}
                      >
                        Hapus
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-between rounded-lg bg-softbeige p-3">
              <span className="font-semibold text-chocolate">Total Estimasi Biaya PO:</span>
              <span className="font-display text-xl font-bold text-chocolate">
                {formatIDR(poTotal)}
              </span>
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setPoModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={savingPo}>
              {savingPo ? "Menyimpan..." : "Simpan Purchase Order"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* PO Detail Modal */}
      {detailPO && (
        <Modal
          open={!!detailPO}
          onClose={() => setDetailPO(null)}
          title={`Detail ${detailPO.po_number}`}
          description={`Pemesanan ke ${detailPO.suppliers?.name || "Supplier"}`}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <p className="text-xs text-mutedbrown">Tanggal Order</p>
                <p className="font-medium text-chocolate">{formatDate(detailPO.order_date)}</p>
              </div>
              <div>
                <p className="text-xs text-mutedbrown">Status</p>
                <Badge className={STATUS_STYLES[detailPO.status]}>
                  {humanizeStatus(detailPO.status)}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-mutedbrown">Catatan</p>
                <p className="text-charcoal">{detailPO.notes || "-"}</p>
              </div>
              <div>
                <p className="text-xs text-mutedbrown">Total Biaya</p>
                <p className="font-bold text-chocolate">{formatIDR(detailPO.total_cost)}</p>
              </div>
            </div>

            <p className="font-semibold text-chocolate">Barang Dipesan:</p>
            <div className="divide-y divide-cream-dark rounded-lg border border-caramel/20 bg-cream/20">
              {detailPO.purchase_order_items.map((item) => (
                <div key={item.id} className="flex justify-between p-3 text-sm">
                  <div>
                    <p className="font-medium text-chocolate">
                      {item.ingredients?.name || "Bahan"}
                    </p>
                    <p className="text-xs text-mutedbrown">
                      {item.quantity} {item.ingredients?.unit || "unit"} @ {formatIDR(item.unit_price)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-chocolate">{formatIDR(item.line_total)}</p>
                    <p className="text-xs text-emerald-700">
                      Diterima: {item.received_qty} {item.ingredients?.unit || "unit"}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <Button onClick={() => setDetailPO(null)}>Tutup</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Receive Goods Modal */}
      {receivingPo && (
        <Modal
          open={receiveModalOpen}
          onClose={() => setReceiveModalOpen(false)}
          title={`Penerimaan Barang (${receivingPo.po_number})`}
          description="Masukkan jumlah fisik aktual bahan baku yang diterima. Sistem akan otomatis menambah stok dan mencatat pengeluaran keuangan."
        >
          <form onSubmit={handleReceiveGoods} className="space-y-4">
            <div className="space-y-3">
              {receivingPo.purchase_order_items.map((item, idx) => {
                const currentInput = receiveInputs.find((i) => i.po_item_id === item.id)?.quantity || 0;
                const remaining = Math.max(0, item.quantity - item.received_qty);

                return (
                  <div key={item.id} className="rounded-lg border border-caramel/20 bg-white p-3">
                    <div className="flex justify-between text-sm">
                      <span className="font-bold text-chocolate">{item.ingredients?.name}</span>
                      <span className="text-xs text-mutedbrown">
                        Total Pesan: {item.quantity} | Sudah Terima: {item.received_qty}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center gap-3">
                      <div className="flex-1">
                        <label className="text-xs text-mutedbrown">
                          Kuantitas Datang Saat Ini ({item.ingredients?.unit}):
                        </label>
                        <Input
                          type="number"
                          min="0"
                          max={remaining}
                          step="any"
                          value={currentInput}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setReceiveInputs(
                              receiveInputs.map((i) =>
                                i.po_item_id === item.id ? { ...i, quantity: val } : i
                              )
                            );
                          }}
                        />
                      </div>
                      <div className="pt-4 text-xs text-mutedbrown">
                        Sisa belum tiba: {Math.max(0, remaining - currentInput)} {item.ingredients?.unit}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <Field label="Catatan Penerimaan">
              <Textarea
                placeholder="cth: Barang diterima utuh oleh pemilik, kondisi baik."
                value={receiveNotes}
                onChange={(e) => setReceiveNotes(e.target.value)}
              />
            </Field>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setReceiveModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" variant="accent" disabled={submittingReceive}>
                {submittingReceive ? "Memproses..." : "Konfirmasi Terima Barang"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Cancel PO Dialog */}
      <ConfirmDialog
        open={!!cancelTargetId}
        onClose={() => setCancelTargetId(null)}
        onConfirm={handleCancelPO}
        title="Batalkan Purchase Order?"
        description="PO ini akan dibatalkan. Tindakan ini tidak dapat diurungkan."
        confirmLabel="Ya, Batalkan"
        variant="destructive"
        loading={cancelling}
      />
    </div>
  );
}
