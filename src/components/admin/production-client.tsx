"use client";

import * as React from "react";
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
  CalendarDays, Pencil,
} from "lucide-react";
import type {
  Product, Ingredient, Recipe, ProductionOrder, ProductionConsumption,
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

  const ingredientMap = React.useMemo(
    () => new Map(ingredients.map((i) => [i.id, i])),
    [ingredients]
  );

  const productRecipes = React.useMemo(
    () => recipes.filter((r) => r.product_id === plannerProductId),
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
      setError(e instanceof Error ? e.message : "Failed to load production orders");
    } finally {
      setLoading(false);
    }
  }, []);

  const openPlanner = () => {
    setPlannerProductId("");
    setPlannerRecipeId("");
    setBatchesInput("1");
    setOutputInput("");
    setScheduledDate("");
    setPlannerNotes("");
    setPlannerOpen(true);
  };

  const handleCreateOrder = async (status: "draft" | "planned") => {
    if (!plannerProductId) {
      toast("Please select a product.", "error");
      return;
    }
    if (!plannerRecipeId) {
      toast("Please select a recipe.", "error");
      return;
    }
    setSaving(true);
    const result = await createProductionOrder({
      product_id: plannerProductId,
      recipe_id: plannerRecipeId,
      planned_batches: effectiveBatches,
      scheduled_date: scheduledDate || null,
      notes: plannerNotes,
      status,
    });
    setSaving(false);
    if (result.error) {
      toast(result.error, "error");
    } else {
      toast(result.success ?? "Created.");
      setPlannerOpen(false);
      reload();
    }
  };

  const handleStart = async (order: ProductionOrder) => {
    const result = await startProduction(order.id);
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Started.");
      reload();
    }
  };

  const handleComplete = async () => {
    if (!completeTarget) return;
    const result = await completeProduction(completeTarget.id, Number(actualQty) || 0);
    setCompleteTarget(null);
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Completed.");
      reload();
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    const result = await cancelProduction(cancelTarget.id);
    setCancelTarget(null);
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Cancelled.");
      reload();
    }
  };

  const handleSaveSchedule = async () => {
    if (!scheduleTarget) return;
    const result = await updateProductionSchedule(scheduleTarget.id, scheduleDate || null, scheduleNotes);
    setScheduleTarget(null);
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Updated.");
      reload();
    }
  };

  /**
   * Create a Purchase Request from the calculator's shortages.
   */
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
      toast("There are no shortages — no purchase needed.", "info");
      return;
    }
    const result = await createPurchaseRequest({
      production_order_id: createdOrderId,
      notes: `Replenishment from material calculator (${formatNumber(effectiveBatches)} batches)`,
      items: shortages,
    });
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Purchase request created.");
      setPrOpen(false);
    }
  };

  const filteredOrders = orders.filter((o) => !statusFilter || o.status === statusFilter);

  return (
    <div>
      <PageHeader
        title="Production Planning"
        description="Plan production, calculate material needs automatically, and track execution."
        actions={
          <Button onClick={openPlanner}>
            <Calculator className="h-4 w-4" /> Plan Production
          </Button>
        }
      />

      <div className="mb-4 max-w-xs">
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          {["draft", "planned", "in_progress", "completed", "cancelled"].map((s) => (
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
      ) : filteredOrders.length === 0 ? (
        <Card>
          <EmptyState
            title="No production orders yet"
            message="Use the planner to calculate material requirements for your next production run — for example, 2 loyangs of Fudge Brownies."
            actionLabel="Plan Production"
            onAction={openPlanner}
            icon={<Calculator className="h-8 w-8" />}
          />
        </Card>
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>Order</TH>
              <TH>Product</TH>
              <TH>Plan</TH>
              <TH>Actual</TH>
              <TH>Schedule</TH>
              <TH>Status</TH>
              <TH className="text-right">Actions</TH>
            </tr>
          </THead>
          <TBody>
            {filteredOrders.map((o) => (
              <TR key={o.id}>
                <TD className="font-medium">{o.order_number}</TD>
                <TD>
                  {o.products?.name ?? "-"}
                  {o.products?.variant ? ` (${o.products.variant})` : ""}
                  {o.recipes?.name && (
                    <p className="text-xs text-mutedbrown">{o.recipes.name}</p>
                  )}
                </TD>
                <TD>
                  {formatNumber(o.planned_batches)} batch × {formatNumber(o.recipes?.batch_output_qty ?? 0)} ={" "}
                  {formatNumber(o.planned_qty)} pcs
                </TD>
                <TD>{o.actual_qty != null ? `${formatNumber(o.actual_qty)} pcs` : "-"}</TD>
                <TD>{o.scheduled_date ? formatDate(o.scheduled_date) : "-"}</TD>
                <TD>
                  <Badge className={STATUS_STYLES[o.status] ?? "bg-gray-100"}>
                    {humanizeStatus(o.status)}
                  </Badge>
                </TD>
                <TD className="text-right">
                  <div className="flex justify-end gap-1">
                    {(o.status === "draft" || o.status === "planned") && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => handleStart(o)}
                          title="Start — consumes materials"
                        >
                          <Play className="h-3.5 w-3.5" /> Start
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Edit schedule"
                          onClick={() => {
                            setScheduleTarget(o);
                            setScheduleDate(o.scheduled_date ?? "");
                            setScheduleNotes(o.notes ?? "");
                          }}
                        >
                          <CalendarDays className="h-4 w-4" />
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
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                      </Button>
                    )}
                    {o.status !== "completed" && o.status !== "cancelled" && (
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Cancel — reverses consumed materials"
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

      {/* ---------- Planner / Calculator modal ---------- */}
      <Modal
        open={plannerOpen}
        onClose={() => setPlannerOpen(false)}
        title="Plan Production — Automatic Material Calculator"
        description="Select a product and set your target. The system reads the recipe (BOM), computes total ingredient needs, and compares them with current stock."
        size="xl"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Product" required>
            <Select
              value={plannerProductId}
              onChange={(e) => {
                setPlannerProductId(e.target.value);
                const active = recipes.find(
                  (r) => r.product_id === e.target.value && r.is_active
                );
                setPlannerRecipeId(active?.id ?? "");
              }}
            >
              <option value="">Select product...</option>
              {products
                .filter((p) => p.is_active)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.variant ? ` (${p.variant})` : ""}
                  </option>
                ))}
            </Select>
          </Field>
          <Field label="Recipe (BOM)" required>
            <Select
              value={plannerRecipeId}
              onChange={(e) => setPlannerRecipeId(e.target.value)}
              disabled={!plannerProductId}
            >
              <option value="">Select recipe...</option>
              {productRecipes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} {r.is_active ? "(active)" : ""} — {formatNumber(r.batch_output_qty)} pcs/batch
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Target input mode">
            <Select
              value={inputMode}
              onChange={(e) => setInputMode(e.target.value as "batches" | "output")}
            >
              <option value="batches">By number of batches (loyang)</option>
              <option value="output">By target output (pcs)</option>
            </Select>
          </Field>
          {inputMode === "batches" ? (
            <Field label="Number of Batches" required>
              <Input
                type="number"
                min="0"
                step="0.5"
                value={batchesInput}
                onChange={(e) => setBatchesInput(e.target.value)}
              />
            </Field>
          ) : (
            <Field
              label="Target Output (pcs)"
              required
              hint={
                selectedRecipe
                  ? `1 batch = ${formatNumber(selectedRecipe.batch_output_qty)} pcs → ${formatNumber(effectiveBatches)} batch(es) needed`
                  : undefined
              }
            >
              <Input
                type="number"
                min="0"
                value={outputInput}
                onChange={(e) => setOutputInput(e.target.value)}
              />
            </Field>
          )}
          <Field label="Scheduled Date">
            <Input
              type="date"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
            />
          </Field>
          <Field label="Notes">
            <Input value={plannerNotes} onChange={(e) => setPlannerNotes(e.target.value)} />
          </Field>
        </div>

        {/* Calculator result */}
        {selectedRecipe && effectiveBatches > 0 && calculation && (
          <div className="mt-6 rounded-xl border border-caramel/30 bg-cream/60 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display font-semibold text-chocolate">
                Material Requirements — {formatNumber(effectiveBatches)} batch(es), ≈{" "}
                {formatNumber(expectedOutput(effectiveBatches, Number(selectedRecipe.batch_output_qty)))} pcs
              </h4>
              {calculation.allSufficient ? (
                <Badge className="bg-green-100 text-green-800">
                  <CheckCircle className="mr-1 h-3 w-3" /> All materials sufficient
                </Badge>
              ) : (
                <Badge className="bg-yellow-100 text-yellow-800">
                  <AlertTriangle className="mr-1 h-3 w-3" />
                  {calculation.requirements.filter((r) => r.mustPurchase).length} material(s) must be purchased
                </Badge>
              )}
            </div>
            <div className="overflow-x-auto rounded-lg border border-caramel/20 bg-white">
              <table className="w-full text-sm">
                <thead className="bg-cream/70 text-xs uppercase text-mutedbrown">
                  <tr>
                    <th className="px-3 py-2 text-left">Ingredient</th>
                    <th className="px-3 py-2 text-right">Required</th>
                    <th className="px-3 py-2 text-right">In Stock</th>
                    <th className="px-3 py-2 text-right">Must Buy</th>
                    <th className="px-3 py-2 text-left">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-dark">
                  {calculation.requirements.map((r) => (
                    <tr key={r.ingredientId}>
                      <td className="px-3 py-2">{r.name}</td>
                      <td className="px-3 py-2 text-right">
                        {formatNumber(r.totalRequired, 4)} {r.unit}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {formatNumber(r.currentStock)} {r.unit}
                      </td>
                      <td className="px-3 py-2 text-right font-medium">
                        {r.mustPurchase ? `${formatNumber(r.shortage, 4)} ${r.unit}` : "0"}
                      </td>
                      <td className="px-3 py-2">
                        {r.mustPurchase ? (
                          <span className="text-red-600">Insufficient</span>
                        ) : r.willBeLowAfterProduction ? (
                          <span className="text-yellow-600">OK, but will be low after production</span>
                        ) : (
                          <span className="text-green-700">Sufficient</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!calculation.allSufficient && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-mutedbrown">
                  Estimated purchase cost for shortages:{" "}
                  <strong className="text-charcoal">
                    {formatIDR(calculation.totalEstimatedPurchaseCost)}
                  </strong>{" "}
                  (based on each ingredient&apos;s recorded purchase price)
                </p>
                <Button
                  variant="accent"
                  size="sm"
                  onClick={() => {
                    setCreatedOrderId(null);
                    setPrOpen(true);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" /> Create Purchase Request
                </Button>
              </div>
            )}
          </div>
        )}

        {selectedRecipe && effectiveBatches <= 0 && (
          <p className="mt-4 rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
            Enter a valid number of batches or target output to see the material calculation.
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setPlannerOpen(false)}>
            Cancel
          </Button>
          <Button variant="secondary" onClick={() => handleCreateOrder("draft")} disabled={saving}>
            Save as Draft
          </Button>
          <Button onClick={() => handleCreateOrder("planned")} disabled={saving}>
            {saving ? "Saving..." : "Plan Production"}
          </Button>
        </div>
      </Modal>

      {/* Purchase request from calculator */}
      <Modal
        open={prOpen}
        onClose={() => setPrOpen(false)}
        title="Create Purchase Request"
        description="Only the shortage quantities are included."
      >
        {calculation && (
          <div className="mb-4 space-y-1 rounded-lg bg-cream p-3 text-sm">
            {calculation.requirements
              .filter((r) => r.mustPurchase)
              .map((r) => (
                <p key={r.ingredientId}>
                  <strong>{r.name}</strong>: buy {formatNumber(r.shortage, 4)} {r.unit}
                </p>
              ))}
          </div>
        )}
        <Field label="Notes">
          <Input value={prNotes} onChange={(e) => setPrNotes(e.target.value)} />
        </Field>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setPrOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleCreatePR}>Create Request</Button>
        </div>
      </Modal>

      {/* Complete modal */}
      <Modal
        open={!!completeTarget}
        onClose={() => setCompleteTarget(null)}
        title="Complete Production"
        description="Enter the ACTUAL output. It will be added to finished-goods stock exactly once."
      >
        <Field label="Actual Output (pcs)" required>
          <Input
            type="number"
            min="0"
            step="1"
            value={actualQty}
            onChange={(e) => setActualQty(e.target.value)}
          />
        </Field>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setCompleteTarget(null)}>
            Cancel
          </Button>
          <Button onClick={handleComplete}>
            <CheckCircle2 className="h-4 w-4" /> Complete Production
          </Button>
        </div>
      </Modal>

      {/* Schedule modal */}
      <Modal
        open={!!scheduleTarget}
        onClose={() => setScheduleTarget(null)}
        title="Edit Production Schedule"
      >
        <div className="space-y-4">
          <Field label="Scheduled Date">
            <Input
              type="date"
              value={scheduleDate}
              onChange={(e) => setScheduleDate(e.target.value)}
            />
          </Field>
          <Field label="Notes">
            <Textarea
              value={scheduleNotes}
              onChange={(e) => setScheduleNotes(e.target.value)}
            />
          </Field>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setScheduleTarget(null)}>
            Cancel
          </Button>
          <Button onClick={handleSaveSchedule}>Save</Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!cancelTarget}
        title="Cancel production order?"
        message={
          cancelTarget?.materials_consumed
            ? `Materials were already consumed for ${cancelTarget?.order_number}. Cancelling will automatically return them to stock (recorded in movement history).`
            : `Cancel ${cancelTarget?.order_number}? No stock was consumed yet.`
        }
        confirmLabel="Cancel Production"
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
