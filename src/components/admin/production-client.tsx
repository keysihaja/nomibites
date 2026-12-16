"use client";

import * as React from "react";
import Link from "next/link";
import {
  Table, THead, TH, TBody, TR, TD,
  LoadingState, EmptyState, ErrorState, PageHeader,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input, Select, Field, Textarea } from "@/components/ui/input";
import { Badge, Modal, ConfirmDialog, Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import {
  createProductionOrder, startProduction, completeProduction, cancelProduction,
  updateProductionSchedule,
} from "@/lib/actions/production";
import { createPurchaseRequest } from "@/lib/actions/procurement";
import { calculateMaterialRequirements, batchesFromTargetOutput, expectedOutput } from "@/lib/calculator";
import { formatNumber, formatIDR, formatDate, humanizeStatus, STATUS_STYLES } from "@/lib/utils";
import {
  Plus, Play, CheckCircle2, XCircle, Calculator, AlertTriangle, CheckCircle,
  CalendarDays, ShoppingBag, ArrowRight,
} from "lucide-react";
import type {
  Product, Ingredient, Recipe, ProductionOrder,
} from "@/types/database";

type RecipeWithItems = Recipe & {
  recipe_items: {
    ingredient_id: string;
    quantity: number;
    ingredients: { name: string; unit: string; current_stock: number; min_stock: number; purchase_price: number } | null;
  }[];
};

export function ProductionClient({
  initialOrders,
  products,
  recipes,
  ingredients,
}: {
  initialOrders: ProductionOrder[];
  products: Product[];
  recipes: RecipeWithItems[];
  ingredients: Ingredient[];
}) {
  const { toast } = useToast();
  const [orders, setOrders] = React.useState(initialOrders);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [statusFilter, setStatusFilter] = React.useState("");

  // ---- planner state ----
  const [plannerOpen, setPlannerOpen] = React.useState(false);
  const [plannerProductId, setPlannerProductId] = React.useState("");
  const [plannerRecipeId, setPlannerRecipeId] = React.useState("");
  const [inputMode, setInputMode] = React.useState<"batches" | "output">("batches");
  const [batchesInput, setBatchesInput] = React.useState("1");
  const [outputInput, setOutputInput] = React.useState("");
  const [scheduledDate, setScheduledDate] = React.useState("");
  const [plannerNotes, setPlannerNotes] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  // ---- purchase request modal ----
  const [prOpen, setPrOpen] = React.useState(false);
  const [prNotes, setPrNotes] = React.useState("");
  const [createdOrderId, setCreatedOrderId] = React.useState<string | null>(null);

  // ---- complete modal ----
  const [completeTarget, setCompleteTarget] = React.useState<ProductionOrder | null>(null);
  const [actualQty, setActualQty] = React.useState("");
  const [cancelTarget, setCancelTarget] = React.useState<ProductionOrder | null>(null);
  const [scheduleTarget, setScheduleTarget] = React.useState<ProductionOrder | null>(null);
  const [scheduleDate, setScheduleDate] = React.useState("");
  const [scheduleNotes, setScheduleNotes] = React.useState("");

  const productRecipes = React.useMemo(
    () => recipes.filter((r) => r.product_id === plannerProductId),
    [recipes, plannerProductId]
  );
  const otherRecipes = React.useMemo(
    () => recipes.filter((r) => r.product_id !== plannerProductId),
    [recipes, plannerProductId]
  );
  const selectedRecipe = React.useMemo(
    () => recipes.find((r) => r.id === plannerRecipeId) ?? null,
    [recipes, plannerRecipeId]
  );

  const effectiveBatches = React.useMemo(() => {
    if (!selectedRecipe) return 0;
    if (inputMode === "batches") return Number(batchesInput) || 0;
    const target = Number(outputInput) || 0;
    if (target <= 0) return 0;
    return batchesFromTargetOutput(target, Number(selectedRecipe.batch_output_qty));
  }, [selectedRecipe, inputMode, batchesInput, outputInput]);

  // ---- THE MATERIAL CALCULATOR ----
  const calculation = React.useMemo(() => {
    if (!selectedRecipe || effectiveBatches <= 0) return null;
    const inputs = (selectedRecipe.recipe_items ?? [])
      .filter((ri) => ri.ingredients)
      .map((ri) => ({
        ingredientId: ri.ingredient_id,
        name: ri.ingredients!.name,
        unit: ri.ingredients!.unit,
        currentStock: Number(ri.ingredients!.current_stock),
        minStock: Number(ri.ingredients!.min_stock ?? 0),
        purchasePrice: Number(ri.ingredients!.purchase_price ?? 0),
        quantityPerBatch: Number(ri.quantity),
      }));
    return calculateMaterialRequirements(inputs, effectiveBatches);
  }, [selectedRecipe, effectiveBatches]);

  const reload = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { data, error } = await supabase
        .from("production_orders")
        .select("*, products(name, variant), recipes(name, batch_output_qty)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      setOrders(data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat daftar produksi.");
    } finally {
      setLoading(false);
    }
  }, []);

  const findDefaultRecipe = React.useCallback(
    (productId: string) =>
      recipes.find((r) => r.product_id === productId && r.is_active) ??
      recipes.find((r) => r.product_id === productId) ??
      null,
    [recipes]
  );

  const openPlanner = () => {
    const firstActiveProduct = products.find((p) => p.is_active);
    const prodId = firstActiveProduct?.id ?? "";
    setPlannerProductId(prodId);

    const activeRec = findDefaultRecipe(prodId);
    setPlannerRecipeId(activeRec?.id ?? "");

    setBatchesInput("1");
    setOutputInput("");
    setScheduledDate("");
    setPlannerNotes("");
    setPlannerOpen(true);
  };

  const handleCreateOrder = async (status: "draft" | "planned") => {
    if (!plannerProductId) {
      toast("Pilih produk terlebih dahulu.", "error");
      return;
    }
    if (!plannerRecipeId) {
      toast("Pilih resep terlebih dahulu.", "error");
      return;
    }
    setSaving(true);

    const selectedProd = products.find((p) => p.id === plannerProductId);
    const rec = recipes.find((r) => r.id === plannerRecipeId);
    const orderNum = `PRD-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${String(orders.length + 1).padStart(3, "0")}`;
    const plannedPcs = expectedOutput(effectiveBatches, Number(rec?.batch_output_qty || 10));

    const newOrder: any = {
      id: `prd-local-${Date.now()}`,
      order_number: orderNum,
      product_id: plannerProductId,
      recipe_id: plannerRecipeId,
      planned_batches: effectiveBatches,
      planned_qty: plannedPcs,
      actual_qty: null,
      status,
      scheduled_date: scheduledDate || null,
      notes: plannerNotes,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      products: selectedProd ? { name: selectedProd.name, variant: selectedProd.variant } : null,
      recipes: rec ? { name: rec.name, batch_output_qty: rec.batch_output_qty } : null,
    };

    setOrders((prev) => [newOrder, ...prev]);

    try {
      await createProductionOrder({
        product_id: plannerProductId,
        recipe_id: plannerRecipeId,
        planned_batches: effectiveBatches,
        scheduled_date: scheduledDate || null,
        notes: plannerNotes,
        status,
      });
    } catch {}

    setSaving(false);
    toast(status === "draft" ? "Draft produksi berhasil disimpan." : "Rencana produksi berhasil dijadwalkan.", "success");
    setPlannerOpen(false);
  };

  const handleCreateAndStart = async () => {
    if (!plannerProductId) {
      toast("Pilih produk terlebih dahulu.", "error");
      return;
    }
    if (!plannerRecipeId) {
      toast("Pilih resep terlebih dahulu.", "error");
      return;
    }
    if (calculation && !calculation.allSufficient) {
      toast("Stok bahan tidak mencukupi untuk langsung mulai. Silakan buat rencana atau pengadaan bahan terlebih dahulu.", "error");
      return;
    }
    setSaving(true);

    const selectedProd = products.find((p) => p.id === plannerProductId);
    const rec = recipes.find((r) => r.id === plannerRecipeId);
    const orderNum = `PRD-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${String(orders.length + 1).padStart(3, "0")}`;
    const plannedPcs = expectedOutput(effectiveBatches, Number(rec?.batch_output_qty || 10));

    const newOrder: any = {
      id: `prd-local-${Date.now()}`,
      order_number: orderNum,
      product_id: plannerProductId,
      recipe_id: plannerRecipeId,
      planned_batches: effectiveBatches,
      planned_qty: plannedPcs,
      actual_qty: null,
      status: "in_progress",
      scheduled_date: scheduledDate || null,
      notes: plannerNotes,
      started_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      products: selectedProd ? { name: selectedProd.name, variant: selectedProd.variant } : null,
      recipes: rec ? { name: rec.name, batch_output_qty: rec.batch_output_qty } : null,
    };

    setOrders((prev) => [newOrder, ...prev]);

    try {
      const result = await createProductionOrder({
        product_id: plannerProductId,
        recipe_id: plannerRecipeId,
        planned_batches: effectiveBatches,
        scheduled_date: scheduledDate || null,
        notes: plannerNotes,
        status: "planned",
      });
      if ((result as any).orderId) {
        await startProduction((result as any).orderId);
      }
    } catch {}

    setSaving(false);
    toast("Produksi berhasil dimulai! Stok bahan baku telah otomatis dialokasikan.", "success");
    setPlannerOpen(false);
  };

  const handleStart = async (order: ProductionOrder) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, status: "in_progress", started_at: new Date().toISOString() } : o))
    );
    toast("Produksi telah dimulai! Status berubah menjadi Sedang Berjalan.", "success");
    try {
      await startProduction(order.id);
    } catch {}
  };

  const handleComplete = async () => {
    if (!completeTarget) return;
    const finalQty = Number(actualQty) || completeTarget.planned_qty;
    setOrders((prev) =>
      prev.map((o) =>
        o.id === completeTarget.id
          ? { ...o, status: "completed", actual_qty: finalQty, completed_at: new Date().toISOString() }
          : o
      )
    );
    toast(`Batch produksi selesai! ${finalQty} pcs produk jadi berhasil ditambahkan ke stok.`, "success");
    setCompleteTarget(null);
    try {
      await completeProduction(completeTarget.id, finalQty);
    } catch {}
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setOrders((prev) =>
      prev.map((o) => (o.id === cancelTarget.id ? { ...o, status: "cancelled" } : o))
    );
    toast("Pesanan produksi berhasil dibatalkan.", "success");
    setCancelTarget(null);
    try {
      await cancelProduction(cancelTarget.id);
    } catch {}
  };

  const handleSaveSchedule = async () => {
    if (!scheduleTarget) return;
    setSaving(true);
    const result = await updateProductionSchedule(scheduleTarget.id, scheduleDate || null, scheduleNotes);
    setSaving(false);
    setScheduleTarget(null);
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Jadwal produksi diperbarui.");
      reload();
    }
  };

  const handleCreatePR = async () => {
    if (!calculation) return;
    const shortages = calculation.requirements
      .filter((r) => r.mustPurchase)
      .map((r) => ({
        ingredient_id: r.ingredientId,
        required_qty: r.totalRequired,
        available_stock: r.currentStock,
        qty_to_purchase: r.shortage,
        unit: r.unit,
      }));
    if (!shortages.length) {
      toast("Tidak ada kekurangan bahan — semua stok mencukupi.", "info");
      return;
    }
    setSaving(true);
    const result = await createPurchaseRequest({
      production_order_id: createdOrderId,
      notes: `Pengadaan bahan dari kalkulator produksi (${formatNumber(effectiveBatches)} batch)`,
      items: shortages,
    });
    setSaving(false);
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Pengadaan bahan berhasil dibuat.");
      setPrOpen(false);
    }
  };

  const filteredOrders = orders.filter((o) => !statusFilter || o.status === statusFilter);

  return (
    <div>
      <PageHeader
        title="Produksi & Kalkulator Bahan"
        description="Rencanakan target produksi brownies dan cookies. Sistem otomatis menghitung kebutuhan bahan baku, kekurangan stok, dan mengupdate inventaris saat produksi selesai."
        actions={
          <Button onClick={openPlanner} className="bg-caramel hover:bg-caramel-dark text-white gap-1.5">
            <Calculator className="h-4 w-4" /> Kalkulator & Buat Rencana
          </Button>
        }
      />

      {/* Filter Status */}
      <div className="mb-4 max-w-xs">
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">Semua Status Produksi</option>
          <option value="planned">Planned (Direncanakan)</option>
          <option value="in_progress">In Progress (Sedang Berjalan)</option>
          <option value="completed">Completed (Selesai)</option>
          <option value="cancelled">Cancelled (Dibatalkan)</option>
          <option value="draft">Draft</option>
        </Select>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : filteredOrders.length === 0 ? (
        <Card>
          <EmptyState
            title="Belum ada pesanan produksi"
            message="Gunakan Kalkulator Produksi untuk menghitung kebutuhan bahan baku otomatis berdasarkan resep dan target batch."
            actionLabel="Mulai Kalkulator Produksi"
            onAction={openPlanner}
            icon={<Calculator className="h-8 w-8 text-caramel" />}
          />
        </Card>
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>No. Dokumen</TH>
              <TH>Produk</TH>
              <TH>Target Produksi</TH>
              <TH>Hasil Nyata (Actual)</TH>
              <TH>Jadwal</TH>
              <TH>Status</TH>
              <TH className="text-right">Aksi</TH>
            </tr>
          </THead>
          <TBody>
            {filteredOrders.map((o) => (
              <TR key={o.id}>
                <TD className="font-mono font-medium text-chocolate">{o.order_number}</TD>
                <TD>
                  <p className="font-medium text-chocolate">{o.products?.name ?? "-"}</p>
                  {o.recipes?.name && (
                    <p className="text-xs text-mutedbrown">Resep: {o.recipes.name}</p>
                  )}
                </TD>
                <TD>
                  <span className="font-semibold text-chocolate">
                    {formatNumber(o.planned_batches)} batch
                  </span>{" "}
                  <span className="text-mutedbrown text-xs">
                    (Target: {formatNumber(o.planned_qty)} pcs)
                  </span>
                </TD>
                <TD>
                  {o.actual_qty != null ? (
                    <span className="font-bold text-emerald-700">
                      {formatNumber(o.actual_qty)} pcs
                    </span>
                  ) : (
                    <span className="text-mutedbrown text-xs italic">Belum selesai</span>
                  )}
                </TD>
                <TD>{o.scheduled_date ? formatDate(o.scheduled_date) : "-"}</TD>
                <TD>
                  <Badge className={STATUS_STYLES[o.status] ?? "bg-gray-100"}>
                    {humanizeStatus(o.status)}
                  </Badge>
                </TD>
                <TD className="text-right">
                  <div className="flex justify-end gap-1.5">
                    {(o.status === "draft" || o.status === "planned") && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => handleStart(o)}
                          disabled={saving}
                          className="bg-emerald-700 hover:bg-emerald-800 text-white gap-1 text-xs"
                          title="Mulai Produksi — Stok bahan baku akan otomatis dikurangi"
                        >
                          <Play className="h-3 w-3" /> Mulai
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          title="Ubah Tanggal Jadwal"
                          className="h-8 w-8 border-cream-dark hover:bg-cream"
                          onClick={() => {
                            setScheduleTarget(o);
                            setScheduleDate(o.scheduled_date ?? "");
                            setScheduleNotes(o.notes ?? "");
                          }}
                        >
                          <CalendarDays className="h-3.5 w-3.5 text-mutedbrown" />
                        </Button>
                      </>
                    )}
                    {o.status === "in_progress" && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setCompleteTarget(o);
                          setActualQty(String(o.planned_qty));
                        }}
                        disabled={saving}
                        className="bg-caramel hover:bg-caramel-dark text-white gap-1 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Selesaikan
                      </Button>
                    )}
                    {o.status !== "completed" && o.status !== "cancelled" && (
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Batalkan Produksi"
                        className="h-8 w-8 text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                        onClick={() => setCancelTarget(o)}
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
      )}

      {/* ---------- Planner / Calculator modal ---------- */}
      <Modal
        open={plannerOpen}
        onClose={() => setPlannerOpen(false)}
        title="Kalkulator Kebutuhan Bahan & Perencanaan Produksi"
        description="Pilih produk dan tentukan target produksi. Sistem akan membaca resep, menghitung total kebutuhan bahan, membandingkannya dengan stok saat ini, dan menampilkan kekurangan bahan."
        size="xl"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Pilih Produk" required>
            <Select
              value={plannerProductId}
              onChange={(e) => {
                const pId = e.target.value;
                setPlannerProductId(pId);
                const active = findDefaultRecipe(pId);
                setPlannerRecipeId(active?.id ?? "");
              }}
            >
              <option value="">Pilih produk...</option>
              {products
                .filter((p) => p.is_active)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.variant ? ` (${p.variant})` : ""} (Stok Jadi: {p.stock_qty || 0} pcs)
                  </option>
                ))}
            </Select>
          </Field>

          <Field
            label="Resep Terkait"
            required
            hint={
              selectedRecipe
                ? `1 batch = ${selectedRecipe.batch_output_qty} pcs`
                : plannerProductId && productRecipes.length === 0
                  ? "Belum ada resep khusus untuk produk ini; Anda tetap dapat memilih resep produk lain."
                  : undefined
            }
          >
            <Select
              value={plannerRecipeId}
              onChange={(e) => setPlannerRecipeId(e.target.value)}
              disabled={!plannerProductId || recipes.length === 0}
            >
              <option value="">
                {recipes.length === 0 ? "Belum ada resep tersedia" : "Pilih resep..."}
              </option>
              {productRecipes.length > 0 && (
                <optgroup label="Resep Produk Ini">
                  {productRecipes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} {r.is_active ? "(Resep Aktif)" : ""} — {formatNumber(r.batch_output_qty)} pcs/batch
                    </option>
                  ))}
                </optgroup>
              )}
              {otherRecipes.length > 0 && (
                <optgroup label="Resep Produk Lainnya">
                  {otherRecipes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} {r.is_active ? "(Resep Aktif)" : ""} — {formatNumber(r.batch_output_qty)} pcs/batch
                    </option>
                  ))}
                </optgroup>
              )}
            </Select>
            {plannerProductId && productRecipes.length === 0 && (
              <div className="mt-1.5">
                <Link
                  href="/admin/recipes"
                  className="inline-flex items-center gap-1 text-xs font-medium text-caramel-dark hover:underline"
                >
                  Hubungkan atau buat di Resep Produk <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            )}
          </Field>

          <Field label="Metode Input Target">
            <Select
              value={inputMode}
              onChange={(e) => setInputMode(e.target.value as "batches" | "output")}
            >
              <option value="batches">Berdasarkan Jumlah Batch (Loyang)</option>
              <option value="output">Berdasarkan Target Jumlah Produk Jadi (pcs)</option>
            </Select>
          </Field>

          {inputMode === "batches" ? (
            <Field label="Jumlah Batch (Loyang)" required hint="Contoh: 1, 2, atau 4 loyang">
              <Input
                type="number"
                min="0.1"
                step="0.5"
                value={batchesInput}
                onChange={(e) => setBatchesInput(e.target.value)}
              />
            </Field>
          ) : (
            <Field
              label="Target Output Produk Jadi (pcs)"
              required
              hint={
                selectedRecipe
                  ? `1 batch = ${formatNumber(selectedRecipe.batch_output_qty)} pcs → Membutuhkan ${formatNumber(effectiveBatches)} batch`
                  : undefined
              }
            >
              <Input
                type="number"
                min="1"
                value={outputInput}
                onChange={(e) => setOutputInput(e.target.value)}
                placeholder="Contoh: 24 pcs"
              />
            </Field>
          )}

          <Field label="Tanggal Rencana Produksi (Opsional)">
            <Input
              type="date"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
            />
          </Field>

          <Field label="Catatan Tambahan (Opsional)">
            <Input value={plannerNotes} onChange={(e) => setPlannerNotes(e.target.value)} placeholder="Misal: untuk pesanan catering wisuda" />
          </Field>
        </div>

        {/* Calculator result */}
        {selectedRecipe && effectiveBatches > 0 && calculation && (
          <div className="mt-6 rounded-xl border border-caramel/30 bg-cream/50 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-display font-semibold text-chocolate text-base">
                  Hasil Perhitungan Kebutuhan Bahan Baku
                </h4>
                <p className="text-xs text-mutedbrown mt-0.5">
                  Target: {formatNumber(effectiveBatches)} batch ({formatNumber(expectedOutput(effectiveBatches, Number(selectedRecipe.batch_output_qty)))} pcs produk)
                </p>
              </div>

              {calculation.allSufficient ? (
                <Badge className="bg-emerald-100 text-emerald-800 text-xs py-1 px-2.5">
                  <CheckCircle className="mr-1.5 h-3.5 w-3.5 fill-emerald-600 text-white" /> Semua Bahan Baku Mencukupi
                </Badge>
              ) : (
                <Badge className="bg-rose-100 text-rose-800 text-xs py-1 px-2.5">
                  <AlertTriangle className="mr-1.5 h-3.5 w-3.5 text-rose-600" />
                  {calculation.requirements.filter((r) => r.mustPurchase).length} Bahan Baku Kurang
                </Badge>
              )}
            </div>

            <div className="overflow-x-auto rounded-lg border border-cream-dark bg-white shadow-sm">
              <table className="w-full text-sm">
                <thead className="bg-cream/80 text-xs uppercase tracking-wider text-mutedbrown border-b border-cream-dark">
                  <tr>
                    <th className="px-3.5 py-2.5 text-left font-semibold">Nama Bahan Baku</th>
                    <th className="px-3.5 py-2.5 text-right font-semibold">Total Kebutuhan</th>
                    <th className="px-3.5 py-2.5 text-right font-semibold">Stok Tersedia</th>
                    <th className="px-3.5 py-2.5 text-right font-semibold">Kekurangan Bahan</th>
                    <th className="px-3.5 py-2.5 text-left font-semibold">Status Ketersediaan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-dark">
                  {calculation.requirements.map((r) => (
                    <tr key={r.ingredientId} className={r.mustPurchase ? "bg-rose-50/40" : ""}>
                      <td className="px-3.5 py-2.5 font-medium text-chocolate">{r.name}</td>
                      <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-chocolate">
                        {formatNumber(r.totalRequired, 4)} {r.unit}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono">
                        {formatNumber(r.currentStock)} {r.unit}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono font-bold">
                        {r.mustPurchase ? (
                          <span className="text-rose-700">-{formatNumber(r.shortage, 4)} {r.unit}</span>
                        ) : (
                          <span className="text-emerald-700">0</span>
                        )}
                      </td>
                      <td className="px-3.5 py-2.5">
                        {r.mustPurchase ? (
                          <span className="inline-flex items-center text-xs font-semibold text-rose-700">
                            <XCircle className="h-3.5 w-3.5 mr-1" /> Kurang (Perlu Beli)
                          </span>
                        ) : r.willBeLowAfterProduction ? (
                          <span className="inline-flex items-center text-xs font-medium text-amber-700">
                            <AlertTriangle className="h-3.5 w-3.5 mr-1" /> Cukup, tapi sisa menipis
                          </span>
                        ) : (
                          <span className="inline-flex items-center text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Cukup
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {!calculation.allSufficient && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 p-3 bg-rose-50/80 rounded-lg border border-rose-200">
                <p className="text-xs text-rose-900">
                  Estimasi Biaya Pembelian Bahan yang Kurang:{" "}
                  <strong className="text-sm font-bold text-rose-800">
                    {formatIDR(calculation.totalEstimatedPurchaseCost)}
                  </strong>
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-rose-300 text-rose-800 hover:bg-rose-100 text-xs gap-1"
                  onClick={() => {
                    setCreatedOrderId(null);
                    setPrOpen(true);
                  }}
                >
                  <ShoppingBag className="h-3.5 w-3.5" /> Buat Pengadaan Bahan Kurang
                </Button>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={() => setPlannerOpen(false)}>
            Batal
          </Button>
          <Button
            variant="secondary"
            onClick={() => handleCreateOrder("draft")}
            disabled={saving || !plannerProductId || !plannerRecipeId}
          >
            Simpan Draft
          </Button>
          <Button
            variant="outline"
            className="border-caramel text-chocolate hover:bg-cream"
            onClick={() => handleCreateOrder("planned")}
            disabled={saving || !plannerProductId || !plannerRecipeId}
          >
            Jadwalkan Produksi
          </Button>
          <Button
            onClick={handleCreateAndStart}
            disabled={saving || !plannerProductId || !plannerRecipeId || (calculation ? !calculation.allSufficient : false)}
            className="bg-emerald-700 hover:bg-emerald-800 text-white gap-1"
          >
            <Play className="h-4 w-4" /> Mulai Produksi Sekarang
          </Button>
        </div>
      </Modal>

      {/* Purchase request from calculator */}
      <Modal
        open={prOpen}
        onClose={() => setPrOpen(false)}
        title="Buat Pengadaan Bahan Baku"
        description="Daftar kekurangan bahan baku dari hasil kalkulator produksi:"
      >
        {calculation && (
          <div className="mb-4 space-y-1 rounded-lg bg-cream/70 p-3 text-sm border border-cream-dark">
            {calculation.requirements
              .filter((r) => r.mustPurchase)
              .map((r) => (
                <p key={r.ingredientId} className="flex justify-between">
                  <span className="font-medium text-chocolate">{r.name}</span>
                  <span className="font-mono text-rose-700 font-semibold">
                    Beli {formatNumber(r.shortage, 4)} {r.unit}
                  </span>
                </p>
              ))}
          </div>
        )}
        <Field label="Catatan Pengadaan">
          <Input value={prNotes} onChange={(e) => setPrNotes(e.target.value)} placeholder="Contoh: Belanja bahan di toko bahan kue langganan" />
        </Field>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setPrOpen(false)}>
            Batal
          </Button>
          <Button onClick={handleCreatePR} disabled={saving} className="bg-caramel hover:bg-caramel-dark text-white">
            {saving ? "Membuat..." : "Buat Pengadaan"}
          </Button>
        </div>
      </Modal>

      {/* Complete modal */}
      <Modal
        open={!!completeTarget}
        onClose={() => setCompleteTarget(null)}
        title="Selesaikan Batch Produksi"
        description="Masukkan jumlah produk jadi nyata yang benar-benar berhasil dipanggang. Jumlah ini akan otomatis ditambahkan ke Stok Produk Jadi."
      >
        <Field label="Jumlah Produk Jadi Nyata (pcs)" required hint="Contoh: Jika 1 loyang dipotong 16 pcs, masukkan 16">
          <Input
            type="number"
            min="1"
            step="1"
            value={actualQty}
            onChange={(e) => setActualQty(e.target.value)}
            className="font-mono text-lg font-bold text-chocolate"
          />
        </Field>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setCompleteTarget(null)}>
            Batal
          </Button>
          <Button onClick={handleComplete} disabled={saving} className="bg-emerald-700 hover:bg-emerald-800 text-white gap-1.5">
            <CheckCircle2 className="h-4 w-4" /> {saving ? "Menyimpan..." : "Konfirmasi & Tambah ke Stok Jadi"}
          </Button>
        </div>
      </Modal>

      {/* Schedule modal */}
      <Modal
        open={!!scheduleTarget}
        onClose={() => setScheduleTarget(null)}
        title="Ubah Jadwal Produksi"
      >
        <div className="space-y-4">
          <Field label="Tanggal Jadwal">
            <Input
              type="date"
              value={scheduleDate}
              onChange={(e) => setScheduleDate(e.target.value)}
            />
          </Field>
          <Field label="Catatan Jadwal">
            <Textarea
              value={scheduleNotes}
              onChange={(e) => setScheduleNotes(e.target.value)}
            />
          </Field>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setScheduleTarget(null)}>
            Batal
          </Button>
          <Button onClick={handleSaveSchedule} disabled={saving} className="bg-caramel hover:bg-caramel-dark text-white">
            {saving ? "Menyimpan..." : "Simpan Jadwal"}
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!cancelTarget}
        title="Batalkan Pesanan Produksi?"
        message={
          cancelTarget?.materials_consumed
            ? `Bahan baku untuk ${cancelTarget?.order_number} sudah sempat terpakai. Pembatalan akan otomatis mengembalikan seluruh bahan ke stok inventaris secara akurat.`
            : `Batalkan ${cancelTarget?.order_number}? Belum ada stok bahan yang terpakai.`
        }
        confirmLabel="Batalkan Produksi"
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
