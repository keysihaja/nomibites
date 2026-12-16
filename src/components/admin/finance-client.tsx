"use client";

import * as React from "react";
import {
  Table, THead, TH, TBody, TR, TD, PageHeader,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input, Select, Field } from "@/components/ui/input";
import { Badge, Modal, ConfirmDialog, Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { createManualTransaction, deleteManualTransaction } from "@/lib/actions/finance";
import { formatIDR, formatDate, humanizeStatus } from "@/lib/utils";
import { Plus, Download, Trash2, ArrowUpCircle, ArrowDownCircle, Wallet, FileSpreadsheet } from "lucide-react";
import type { FinancialTransaction, ExpenseCategory } from "@/types/database";

const INCOME_CATEGORIES = [
  "Online Sales",
  "Consignment Sales",
  "Direct Sales",
  "Other Income",
];

export function FinanceClient({
  initialTransactions,
  expenseCategories,
  summary,
}: {
  initialTransactions: FinancialTransaction[];
  expenseCategories: ExpenseCategory[];
  summary: {
    revenue: number;
    expenses: number;
    cogs: number;
    operatingExpenses: number;
    netProfit: number;
    cashIn: number;
    cashOut: number;
  };
}) {
  const { toast } = useToast();
  const [transactions, setTransactions] = React.useState(initialTransactions);
  const [loading, setLoading] = React.useState(false);
  const [typeFilter, setTypeFilter] = React.useState("");
  const [sourceFilter, setSourceFilter] = React.useState("");
  const [fromDate, setFromDate] = React.useState("");
  const [toDate, setToDate] = React.useState("");

  const [addOpen, setAddOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<FinancialTransaction | null>(null);
  const [form, setForm] = React.useState({
    transaction_type: "expense" as "income" | "expense",
    category: "Packaging",
    amount: "",
    transaction_date: new Date().toISOString().slice(0, 10),
    description: "",
  });

  const reload = React.useCallback(async () => {
    setLoading(true);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { data, error } = await supabase
        .from("financial_transactions")
        .select("*")
        .order("transaction_date", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      setTransactions(data ?? []);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed to reload", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const handleSave = async () => {
    setSaving(true);
    const result = await createManualTransaction({
      transaction_type: form.transaction_type,
      category: form.category,
      amount: Number(form.amount) || 0,
      transaction_date: form.transaction_date,
      description: form.description,
    });
    setSaving(false);
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Saved.");
      setAddOpen(false);
      setForm({ ...form, amount: "", description: "" });
      reload();
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const result = await deleteManualTransaction(deleteTarget.id);
    setDeleteTarget(null);
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Deleted.");
      reload();
    }
  };

  const filtered = transactions.filter((t) => {
    if (typeFilter && t.transaction_type !== typeFilter) return false;
    if (sourceFilter && t.source !== sourceFilter) return false;
    if (fromDate && t.transaction_date < fromDate) return false;
    if (toDate && t.transaction_date > toDate) return false;
    return true;
  });

  const exportCsv = () => {
    const header = "Date,Type,Source,Category,Amount,Description\n";
    const rows = filtered
      .map((t) =>
        [
          t.transaction_date,
          t.transaction_type,
          t.source,
          `"${t.category}"`,
          t.amount,
          `"${(t.description ?? "").replace(/"/g, '""')}"`,
        ].join(",")
      )
      .join("\n");
    const blob = new Blob(["\uFEFF" + header + rows], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nomibites-finance-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast("CSV exported.", "success");
  };

  const summaryCards = [
    { label: "Total Revenue", value: summary.revenue, color: "text-green-700", icon: ArrowUpCircle },
    { label: "Total Expenses", value: summary.expenses, color: "text-red-600", icon: ArrowDownCircle },
    {
      label: "Gross Profit (Revenue − Materials)",
      value: summary.revenue - summary.cogs,
      color: summary.revenue - summary.cogs >= 0 ? "text-green-700" : "text-red-600",
      icon: Wallet,
    },
    {
      label: "Net Profit (after all expenses)",
      value: summary.netProfit,
      color: summary.netProfit >= 0 ? "text-green-700" : "text-red-600",
      icon: Wallet,
    },
    { label: "Cash Flow (In − Out)", value: summary.cashIn - summary.cashOut, color: "text-chocolate", icon: Wallet },
  ];

  return (
    <div>
      <PageHeader
        title="Financial Management"
        description="Income and expenses flow in automatically from online sales, consignment settlements and goods receipts. Add manual entries for other costs."
        actions={
          <>
            <Button variant="outline" onClick={exportCsv}>
              <Download className="h-4 w-4" /> Export CSV
            </Button>
            <a
              href="https://docs.google.com/spreadsheets/d/11yj_DuNilr2Yifs81Jn_Ll4dkCUUStJ1Q3Oo47GvRk4/edit#gid=1269734686"
              target="_blank"
              rel="noreferrer"
            >
              <Button variant="outline" type="button">
                <FileSpreadsheet className="h-4 w-4" /> Access Finance Database
              </Button>
            </a>
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" /> Add Transaction
            </Button>
          </>
        }
      />

      {/* summary cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {summaryCards.map((c) => {
          const Icon = c.icon;
          return (
            <Card key={c.label} className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-mutedbrown">{c.label}</p>
                <Icon className={`h-4 w-4 ${c.color}`} />
              </div>
              <p className={`mt-1 font-display text-xl font-bold ${c.color}`}>
                {formatIDR(c.value)}
              </p>
            </Card>
          );
        })}
      </div>

      {/* filters */}
      <div className="mb-4 flex flex-wrap gap-2">
        <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-36">
          <option value="">All Types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </Select>
        <Select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="w-44">
          <option value="">All Sources</option>
          <option value="sales">Online Sales</option>
          <option value="consignment">Consignment</option>
          <option value="procurement">Procurement</option>
          <option value="manual">Manual</option>
        </Select>
        <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-40" />
        <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-40" />
      </div>

      <Table>
        <THead>
          <tr>
            <TH>Date</TH>
            <TH>Type</TH>
            <TH>Category</TH>
            <TH>Source</TH>
            <TH>Description</TH>
            <TH className="text-right">Amount</TH>
            <TH className="text-right"></TH>
          </tr>
        </THead>
        <TBody>
          {filtered.length === 0 ? (
            <tr>
              <td colSpan={7}>
                <p className="py-10 text-center text-sm text-mutedbrown">
                  No transactions match the filters. Income and expenses appear here automatically as sales,
                  consignments and purchases are recorded.
                </p>
              </td>
            </tr>
          ) : (
            filtered.map((t) => (
              <TR key={t.id}>
                <TD>{formatDate(t.transaction_date)}</TD>
                <TD>
                  <Badge
                    className={
                      t.transaction_type === "income"
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-700"
                    }
                  >
                    {humanizeStatus(t.transaction_type)}
                  </Badge>
                </TD>
                <TD>{t.category}</TD>
                <TD className="text-mutedbrown">{humanizeStatus(t.source)}</TD>
                <TD>{t.description ?? "-"}</TD>
                <TD
                  className={`text-right font-medium ${
                    t.transaction_type === "income" ? "text-green-700" : "text-red-600"
                  }`}
                >
                  {t.transaction_type === "income" ? "+" : "−"}
                  {formatIDR(t.amount)}
                </TD>
                <TD className="text-right">
                  {t.source === "manual" && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(t)}
                      title="Delete manual entry"
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  )}
                </TD>
              </TR>
            ))
          )}
        </TBody>
      </Table>

      {/* manual transaction modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Manual Transaction"
        description="For operational costs and other income not captured automatically."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type" required>
            <Select
              value={form.transaction_type}
              onChange={(e) => {
                const type = e.target.value as "income" | "expense";
                setForm({
                  ...form,
                  transaction_type: type,
                  category:
                    type === "income" ? INCOME_CATEGORIES[0] : expenseCategories[0]?.name ?? "Other",
                });
              }}
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </Select>
          </Field>
          <Field label="Category" required>
            <Select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {(form.transaction_type === "income"
                ? INCOME_CATEGORIES
                : expenseCategories.map((c) => c.name)
              ).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Amount (IDR)" required>
            <Input
              type="number"
              min="1"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </Field>
          <Field label="Date" required>
            <Input
              type="date"
              value={form.transaction_date}
              onChange={(e) => setForm({ ...form, transaction_date: e.target.value })}
            />
          </Field>
          <Field label="Description" required className="sm:col-span-2">
            <Input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="e.g. Membeli kemasan box brownies"
            />
          </Field>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setAddOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save Transaction"}
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete manual transaction?"
        message={`"${deleteTarget?.description}" (${formatIDR(deleteTarget?.amount ?? 0)}) will be deleted. Automatic transactions from sales/purchases cannot be deleted.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
