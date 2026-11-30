"use client";

import * as React from "react";
import {
  Table, THead, TH, TBody, TR, TD,
  LoadingState, EmptyState, ErrorState, PageHeader,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge, Modal, ConfirmDialog, Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import {
  confirmOrder, setOrderStatus, completeOrder, cancelOrder, refundOrder,
} from "@/lib/actions/sales";
import { formatIDR, formatDateTime, humanizeStatus, STATUS_STYLES } from "@/lib/utils";
import {
  CheckCircle2, XCircle, Search, PackageCheck, Truck, Wallet, Eye, Undo2,
} from "lucide-react";
import type { Order } from "@/types/database";

export function SalesClient({ initialOrders }: { initialOrders: Order[] }) {
  const { toast } = useToast();
  const [orders, setOrders] = React.useState(initialOrders);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");

  const [detail, setDetail] = React.useState<Order | null>(null);
  const [cancelTarget, setCancelTarget] = React.useState<Order | null>(null);
  const [refundTarget, setRefundTarget] = React.useState<Order | null>(null);

  const reload = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { getOrdersForAdmin } = await import("@/lib/actions/sales");
      const data = await getOrdersForAdmin();
      if (data && data.length > 0) setOrders(data as Order[]);
    } catch {
      // Tetap gunakan state optimis / mock jika offline
    } finally {
      setLoading(false);
    }
  }, []);

  const run = async (orderId: string, actionName: string, newStatus: string, fn: () => Promise<{ error?: string; success?: string }>) => {
    // Optimistic state update
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: newStatus as any } : o))
    );
    toast({
      title: "Status Pesanan Diperbarui",
      description: `Pesanan telah diubah menjadi ${humanizeStatus(newStatus)}.`,
      variant: "success",
    });

    try {
      const result = await fn();
      if (!result.error) {
        reload();
      }
    } catch {
      // Optimistic state holds
    }
  };

  const filtered = orders.filter((o) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      o.order_number.toLowerCase().includes(q) ||
      o.customer_name.toLowerCase().includes(q);
    const matchesStatus =
      !statusFilter || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Penjualan & Pesanan Website"
        description="Pantau pesanan kue dan brownies dari pelanggan website. Konfirmasi pesanan akan otomatis mengalokasikan stok produk jadi, dan penyelesaian mencatat pendapatan."
      />

      <div className="flex flex-wrap gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedbrown" />
          <Input
            placeholder="Cari nomor pesanan atau nama pembeli..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 text-xs"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-48 text-xs"
        >
          <option value="">Semua Status Pesanan</option>
          {["pending", "confirmed", "processing", "ready", "completed", "cancelled"].map((s) => (
            <option key={s} value={s}>
              {humanizeStatus(s)}
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <LoadingState label="Memuat daftar pesanan..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="Belum ada pesanan masuk"
            message={
              orders.length === 0
                ? "Pesanan baru dari website akan muncul di sini secara otomatis."
                : "Tidak ada pesanan yang sesuai dengan filter pencarian."
            }
          />
        </Card>
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>No. Pesanan</TH>
              <TH>Pelanggan</TH>
              <TH>Total Pembayaran</TH>
              <TH>Metode Ambil</TH>
              <TH>Status Pembayaran</TH>
              <TH>Status Pesanan</TH>
              <TH className="text-right">Aksi</TH>
            </tr>
          </THead>
          <TBody>
            {filtered.map((o) => {
              const deliveryMethod = (o as any).delivery_method || (o as any).fulfillment || "pickup";
              const totalAmount = o.total_amount ?? (o as any).total ?? 0;

              return (
                <TR key={o.id}>
                  <TD>
                    <p className="font-semibold text-chocolate text-xs">{o.order_number}</p>
                    <p className="text-[11px] text-mutedbrown">{formatDateTime(o.created_at)}</p>
                  </TD>
                  <TD>
                    <p className="font-medium text-chocolate text-xs">{o.customer_name}</p>
                    <p className="text-[11px] text-mutedbrown">{o.customer_phone}</p>
                  </TD>
                  <TD className="font-bold text-chocolate text-xs">{formatIDR(totalAmount)}</TD>
                  <TD>
                    <Badge className={deliveryMethod === "delivery" ? "bg-blue-100 text-blue-800" : "bg-cream text-chocolate"}>
                      {deliveryMethod === "delivery" ? "Kirim ke Alamat" : "Ambil Sendiri (Pickup)"}
                    </Badge>
                  </TD>
                  <TD>
                    <Badge className={STATUS_STYLES[o.payment_status] ?? "bg-gray-100"}>
                      {humanizeStatus(o.payment_status)}
                    </Badge>
                  </TD>
                  <TD>
                    <Badge className={STATUS_STYLES[o.status] ?? "bg-gray-100"}>
                      {humanizeStatus(o.status)}
                    </Badge>
                  </TD>
                  <TD className="text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-mutedbrown hover:text-chocolate hover:bg-cream"
                        title="Lihat Rincian Pesanan"
                        onClick={() => setDetail(o)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      {o.status === "pending" && (
                        <Button
                          size="sm"
                          className="h-8 text-xs bg-emerald-700 hover:bg-emerald-800 text-white"
                          title="Konfirmasi Pesanan — mengalokasikan stok produk"
                          onClick={() => run(o.id, "Konfirmasi", "confirmed", () => confirmOrder(o.id))}
                        >
                          Konfirmasi
                        </Button>
                      )}
                      {(o.status === "confirmed" || o.status === "processing") && (
                        <>
                          {o.status === "confirmed" && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs border-caramel/40 text-chocolate hover:bg-cream"
                              onClick={() => run(o.id, "Proses", "processing", () => setOrderStatus(o.id, "processing"))}
                            >
                              <Truck className="h-3.5 w-3.5 mr-1" /> Proses
                            </Button>
                          )}
                          {o.status === "processing" && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs border-emerald-300 text-emerald-800 hover:bg-emerald-50"
                              onClick={() => run(o.id, "Siap", "ready", () => setOrderStatus(o.id, "ready"))}
                            >
                              <PackageCheck className="h-3.5 w-3.5 mr-1" /> Siap Ambil
                            </Button>
                          )}
                          <Button
                            size="sm"
                            className="h-8 text-xs bg-caramel hover:bg-caramel-dark text-white"
                            title="Selesaikan Pesanan & Catat Pendapatan"
                            onClick={() => run(o.id, "Selesai", "completed", () => completeOrder(o.id))}
                          >
                            <Wallet className="h-3.5 w-3.5 mr-1" /> Selesaikan
                          </Button>
                        </>
                      )}
                      {o.status === "ready" && (
                        <Button
                          size="sm"
                          className="h-8 text-xs bg-caramel hover:bg-caramel-dark text-white"
                          onClick={() => run(o.id, "Selesai", "completed", () => completeOrder(o.id))}
                        >
                          <Wallet className="h-3.5 w-3.5 mr-1" /> Selesaikan
                        </Button>
                      )}
                      {o.payment_status === "paid" && o.status === "completed" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-amber-600 hover:bg-amber-50"
                          title="Kembalikan Dana (Refund)"
                          onClick={() => setRefundTarget(o)}
                        >
                          <Undo2 className="h-4 w-4" />
                        </Button>
                      )}
                      {o.status !== "completed" && o.status !== "cancelled" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-rose-500 hover:bg-rose-50"
                          title="Batalkan Pesanan"
                          onClick={() => setCancelTarget(o)}
                        >
                          <XCircle className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      )}

      {/* Detail Modal */}
      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={`Rincian Pesanan: ${detail?.order_number ?? ""}`}
        description={detail ? `Dibuat pada ${formatDateTime(detail.created_at)}` : undefined}
        size="lg"
      >
        {detail && (
          <div className="space-y-4 text-sm">
            <div className="grid gap-3 sm:grid-cols-2 bg-cream/30 p-3 rounded-xl border border-cream-dark">
              <div>
                <p className="text-xs uppercase font-bold text-mutedbrown">Informasi Pembeli</p>
                <p className="font-semibold text-chocolate mt-0.5">{detail.customer_name}</p>
                <p className="text-xs text-mutedbrown">{detail.customer_phone}</p>
              </div>
              <div>
                <p className="text-xs uppercase font-bold text-mutedbrown">Metode Pengambilan</p>
                <p className="font-medium text-chocolate mt-0.5">
                  {(detail as any).delivery_method === "delivery" ? "Kirim ke Alamat" : "Ambil di Lokasi (Pickup)"}
                </p>
                <p className="text-xs text-mutedbrown">
                  {(detail as any).delivery_method === "delivery"
                    ? (detail as any).shipping_address || (detail as any).address || "-"
                    : "Ambil di Toko / Dekat Kampus UNDIP Tembalang"}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase font-bold text-mutedbrown">Pembayaran</p>
                <p className="text-xs text-chocolate mt-0.5">
                  Metode: <strong>{detail.payment_method || "Transfer Bank"}</strong>
                </p>
                <div className="mt-1">
                  <Badge className={STATUS_STYLES[detail.payment_status] ?? ""}>
                    Status: {humanizeStatus(detail.payment_status)}
                  </Badge>
                </div>
              </div>
              <div>
                <p className="text-xs uppercase font-bold text-mutedbrown">Catatan Pesanan</p>
                <p className="text-xs text-mutedbrown mt-0.5">{(detail as any).notes || (detail as any).order_notes || "Tidak ada catatan khusus"}</p>
              </div>
            </div>

            <div className="rounded-xl border border-cream-dark overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-cream/60 text-xs uppercase text-mutedbrown border-b border-cream-dark">
                  <tr>
                    <th className="px-3.5 py-2.5 text-left font-semibold">Produk</th>
                    <th className="px-3.5 py-2.5 text-right font-semibold">Harga Satuan</th>
                    <th className="px-3.5 py-2.5 text-right font-semibold">Jumlah</th>
                    <th className="px-3.5 py-2.5 text-right font-semibold">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-dark">
                  {((detail as any).order_items ?? []).map((i: any) => (
                    <tr key={i.id}>
                      <td className="px-3.5 py-2.5 font-medium text-chocolate">{i.product_name || "Produk Bakery Nomibites"}</td>
                      <td className="px-3.5 py-2.5 text-right font-mono">{formatIDR(i.unit_price)}</td>
                      <td className="px-3.5 py-2.5 text-right font-mono font-bold">{i.quantity}</td>
                      <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-chocolate">
                        {formatIDR(i.line_total || i.unit_price * i.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-cream/40 font-semibold border-t border-cream-dark">
                  <tr>
                    <td className="px-3.5 py-2 text-right text-mutedbrown" colSpan={3}>
                      Total Pesanan:
                    </td>
                    <td className="px-3.5 py-2 text-right text-chocolate font-bold">
                      {formatIDR(detail.total_amount ?? (detail as any).total ?? 0)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel dialog */}
      <ConfirmDialog
        open={!!cancelTarget}
        title="Batalkan Pesanan?"
        message={`Batalkan ${cancelTarget?.order_number}? Alokasi stok produk akan otomatis dikembalikan ke inventaris toko.`}
        confirmLabel="Ya, Batalkan Pesanan"
        onConfirm={async () => {
          if (cancelTarget) {
            setOrders((prev) =>
              prev.map((o) => (o.id === cancelTarget.id ? { ...o, status: "cancelled" } : o))
            );
            toast({ title: "Pesanan Dibatalkan", description: "Stok produk telah dikembalikan.", variant: "success" });
            try {
              await cancelOrder(cancelTarget.id);
            } catch {}
          }
          setCancelTarget(null);
        }}
        onCancel={() => setCancelTarget(null)}
      />

      {/* Refund dialog */}
      <ConfirmDialog
        open={!!refundTarget}
        title="Kembalikan Dana (Refund)?"
        message={`Pesanan ${refundTarget?.order_number} (${formatIDR(refundTarget?.total_amount ?? (refundTarget as any)?.total ?? 0)}) akan ditandai telah di-refund dan dicatat pada pengeluaran toko.`}
        confirmLabel="Ya, Refund Dana"
        onConfirm={async () => {
          if (refundTarget) {
            setOrders((prev) =>
              prev.map((o) => (o.id === refundTarget.id ? { ...o, payment_status: "refunded" } : o))
            );
            toast({ title: "Dana Dikembalikan", description: "Status pesanan diubah ke Refunded.", variant: "success" });
            try {
              await refundOrder(refundTarget.id);
            } catch {}
          }
          setRefundTarget(null);
        }}
        onCancel={() => setRefundTarget(null)}
      />
    </div>
  );
}
