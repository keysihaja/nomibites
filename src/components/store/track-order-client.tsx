"use client";

import * as React from "react";
import { trackOrderByCode } from "@/lib/actions/shop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/input";
import { formatIDR } from "@/lib/utils";
import { Search, Package, MessageCircle } from "lucide-react";

type TrackedOrder = {
  order_number: string;
  public_code: string;
  fulfillment: "delivery" | "pickup";
  status: string;
  pickup_date?: string | null;
  pickup_time?: string | null;
  total: number;
  created_at: string;
  order_items?: { product_name: string; quantity: number; line_total: number }[];
};

function statusLabel(status: string): string {
  switch (status) {
    case "pending":
      return "Diterima";
    case "confirmed":
      return "Dikonfirmasi";
    case "processing":
      return "Diproses";
    case "ready":
      return "Siap Diambil";
    case "completed":
      return "Selesai";
    case "cancelled":
      return "Dibatalkan";
    default:
      return status;
  }
}

export function TrackOrderClient() {
  const [code, setCode] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [order, setOrder] = React.useState<TrackedOrder | null>(null);
  const [complaintText, setComplaintText] = React.useState("");

  const fetchOrder = React.useCallback(async (trackCode: string) => {
    const res = await trackOrderByCode(trackCode);
    if (res.error) {
      setError(res.error);
      setOrder(null);
      return false;
    }
    setError(null);
    setOrder(res.order as TrackedOrder);
    return true;
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    await fetchOrder(code);
    setLoading(false);
  };

  React.useEffect(() => {
    if (!order?.public_code) return;
    const interval = setInterval(() => {
      fetchOrder(order.public_code);
    }, 15000);
    return () => clearInterval(interval);
  }, [order?.public_code, fetchOrder]);

  const handleComplaintWA = () => {
    const c = (order?.public_code || code || "").trim();
    if (!c) {
      alert("Masukkan/kode lacak terlebih dahulu.");
      return;
    }
    if (!complaintText.trim()) {
      alert("Isi komplain terlebih dahulu.");
      return;
    }
    const msg = encodeURIComponent(
      `Halo Nomibites, saya ingin mengajukan komplain.\nKode Lacak/Pesanan: ${c}\n\nIsi komplain:\n${complaintText.trim()}`
    );
    window.open(`https://wa.me/6281239982218?text=${msg}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <Input
          placeholder="Masukkan kode lacak (contoh: A1B2C3D4)"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="max-w-md"
        />
        <Button type="submit" disabled={loading} className="gap-2">
          <Search className="h-4 w-4" />
          {loading ? "Mencari..." : "Lacak"}
        </Button>
      </form>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {order && (
        <div className="rounded-2xl border border-caramel/30 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <Package className="h-6 w-6 text-caramel shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-mutedbrown">Kode Lacak</p>
              <p className="font-mono font-bold text-chocolate text-lg">{order.public_code}</p>
              <p className="text-xs text-mutedbrown mt-1">No. Pesanan: {order.order_number}</p>
            </div>
          </div>

          <div className="border-t border-cream-dark pt-4">
            <p className="text-xs text-mutedbrown">Status</p>
            <p className="font-display text-xl font-bold text-chocolate">{statusLabel(order.status)}</p>
          </div>

          {order.fulfillment === "pickup" && (order.pickup_date || order.pickup_time) && (
            <div className="border-t border-cream-dark pt-4 text-sm">
              <p className="text-xs text-mutedbrown">Pengambilan</p>
              <p className="text-chocolate">
                {order.pickup_date || "-"}
                {order.pickup_time ? `, ${order.pickup_time}` : ""}
              </p>
            </div>
          )}

          {order.order_items && order.order_items.length > 0 && (
            <div className="border-t border-cream-dark pt-4">
              <p className="text-xs text-mutedbrown mb-2">Ringkasan item</p>
              <ul className="space-y-1 text-sm">
                {order.order_items.map((item, idx) => (
                  <li key={idx} className="flex justify-between">
                    <span className="text-chocolate">{item.product_name} × {item.quantity}</span>
                    <span className="text-mutedbrown">{formatIDR(item.line_total)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex justify-between font-semibold text-chocolate border-t border-cream-dark pt-2">
                <span>Total</span>
                <span>{formatIDR(order.total)}</span>
              </div>
            </div>
          )}

          <p className="text-[11px] text-mutedbrown border-t border-cream-dark pt-3">
            Status diperbarui otomatis setiap 15 detik.
          </p>

          <div className="border-t border-cream-dark pt-4 space-y-2">
            <p className="text-sm font-semibold text-chocolate">Ajukan Komplain (via WhatsApp)</p>
            <p className="text-xs text-mutedbrown">Kode lacak akan disertakan otomatis. Jelaskan kendala kamu.</p>
            <Textarea
              placeholder="Tulis isi komplain..."
              value={complaintText}
              onChange={(e) => setComplaintText(e.target.value)}
              rows={3}
            />
            <Button type="button" variant="secondary" className="gap-2" onClick={handleComplaintWA}>
              <MessageCircle className="h-4 w-4" />
              Kirim ke WhatsApp
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
