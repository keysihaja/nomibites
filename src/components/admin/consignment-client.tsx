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
    location_name: "Kantin FEB",
    deposit_date: new Date().toISOString().slice(0, 10),
    commission_rate: "",
    notes: "",
  });
  const [formItems, setFormItems] = React.useState<
    { product_id: string; deposit_qty: string; selling_price: string }[]
  >([{ product_id: "", deposit_qty: "", selling_price: "" }]);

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
      setBatches((data ?? []) as unknown as BatchWithItems[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load consignment batches");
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
    const result = await createConsignmentBatch({
      location_name: form.location_name,
      deposit_date: form.deposit_date,
      commission_rate: Number(form.commission_rate) || 0,
      notes: form.notes,
      items: formItems
        .filter((i) => i.product_id)
        .map((i) => ({
          product_id: i.product_id,
          deposit_qty: Number(i.deposit_qty) || 0,
          selling_price: Number(i.selling_price) || 0,
        })),
    });
    setSaving(false);
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Created.");
      setCreateOpen(false);
      reload();
    }
  };

  const handleDeposit = async () => {
    if (!depositTarget) return;
    const result = await depositConsignment(depositTarget.id);
    setDepositTarget(null);
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Deposited.");
      reload();
    }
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
      toast("Enter sold and/or returned quantities for at least one product.", "error");
      return;
    }

    const result = await reportConsignmentResults(reportTarget.id, items);
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Recorded.");
      setReportTarget(null);
      reload();
    }
  };

  const handleSettle = async () => {
    if (!settleTarget) return;
    const result = await settleConsignment(settleTarget.id, settleNotes);
    setSettleTarget(null);
    setSettleNotes("");
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Settled.");
      reload();
    }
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
    <div>
      <PageHeader
        title="Consignment — Kantin FEB"
        description="Track products deposited at the canteen: deposited, sold, remaining, commission and settlement. Deposits move stock out of the warehouse; only REPORTED sales count as sold."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> New Consignment Batch
          </Button>
        }
      />

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : batches.length === 0 ? (
        <Card>
          <EmptyState
            title="No consignment batches yet"
            message="Create a batch when you prepare products for the FEB canteen: choose products, deposit quantity, selling price and the canteen commission rate."
            actionLabel="New Consignment Batch"
            onAction={() => setCreateOpen(true)}
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {batches.map((b) => {
            const t = batchTotals(b);
            return (
              <Card key={b.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display font-semibold text-chocolate">
                        {b.batch_number}
                      </span>
                      <Badge className={STATUS_STYLES[b.status] ?? "bg-gray-100"}>
                        {humanizeStatus(b.status)}
                      </Badge>
                    </div>
                    <p className="text-sm text-mutedbrown">
                      {b.location_name} · deposited {formatDate(b.deposit_date)} · commission{" "}
                      {formatNumber(b.commission_rate)}%
                    </p>
                    {b.notes && <p className="mt-1 text-sm text-mutedbrown">{b.notes}</p>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {b.status === "prepared" && (
                      <Button size="sm" onClick={() => setDepositTarget(b)}>
                        <Truck className="h-3.5 w-3.5" /> Deposit to Canteen
                      </Button>
                    )}
                    {(b.status === "deposited" || b.status === "partially_sold") && (
                      <Button size="sm" variant="outline" onClick={() => openReport(b)}>
                        <ClipboardList className="h-3.5 w-3.5" /> Report Sales
                      </Button>
                    )}
                    {(b.status === "partially_sold" || b.status === "sold_out") && (
                      <Button size="sm" variant="accent" onClick={() => setSettleTarget(b)}>
                        <Wallet className="h-3.5 w-3.5" /> Settle
                      </Button>
                    )}
                  </div>
                </div>

                <div className="mt-3 overflow-x-auto rounded-lg border border-cream-dark">
                  <table className="w-full text-sm">
                    <thead className="bg-cream/60 text-xs uppercase text-mutedbrown">
                      <tr>
                        <th className="px-3 py-2 text-left">Product</th>
                        <th className="px-3 py-2 text-right">Deposited</th>
                        <th className="px-3 py-2 text-right">Sold</th>
                        <th className="px-3 py-2 text-right">Returned</th>
                        <th className="px-3 py-2 text-right">Remaining</th>
                        <th className="px-3 py-2 text-right">Price</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-cream-dark bg-white">
                      {b.consignment_items.map((i) => (
                        <tr key={i.id}>
                          <td className="px-3 py-2">
                            {i.products?.name ?? "?"}
                            {i.products?.variant ? ` (${i.products.variant})` : ""}
                          </td>
                          <td className="px-3 py-2 text-right">{formatNumber(i.deposit_qty)}</td>
                          <td className="px-3 py-2 text-right font-medium text-green-700">
                            {formatNumber(i.sold_qty)}
                          </td>
                          <td className="px-3 py-2 text-right">{formatNumber(i.returned_qty)}</td>
                          <td className="px-3 py-2 text-right">
                            {formatNumber(
                              Math.max(0, Number(i.deposit_qty) - Number(i.sold_qty) - Number(i.returned_qty))
                            )}
                          </td>
                          <td className="px-3 py-2 text-right">{formatIDR(i.selling_price)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                  <div className="rounded-lg bg-cream p-2">
                    <p className="text-xs text-mutedbrown">Gross Sales</p>
                    <p className="font-semibold">{formatIDR(t.gross)}</p>
                  </div>
                  <div className="rounded-lg bg-cream p-2">
                    <p className="text-xs text-mutedbrown">
                      Canteen Commission ({formatNumber(b.commission_rate)}%)
                    </p>
                    <p className="font-semibold text-red-600">{formatIDR(t.commission)}</p>
                  </div>
                  <div className="rounded-lg bg-cream p-2">
                    <p className="text-xs text-mutedbrown">Net Settlement</p>
                    <p className="font-semibold text-green-700">{formatIDR(t.net)}</p>
                  </div>
                  <div className="rounded-lg bg-cream p-2">
                    <p className="text-xs text-mutedbrown">Payment Status</p>
                    <p className="font-semibold">
                      {b.settled ? (
                        <Badge className="bg-green-100 text-green-800">Settled</Badge>
                      ) : (
                        <Badge className="bg-yellow-100 text-yellow-800">Not settled</Badge>
                      )}
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* create batch */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Consignment Batch"
        description="Batch starts as 'Prepared'. Stock leaves the warehouse only when you click Deposit."
        size="lg"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Location" required>
            <Input
              value={form.location_name}
              onChange={(e) => setForm({ ...form, location_name: e.target.value })}
            />
          </Field>
          <Field label="Deposit Date" required>
            <Input
              type="date"
              value={form.deposit_date}
              onChange={(e) => setForm({ ...form, deposit_date: e.target.value })}
            />
          </Field>
          <Field label="Canteen Commission (%)" required hint="Set the agreed rate, e.g. 10 or 20">
            <Input
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={form.commission_rate}
              onChange={(e) => setForm({ ...form, commission_rate: e.target.value })}
              placeholder="e.g. 20"
            />
          </Field>
          <Field label="Notes">
            <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
        </div>

        <p className="mb-2 mt-4 text-sm font-medium">Products</p>
        <div className="space-y-2">
          {formItems.map((item, idx) => (
            <div key={idx} className="flex flex-wrap items-end gap-2">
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
                className="min-w-[180px] flex-1"
              >
                <option value="">Select product...</option>
                {products
                  .filter((p) => p.is_active && p.selling_price > 0)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                      {p.variant ? ` (${p.variant})` : ""} — stock {formatNumber(p.stock_qty)}
                    </option>
                  ))}
              </Select>
              <Input
                type="number"
                min="0"
                placeholder="Deposit qty"
                value={item.deposit_qty}
                onChange={(e) =>
                  setFormItems((prev) =>
                    prev.map((it, i) => (i === idx ? { ...it, deposit_qty: e.target.value } : it))
                  )
                }
                className="w-32"
              />
              <Input
                type="number"
                min="0"
                placeholder="Selling price"
                value={item.selling_price}
                onChange={(e) =>
                  setFormItems((prev) =>
                    prev.map((it, i) => (i === idx ? { ...it, selling_price: e.target.value } : it))
                  )
                }
                className="w-36"
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setFormItems((prev) => prev.filter((_, i) => i !== idx))}
              >
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            </div>
          ))}
        </div>
        <Button
          variant="outline"
          size="sm"
          className="mt-2"
          onClick={() => setFormItems((prev) => [...prev, { product_id: "", deposit_qty: "", selling_price: "" }])}
        >
          <Plus className="h-3.5 w-3.5" /> Add Product
        </Button>

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setCreateOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={saving}>
            {saving ? "Saving..." : "Create Batch"}
          </Button>
        </div>
      </Modal>

      {/* report sales */}
      <Modal
        open={!!reportTarget}
        onClose={() => setReportTarget(null)}
        title={`Report Sales — ${reportTarget?.batch_number ?? ""}`}
        description="Enter how many were sold and returned since the last report. Returned items go back to warehouse stock."
      >
        <div className="space-y-3">
          {reportTarget?.consignment_items.map((i) => {
            const out = Number(i.deposit_qty) - Number(i.sold_qty) - Number(i.returned_qty);
            return (
              <div key={i.id} className="rounded-lg border border-cream-dark p-3">
                <p className="mb-2 text-sm font-medium">
                  {i.products?.name}
                  {i.products?.variant ? ` (${i.products.variant})` : ""} —{" "}
                  <span className="text-mutedbrown">
                    {formatNumber(out)} unit(s) still at the canteen
                  </span>
                </p>
                <div className="flex gap-3">
                  <Field label="Newly sold" className="flex-1">
                    <Input
                      type="number"
                      min="0"
                      value={reportRows[i.id]?.sold ?? ""}
                      onChange={(e) =>
                        setReportRows((prev) => ({
                          ...prev,
                          [i.id]: { ...(prev[i.id] ?? { returned: "" }), sold: e.target.value },
                        }))
                      }
                    />
                  </Field>
                  <Field label="Returned to stock" className="flex-1">
                    <Input
                      type="number"
                      min="0"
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
            Cancel
          </Button>
          <Button onClick={handleReport}>Record Results</Button>
        </div>
      </Modal>

      {/* settle */}
      <Modal
        open={!!settleTarget}
        onClose={() => setSettleTarget(null)}
        title={`Settle Batch — ${settleTarget?.batch_number ?? ""}`}
        description="Records gross sales as income and the canteen commission as expense — exactly once."
      >
        {settleTarget && (
          <div className="mb-4 space-y-1 rounded-lg bg-cream p-3 text-sm">
            <p>
              Gross sales: <strong>{formatIDR(batchTotals(settleTarget).gross)}</strong>
            </p>
            <p>
              Commission ({formatNumber(settleTarget.commission_rate)}%):{" "}
              <strong>{formatIDR(batchTotals(settleTarget).commission)}</strong>
            </p>
            <p>
              Net payment you should receive:{" "}
              <strong className="text-green-700">{formatIDR(batchTotals(settleTarget).net)}</strong>
            </p>
          </div>
        )}
        <Field label="Notes">
          <Textarea value={settleNotes} onChange={(e) => setSettleNotes(e.target.value)} />
        </Field>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setSettleTarget(null)}>
            Cancel
          </Button>
          <Button onClick={handleSettle}>
            <Wallet className="h-4 w-4" /> Confirm Settlement
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!depositTarget}
        title="Deposit to canteen?"
        message={`${depositTarget?.batch_number}: ${formatNumber(batchTotals(depositTarget ?? ({ consignment_items: [] } as never)).deposited)} unit(s) will move out of warehouse stock to ${depositTarget?.location_name}.`}
        confirmLabel="Deposit"
        destructive={false}
        onConfirm={handleDeposit}
        onCancel={() => setDepositTarget(null)}
      />
    </div>
  );
}
