"use client";

import * as React from "react";
import {
  Table, THead, TH, TBody, TR, TD,
  LoadingState, EmptyState, ErrorState, PageHeader,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input, Select, Field } from "@/components/ui/input";
import { Badge, Modal, ConfirmDialog, Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import {
  saveIngredient, recordStockMovement, deactivateIngredient,
  recordProductStockMovement, type IngredientInput,
} from "@/lib/actions/inventory";
import { formatNumber, formatIDR, formatDate, formatDateTime, compatibleUnits, COMMON_UNITS, humanizeStatus } from "@/lib/utils";
import {
  Plus, Pencil, Search, ArrowDownToLine, ArrowUpFromLine, Scale,
  History, Boxes, CakeSlice, AlertTriangle, Trash2,
} from "lucide-react";
import type { Ingredient, Product, InventoryMovement } from "@/types/database";

type Tab = "raw" | "finished";

export function InventoryClient({
  initialIngredients,
  initialProducts,
}: {
  initialIngredients: Ingredient[];
  initialProducts: Product[];
}) {
  const { toast } = useToast();
  const [tab, setTab] = React.useState<Tab>("raw");
  const [ingredients, setIngredients] = React.useState(initialIngredients);
  const [products, setProducts] = React.useState(initialProducts);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Ingredient | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<Ingredient | null>(null);

  // stock movement modal
  const [movementTarget, setMovementTarget] = React.useState<{ id: string; name: string; current: number } | null>(null);
  const [movementKind, setMovementKind] = React.useState<"in" | "out" | "adjustment">("in");
  const [movementQty, setMovementQty] = React.useState("");
  const [movementNotes, setMovementNotes] = React.useState("");

  // history modal
  const [historyOpen, setHistoryOpen] = React.useState(false);
  const [historyTitle, setHistoryTitle] = React.useState("");
  const [history, setHistory] = React.useState<InventoryMovement[] | null>(null);
  const [historyLoading, setHistoryLoading] = React.useState(false);

  // form
  const [form, setForm] = React.useState({
    name: "",
    category: "",
    unit: "gram",
    min_stock: "0",
    purchase_price: "0",
    expiration_date: "",
  });

  const reload = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const [ingRes, prodRes] = await Promise.all([
        supabase.from("ingredients").select("*").order("name"),
        supabase.from("products").select("*, product_categories(name)").order("name"),
      ]);
      setIngredients(ingRes.data ?? []);
      setProducts(prodRes.data as unknown as Product[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load inventory");
    } finally {
      setLoading(false);
    }
  }, []);

  const lowStockIngredients = ingredients.filter(
    (i) => i.is_active && i.current_stock <= i.min_stock
  );
  const lowStockProducts = products.filter(
    (p) => p.is_active && p.stock_qty <= p.min_stock
  );

  const openAdd = () => {
    setEditing(null);
    setForm({ name: "", category: "", unit: "gram", min_stock: "0", purchase_price: "0", expiration_date: "" });
    setModalOpen(true);
  };

  const openEdit = (i: Ingredient) => {
    setEditing(i);
    setForm({
      name: i.name,
      category: i.category ?? "",
      unit: i.unit,
      min_stock: String(i.min_stock),
      purchase_price: String(i.purchase_price),
      expiration_date: i.expiration_date ?? "",
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    const input: IngredientInput = {
      id: editing?.id,
      name: form.name,
      category: form.category,
      unit: form.unit,
      min_stock: Number(form.min_stock) || 0,
      purchase_price: Number(form.purchase_price) || 0,
      expiration_date: form.expiration_date || null,
    };
    const result = await saveIngredient(input);
    setSaving(false);
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Saved.");
      setModalOpen(false);
      reload();
    }
  };

  const handleMovement = async () => {
    if (!movementTarget) return;
    const result = await recordStockMovement(
      movementTarget.id,
      movementKind,
      Number(movementQty) || 0,
      movementNotes
    );
    if (result.error) {
      toast(result.error, "error");
    } else {
      toast(result.success ?? "Recorded.");
      setMovementTarget(null);
      setMovementQty("");
      setMovementNotes("");
      reload();
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const result = await deactivateIngredient(deleteTarget.id);
    setDeleteTarget(null);
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Deactivated.");
      reload();
    }
  };

  const openProductMovement = (
    p: Product,
    kind: "in" | "out" | "adjustment"
  ) => {
    setMovementTarget({ id: p.id, name: p.name, current: p.stock_qty });
    setMovementKind(kind);
    setMovementQty("");
    setMovementNotes("");
  };

  const handleProductMovement = async () => {
    if (!movementTarget) return;
    const result = await recordProductStockMovement(
      movementTarget.id,
      movementKind,
      Number(movementQty) || 0,
      movementNotes
    );
    if (result.error) {
      toast(result.error, "error");
    } else {
      toast(result.success ?? "Recorded.");
      setMovementTarget(null);
      setMovementQty("");
      setMovementNotes("");
      reload();
    }
  };

  const openHistory = async (
    itemType: "raw_material" | "finished_goods",
    id: string,
    name: string
  ) => {
    setHistoryTitle(name);
    setHistory(null);
    setHistoryLoading(true);
    setHistoryOpen(true);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const column = itemType === "raw_material" ? "ingredient_id" : "product_id";
      const { data, error } = await supabase
        .from("inventory_movements")
        .select("*")
        .eq(column, id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      setHistory(data ?? []);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed to load history", "error");
      setHistoryOpen(false);
    } finally {
      setHistoryLoading(false);
    }
  };

  const filteredIngredients = ingredients.filter((i) =>
    !search || i.name.toLowerCase().includes(search.toLowerCase())
  );
  const filteredProducts = products.filter((p) =>
    !search || p.name.toLowerCase().includes(search.toLowerCase())
  );

  const movementLabel =
    movementKind === "in" ? "Stock In" : movementKind === "out" ? "Stock Out" : "Stock Opname (counted stock)";

  return (
    <div>
      <PageHeader
        title="Inventory"
        description="Raw materials and finished goods — every change is recorded in movement history."
        actions={
          tab === "raw" ? (
            <Button onClick={openAdd}>
              <Plus className="h-4 w-4" /> Add Ingredient
            </Button>
          ) : undefined
        }
      />

      {/* low stock alerts */}
      {(lowStockIngredients.length > 0 || lowStockProducts.length > 0) && (
        <div className="mb-4 rounded-xl border border-yellow-200 bg-yellow-50 p-4">
          <div className="flex items-center gap-2 text-yellow-800">
            <AlertTriangle className="h-4 w-4" />
            <p className="text-sm font-semibold">Low stock alerts</p>
          </div>
          <p className="mt-1 text-sm text-yellow-700">
            {lowStockIngredients.length > 0 && (
              <>
                Materials at/below minimum:{" "}
                {lowStockIngredients.map((i) => `${i.name} (${formatNumber(i.current_stock)} ${i.unit})`).join(", ")}.{" "}
              </>
            )}
            {lowStockProducts.length > 0 && (
              <>
                Products at/below minimum:{" "}
                {lowStockProducts.map((p) => `${p.name} (${formatNumber(p.stock_qty)} pcs)`).join(", ")}
              </>
            )}
          </p>
        </div>
      )}

      {/* tabs */}
      <div className="mb-4 flex gap-2">
        <Button
          variant={tab === "raw" ? "default" : "outline"}
          onClick={() => setTab("raw")}
        >
          <Boxes className="h-4 w-4" /> Raw Materials
        </Button>
        <Button
          variant={tab === "finished" ? "default" : "outline"}
          onClick={() => setTab("finished")}
        >
          <CakeSlice className="h-4 w-4" /> Finished Goods
        </Button>
      </div>

      <div className="mb-4 max-w-xs">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedbrown" />
          <Input
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : tab === "raw" ? (
        filteredIngredients.length === 0 ? (
          <Card>
            <EmptyState
              title="No ingredients yet"
              message="Add raw materials like Tepung, Gula, Cokelat, Butter, Telur — then set their real stock via Stock In."
              actionLabel="Add Ingredient"
              onAction={openAdd}
            />
          </Card>
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>Ingredient</TH>
                <TH>Category</TH>
                <TH>Current Stock</TH>
                <TH>Min Stock</TH>
                <TH>Purchase Price</TH>
                <TH>Expiry</TH>
                <TH className="text-right">Actions</TH>
              </tr>
            </THead>
            <TBody>
              {filteredIngredients.map((i) => (
                <TR key={i.id}>
                  <TD className="font-medium">
                    {i.name}
                    {!i.is_active && (
                      <Badge className="ml-2 bg-gray-200 text-gray-600">Inactive</Badge>
                    )}
                  </TD>
                  <TD>{i.category ?? "-"}</TD>
                  <TD>
                    <span
                      className={
                        i.is_active && i.current_stock <= i.min_stock
                          ? "font-semibold text-red-600"
                          : ""
                      }
                    >
                      {formatNumber(i.current_stock)} {i.unit}
                    </span>
                  </TD>
                  <TD>
                    {formatNumber(i.min_stock)} {i.unit}
                  </TD>
                  <TD>{formatIDR(i.purchase_price)}/{i.unit}</TD>
                  <TD>{i.expiration_date ? formatDate(i.expiration_date) : "-"}</TD>
                  <TD className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Stock In"
                        onClick={() => {
                          setMovementTarget({ id: i.id, name: i.name, current: i.current_stock });
                          setMovementKind("in");
                          setMovementQty("");
                          setMovementNotes("");
                        }}
                      >
                        <ArrowDownToLine className="h-4 w-4 text-green-600" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Stock Out"
                        onClick={() => {
                          setMovementTarget({ id: i.id, name: i.name, current: i.current_stock });
                          setMovementKind("out");
                          setMovementQty("");
                          setMovementNotes("");
                        }}
                      >
                        <ArrowUpFromLine className="h-4 w-4 text-red-500" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Stock Opname"
                        onClick={() => {
                          setMovementTarget({ id: i.id, name: i.name, current: i.current_stock });
                          setMovementKind("adjustment");
                          setMovementQty(String(i.current_stock));
                          setMovementNotes("");
                        }}
                      >
                        <Scale className="h-4 w-4 text-blue-600" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Movement history"
                        onClick={() => openHistory("raw_material", i.id, i.name)}
                      >
                        <History className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" title="Edit" onClick={() => openEdit(i)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      {i.is_active && (
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Deactivate"
                          onClick={() => setDeleteTarget(i)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      )}
                    </div>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )
      ) : filteredProducts.length === 0 ? (
        <Card>
          <EmptyState title="No products" message="Add products in the Products module first." />
        </Card>
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>Product</TH>
              <TH>Current Stock</TH>
              <TH>Min Stock</TH>
              <TH>Availability</TH>
              <TH className="text-right">Actions</TH>
            </tr>
          </THead>
          <TBody>
            {filteredProducts.map((p) => (
              <TR key={p.id}>
                <TD className="font-medium">
                  {p.name}
                  {p.variant ? ` (${p.variant})` : ""}
                  {!p.is_active && (
                    <Badge className="ml-2 bg-gray-200 text-gray-600">Inactive</Badge>
                  )}
                </TD>
                <TD>
                  <span className={p.stock_qty <= p.min_stock ? "font-semibold text-red-600" : ""}>
                    {formatNumber(p.stock_qty)} pcs
                  </span>
                </TD>
                <TD>{formatNumber(p.min_stock)} pcs</TD>
                <TD>
                  <Badge className={p.is_available ? "bg-green-100 text-green-800" : "bg-gray-100"}>
                    {p.is_available ? "Available" : "Unavailable"}
                  </Badge>
                </TD>
                <TD className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Stock In"
                      onClick={() => openProductMovement(p, "in")}
                    >
                      <ArrowDownToLine className="h-4 w-4 text-green-600" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Stock Out"
                      onClick={() => openProductMovement(p, "out")}
                    >
                      <ArrowUpFromLine className="h-4 w-4 text-red-500" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Stock Opname"
                      onClick={() => openProductMovement(p, "adjustment")}
                    >
                      <Scale className="h-4 w-4 text-blue-600" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Movement history"
                      onClick={() => openHistory("finished_goods", p.id, p.name)}
                    >
                      <History className="h-4 w-4" />
                    </Button>
                  </div>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}

      {/* ingredient form */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Ingredient" : "Add Ingredient"}
        description="Choose the base unit carefully — all recipe quantities and stock use this unit."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Category" hint="e.g. Bahan Kering, Bahan Dingin">
            <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          </Field>
          <Field label="Base Unit" required>
            <Select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
              {COMMON_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={`Minimum Stock (${form.unit})`}>
            <Input
              type="number"
              min="0"
              value={form.min_stock}
              onChange={(e) => setForm({ ...form, min_stock: e.target.value })}
            />
          </Field>
          <Field label="Purchase Price per Unit (IDR)" hint="Used to estimate purchase costs in the calculator">
            <Input
              type="number"
              min="0"
              step="0.01"
              value={form.purchase_price}
              onChange={(e) => setForm({ ...form, purchase_price: e.target.value })}
            />
          </Field>
          <Field label="Expiration Date" hint="Optional">
            <Input
              type="date"
              value={form.expiration_date}
              onChange={(e) => setForm({ ...form, expiration_date: e.target.value })}
            />
          </Field>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setModalOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : editing ? "Update" : "Add Ingredient"}
          </Button>
        </div>
      </Modal>

      {/* stock movement modal */}
      <Modal
        open={!!movementTarget}
        onClose={() => setMovementTarget(null)}
        title={`${movementLabel} — ${movementTarget?.name ?? ""}`}
        description={
          movementKind === "adjustment"
            ? "Enter the counted (real) stock. The system records the difference as an adjustment."
            : `Current stock: ${formatNumber(movementTarget?.current ?? 0)}`
        }
      >
        <div className="space-y-4">
          <Field
            label={movementKind === "adjustment" ? "Counted Stock" : "Quantity"}
            required
          >
            <Input
              type="number"
              min="0"
              step="0.01"
              value={movementQty}
              onChange={(e) => setMovementQty(e.target.value)}
            />
          </Field>
          <Field label="Notes">
            <Input
              value={movementNotes}
              onChange={(e) => setMovementNotes(e.target.value)}
              placeholder="Reason / reference"
            />
          </Field>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setMovementTarget(null)}>
            Cancel
          </Button>
          <Button
            onClick={tab === "raw" ? handleMovement : handleProductMovement}
          >
            Record
          </Button>
        </div>
      </Modal>

      {/* movement history */}
      <Modal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title={`Movement History — ${historyTitle}`}
        size="lg"
      >
        {historyLoading ? (
          <LoadingState />
        ) : !history || history.length === 0 ? (
          <EmptyState title="No movements recorded yet" />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>Date</TH>
                <TH>Type</TH>
                <TH>Qty</TH>
                <TH>Reference</TH>
                <TH>Notes</TH>
              </tr>
            </THead>
            <TBody>
              {history.map((m) => (
                <TR key={m.id}>
                  <TD>{formatDateTime(m.created_at)}</TD>
                  <TD>
                    <Badge
                      className={
                        m.movement_type === "in"
                          ? "bg-green-100 text-green-800"
                          : m.movement_type === "out"
                            ? "bg-red-100 text-red-700"
                            : "bg-blue-100 text-blue-800"
                      }
                    >
                      {m.movement_type === "in" ? "+" : m.movement_type === "out" ? "−" : "="}
                      {humanizeStatus(m.movement_type)}
                    </Badge>
                  </TD>
                  <TD>{formatNumber(m.quantity)}</TD>
                  <TD>{humanizeStatus(m.reference_type)}</TD>
                  <TD className="text-mutedbrown">{m.notes ?? "-"}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Deactivate ingredient?"
        message={`"${deleteTarget?.name}" will be deactivated. It stays in historical recipes, movements and purchases. You can reactivate it later.`}
        confirmLabel="Deactivate"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
