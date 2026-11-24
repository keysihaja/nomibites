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

  const movementLabel =
    movementKind === "in" ? "Stock In" : movementKind === "out" ? "Stock Out" : "Stock Opname (counted stock)";

  return (
    <div>
      <PageHeader
        title="Bahan Baku"
        description="Kelola persediaan bahan baku bakery (tepung, gula, cokelat, butter, telur, dll.), pantau stok tersedia, batas minimum, dan lakukan mutasi stok."
        actions={
          <div className="flex gap-2">
            <Button onClick={openAdd} className="gap-2">
              <Plus className="h-4 w-4" /> Tambah Bahan Baku
            </Button>
          </div>
        }
      />

      {/* low stock alerts */}
      {lowStockIngredients.length > 0 && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 shadow-xs">
          <div className="flex items-center gap-2 text-amber-800">
            <AlertTriangle className="h-4.5 w-4.5 text-amber-600" />
            <p className="text-sm font-bold">Peringatan Bahan Menipis (Low Stock)</p>
          </div>
          <p className="mt-1 text-xs text-amber-900 leading-relaxed">
            Bahan berikut telah mencapai atau berada di bawah batas minimum:{" "}
            <strong>
              {lowStockIngredients
                .map((i) => `${i.name} (${formatNumber(i.current_stock)} ${i.unit} / min ${formatNumber(i.min_stock)} ${i.unit})`)
                .join(", ")}
            </strong>. Segera jadwalkan pengadaan atau pembelian di Toko Sri Rejeki Banyumanik.
          </p>
        </div>
      )}

      {/* search and summary */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedbrown" />
          <Input
            placeholder="Cari bahan baku (misal: Tepung, Cokelat, Butter)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 text-xs"
          />
        </div>
        <div className="text-xs text-mutedbrown">
          Total: <strong className="text-chocolate">{filteredIngredients.length}</strong> bahan terdaftar
        </div>
      </div>

      {loading ? (
        <LoadingState label="Memuat data bahan baku..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : filteredIngredients.length === 0 ? (
        <Card>
          <EmptyState
            title="Belum ada bahan baku"
            message="Tambahkan bahan baku yang digunakan untuk resep Bites Numi (seperti Tepung, Gula, Cokelat, Butter, Telur), lalu atur stok awal via Stock In."
            actionLabel="Tambah Bahan Baku Pertama"
            onAction={openAdd}
          />
        </Card>
      ) : (
        <Table>
          <THead>
            <TR>
              <TH>Nama Bahan Baku</TH>
              <TH>Kategori</TH>
              <TH>Stok Saat Ini</TH>
              <TH>Batas Minimum</TH>
              <TH>Harga Beli Satuan</TH>
              <TH>Status</TH>
              <TH className="text-right">Aksi & Mutasi</TH>
            </TR>
          </THead>
          <TBody>
            {filteredIngredients.map((i) => {
              const isLow = i.is_active && Number(i.current_stock) <= Number(i.min_stock);
              return (
                <TR key={i.id}>
                  <TD className="font-semibold text-chocolate text-sm">
                    {i.name}
                    {!i.is_active && (
                      <Badge className="ml-2 bg-gray-200 text-gray-600">Nonaktif</Badge>
                    )}
                  </TD>
                  <TD className="text-xs text-mutedbrown">{i.category || "Umum"}</TD>
                  <TD>
                    <span
                      className={
                        isLow
                          ? "font-display text-base font-bold text-amber-700"
                          : "font-display text-base font-bold text-chocolate"
                      }
                    >
                      {formatNumber(i.current_stock)}
                    </span>{" "}
                    <span className="text-xs text-mutedbrown">{i.unit}</span>
                  </TD>
                  <TD className="text-xs text-mutedbrown">
                    {formatNumber(i.min_stock)} {i.unit}
                  </TD>
                  <TD className="text-xs font-semibold text-chocolate">
                    {i.purchase_price > 0 ? `${formatIDR(i.purchase_price)} / ${i.unit}` : "-"}
                  </TD>
                  <TD>
                    {isLow ? (
                      <Badge className="bg-amber-100 text-amber-800">Low Stock</Badge>
                    ) : (
                      <Badge className="bg-emerald-100 text-emerald-800">Aman</Badge>
                    )}
                  </TD>
                  <TD className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 gap-1 px-2 text-xs text-emerald-700 hover:bg-emerald-50"
                        title="Tambah Stok (Stock In)"
                        onClick={() => {
                          setMovementTarget({ id: i.id, name: i.name, current: i.current_stock });
                          setMovementKind("in");
                          setMovementQty("");
                          setMovementNotes("");
                        }}
                      >
                        <ArrowDownToLine className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="hidden sm:inline">Masuk</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 gap-1 px-2 text-xs text-amber-700 hover:bg-amber-50"
                        title="Penyesuaian / Stock Opname"
                        onClick={() => {
                          setMovementTarget({ id: i.id, name: i.name, current: i.current_stock });
                          setMovementKind("adjustment");
                          setMovementQty(String(i.current_stock));
                          setMovementNotes("");
                        }}
                      >
                        <Scale className="h-3.5 w-3.5 text-amber-600" />
                        <span className="hidden sm:inline">Opname</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-mutedbrown hover:text-chocolate"
                        title="Riwayat Mutasi Bahan Ini"
                        onClick={() => openHistory("raw_material", i.id, i.name)}
                      >
                        <History className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-mutedbrown hover:text-chocolate"
                        title="Edit Bahan"
                        onClick={() => openEdit(i)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      {i.is_active && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-red-500 hover:bg-red-50"
                          title="Nonaktifkan Bahan"
                          onClick={() => setDeleteTarget(i)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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
            Batal
          </Button>
          <Button
            onClick={handleMovement}
            className="bg-caramel hover:bg-caramel-dark text-white"
          >
            Simpan Mutasi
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
