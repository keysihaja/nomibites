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
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      setOrders(data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, []);

  const run = async (fn: () => Promise<{ error?: string; success?: string }>) => {
    const result = await fn();
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Done.");
      reload();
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
    <div>
      <PageHeader
        title="Sales — Website Orders"
        description="Online orders from customers. Confirming an order deducts finished-goods stock; completing it records income."
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedbrown" />
          <Input
            placeholder="Search order number or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-44"
        >
          <option value="">All statuses</option>
          {["pending", "confirmed", "processing", "ready", "completed", "cancelled"].map((s) => (
            <option key={s} value={s}>
              {humanizeStatus(s)}
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="No orders yet"
            message={
              orders.length === 0
                ? "Website orders will appear here once customers start ordering."
                : "No orders match your filter."
            }
          />
        </Card>
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>Order</TH>
              <TH>Customer</TH>
              <TH>Total</TH>
              <TH>Fulfillment</TH>
              <TH>Payment</TH>
              <TH>Status</TH>
              <TH className="text-right">Actions</TH>
            </tr>
          </THead>
          <TBody>
            {filtered.map((o) => (
              <TR key={o.id}>
                <TD>
                  <p className="font-medium">{o.order_number}</p>
                  <p className="text-xs text-mutedbrown">{formatDateTime(o.created_at)}</p>
                </TD>
                <TD>
                  <p>{o.customer_name}</p>
                  <p className="text-xs text-mutedbrown">{o.customer_phone}</p>
                </TD>
                <TD className="font-medium">{formatIDR(o.total)}</TD>
                <TD>
                  <Badge className={o.fulfillment === "delivery" ? "bg-blue-100 text-blue-800" : "bg-gray-100"}>
                    {o.fulfillment === "delivery" ? "Delivery" : "Pickup"}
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
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Details"
                      onClick={() => setDetail(o)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    {o.status === "pending" && (
                      <Button
                        size="sm"
                        title="Confirm — deducts stock"
                        onClick={() => run(() => confirmOrder(o.id))}
                      >
                        Confirm
                      </Button>
                    )}
                    {(o.status === "confirmed" || o.status === "processing") && (
                      <>
                        {o.status === "confirmed" && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => run(() => setOrderStatus(o.id, "processing"))}
                          >
                            <Truck className="h-3.5 w-3.5" /> Process
                          </Button>
                        )}
                        {o.status === "processing" && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => run(() => setOrderStatus(o.id, "ready"))}
                          >
                            <PackageCheck className="h-3.5 w-3.5" /> Ready
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="accent"
                          title="Complete — records payment & income"
                          onClick={() => run(() => completeOrder(o.id))}
                        >
                          <Wallet className="h-3.5 w-3.5" /> Complete
                        </Button>
                      </>
                    )}
                    {o.status === "ready" && (
                      <Button
                        size="sm"
                        variant="accent"
                        onClick={() => run(() => completeOrder(o.id))}
                      >
                        <Wallet className="h-3.5 w-3.5" /> Complete
                      </Button>
                    )}
                    {o.payment_status === "paid" && o.status === "completed" && (
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Refund"
                        onClick={() => setRefundTarget(o)}
                      >
                        <Undo2 className="h-4 w-4 text-orange-500" />
                      </Button>
                    )}
                    {o.status !== "completed" && o.status !== "cancelled" && (
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Cancel — releases reserved stock"
                        onClick={() => setCancelTarget(o)}
                      >
                        <XCircle className="h-4 w-4 text-red-500" />
                      </Button>
                    )}
                  </div>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}

      {/* detail modal */}
      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={`Order ${detail?.order_number ?? ""}`}
        description={detail ? formatDateTime(detail.created_at) : undefined}
        size="lg"
      >
        {detail && (
          <div className="space-y-4 text-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs uppercase text-mutedbrown">Customer</p>
                <p className="font-medium">{detail.customer_name}</p>
                <p>{detail.customer_phone}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-mutedbrown">
                  {detail.fulfillment === "delivery" ? "Delivery Address" : "Pickup"}
                </p>
                <p>{detail.fulfillment === "delivery" ? detail.address ?? "-" : "Pickup at Bites Numi"}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-mutedbrown">Payment</p>
                <p>
                  {detail.payment_method} —{" "}
                  <Badge className={STATUS_STYLES[detail.payment_status] ?? ""}>
                    {humanizeStatus(detail.payment_status)}
                  </Badge>
                </p>
              </div>
              <div>
                <p className="text-xs uppercase text-mutedbrown">Notes</p>
                <p>{detail.order_notes ?? "-"}</p>
              </div>
            </div>

            <div className="rounded-lg border border-cream-dark">
              <table className="w-full text-sm">
                <thead className="bg-cream/60 text-xs uppercase text-mutedbrown">
                  <tr>
                    <th className="px-3 py-2 text-left">Product</th>
                    <th className="px-3 py-2 text-right">Price</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-dark">
                  {(detail.order_items ?? []).map((i) => (
                    <tr key={i.id}>
                      <td className="px-3 py-2">{i.product_name}</td>
                      <td className="px-3 py-2 text-right">{formatIDR(i.unit_price)}</td>
                      <td className="px-3 py-2 text-right">{i.quantity}</td>
                      <td className="px-3 py-2 text-right">{formatIDR(i.line_total)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-cream/40">
                  <tr>
                    <td className="px-3 py-1.5" colSpan={3}>
                      Subtotal
                    </td>
                    <td className="px-3 py-1.5 text-right">{formatIDR(detail.subtotal)}</td>
                  </tr>
                  {detail.discount_amount > 0 && (
                    <tr>
                      <td className="px-3 py-1.5" colSpan={3}>
                        Discount
                      </td>
                      <td className="px-3 py-1.5 text-right text-green-700">
                        −{formatIDR(detail.discount_amount)}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td className="px-3 py-2 font-semibold" colSpan={3}>
                      Total
                    </td>
                    <td className="px-3 py-2 text-right font-semibold">{formatIDR(detail.total)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!cancelTarget}
        title="Cancel order?"
        message={
          cancelTarget?.stock_deducted
            ? `Stock was already deducted for ${cancelTarget?.order_number}. Cancelling will return it to inventory automatically.`
            : `Cancel ${cancelTarget?.order_number}?`
        }
        confirmLabel="Cancel Order"
        onConfirm={async () => {
          if (cancelTarget) await run(() => cancelOrder(cancelTarget.id));
          setCancelTarget(null);
        }}
        onCancel={() => setCancelTarget(null)}
      />

      <ConfirmDialog
        open={!!refundTarget}
        title="Refund this order?"
        message={`${refundTarget?.order_number} (${formatIDR(refundTarget?.total ?? 0)}) will be marked as refunded and a refund expense will be recorded.`}
        confirmLabel="Refund"
        onConfirm={async () => {
          if (refundTarget) await run(() => refundOrder(refundTarget.id));
          setRefundTarget(null);
        }}
        onCancel={() => setRefundTarget(null)}
      />

      {/* keep CheckCircle2 referenced for future bulk actions */}
      <span className="hidden">
        <CheckCircle2 className="h-4 w-4" />
      </span>
    </div>
  );
}
