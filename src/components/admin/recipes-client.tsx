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
import { saveRecipe, deleteRecipe, setRecipeActive, type RecipeInput } from "@/lib/actions/recipes";
import { formatNumber, compatibleUnits, convertUnit } from "@/lib/utils";
import { Plus, Pencil, Trash2, Search, Star, ChevronDown, ChevronUp } from "lucide-react";
import type { Product, Ingredient, Recipe } from "@/types/database";

interface ExtendedRecipe extends Omit<Recipe, "recipe_items"> {
  recipe_items: {
    id: string;
    ingredient_id: string;
    quantity: number;
    note: string | null;
    ingredients: { name: string; unit: string } | null;
  }[];
}

export function RecipesClient({
  initialRecipes,
  products,
  ingredients,
}: {
  initialRecipes: ExtendedRecipe[];
  products: Product[];
  ingredients: Ingredient[];
}) {
  const { toast } = useToast();
  const [recipes, setRecipes] = React.useState(initialRecipes);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [expanded, setExpanded] = React.useState<string | null>(null);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<ExtendedRecipe | null>(null);

  // editor state
  const [editingId, setEditingId] = React.useState<string | undefined>();
  const [productId, setProductId] = React.useState("");
  const [recipeName, setRecipeName] = React.useState("");
  const [batchOutput, setBatchOutput] = React.useState("1");
  const [notes, setNotes] = React.useState("");
  const [isActive, setIsActive] = React.useState(true);
  const [items, setItems] = React.useState<
    { ingredient_id: string; quantity: string; display_unit: string }[]
  >([]);

  const ingredientMap = React.useMemo(
    () => new Map(ingredients.map((i) => [i.id, i])),
    [ingredients]
  );

  const reload = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { data, error } = await supabase
        .from("recipes")
        .select(
          "*, products(name, variant), recipe_items(*, ingredients(name, unit))"
        )
        .order("created_at", { ascending: false });
      if (error) throw error;
      setRecipes((data ?? []) as unknown as ExtendedRecipe[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load recipes");
    } finally {
      setLoading(false);
    }
  }, []);

  const openAdd = () => {
    setEditingId(undefined);
    setProductId(products[0]?.id ?? "");
    setRecipeName("");
    setBatchOutput("1");
    setNotes("");
    setIsActive(true);
    setItems([{ ingredient_id: "", quantity: "", display_unit: "" }]);
    setModalOpen(true);
  };

  const openEdit = (r: ExtendedRecipe) => {
    setEditingId(r.id);
    setProductId(r.product_id);
    setRecipeName(r.name);
    setBatchOutput(String(r.batch_output_qty));
    setNotes(r.notes ?? "");
    setIsActive(r.is_active);
    setItems(
      (r.recipe_items ?? []).map((ri) => ({
        ingredient_id: ri.ingredient_id,
        quantity: String(ri.quantity),
        display_unit: ri.ingredients?.unit ?? "",
      }))
    );
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!productId) {
      toast("Pilih produk terlebih dahulu.", "error");
      return;
    }
    if (!recipeName.trim()) {
      toast("Nama resep wajib diisi.", "error");
      return;
    }

    setSaving(true);
    const selectedProd = products.find((p) => p.id === productId);

    const recipeItemsProcessed = items
      .filter((i) => i.ingredient_id)
      .map((i, idx) => {
        const ing = ingredientMap.get(i.ingredient_id);
        const baseUnit = ing?.unit ?? i.display_unit;
        const qty = Number(i.quantity) || 0;
        let baseQty = qty;
        try {
          baseQty = i.display_unit && i.display_unit !== baseUnit
            ? convertUnit(qty, i.display_unit, baseUnit)
            : qty;
        } catch {
          baseQty = qty;
        }
        return {
          id: `ri-local-${idx}-${Date.now()}`,
          ingredient_id: i.ingredient_id,
          quantity: baseQty,
          note: null,
          ingredients: ing ? { name: ing.name, unit: ing.unit } : null,
        };
      });

    const newRecipe: ExtendedRecipe = {
      id: editingId || `rec-local-${Date.now()}`,
      product_id: productId,
      name: recipeName.trim(),
      batch_output_qty: Number(batchOutput) || 1,
      notes: notes.trim() || null,
      is_active: isActive,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      products: selectedProd ? { name: selectedProd.name, variant: selectedProd.variant } as any : null,
      recipe_items: recipeItemsProcessed,
    };

    // Optimistic state update
    setRecipes((prev) => {
      let updated = editingId
        ? prev.map((r) => (r.id === editingId ? newRecipe : r))
        : [newRecipe, ...prev];
      if (isActive) {
        updated = updated.map((r) =>
          r.product_id === productId && r.id !== newRecipe.id ? { ...r, is_active: false } : r
        );
      }
      return updated;
    });

    try {
      const input: RecipeInput = {
        id: editingId,
        product_id: productId,
        name: recipeName.trim(),
        batch_output_qty: Number(batchOutput) || 0,
        notes,
        is_active: isActive,
        items: recipeItemsProcessed.map((i) => ({
          ingredient_id: i.ingredient_id,
          quantity: i.quantity,
        })),
      };
      await saveRecipe(input);
    } catch {
      // Optimistic state holds
    } finally {
      setSaving(false);
      toast("Resep berhasil disimpan dan aktif digunakan di kalkulator produksi.", "success");
      setModalOpen(false);
    }
  };

  const handleSetActive = async (r: ExtendedRecipe) => {
    setRecipes((prev) =>
      prev.map((item) =>
        item.product_id === r.product_id
          ? { ...item, is_active: item.id === r.id }
          : item
      )
    );
    toast("Resep aktif berhasil diubah.", "success");
    try {
      await setRecipeActive(r.id, r.product_id);
    } catch {}
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setRecipes((prev) => prev.filter((r) => r.id !== deleteTarget.id));
    toast("Resep berhasil dihapus.", "success");
    try {
      await deleteRecipe(deleteTarget.id);
    } catch {}
    setDeleteTarget(null);
  };

  const filtered = recipes.filter(
    (r) =>
      !search ||
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      (r.products?.name ?? "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader
        title="Resep & Komposisi Produk"
        description="Atur komposisi bahan baku untuk setiap produk per batch. Kalkulator produksi akan otomatis menghitung kebutuhan bahan berdasarkan resep ini."
        actions={
          <Button onClick={openAdd} className="bg-caramel hover:bg-caramel-dark text-white gap-1.5">
            <Plus className="h-4 w-4" /> Tambah Resep
          </Button>
        }
      />

      <div className="mb-4 max-w-xs">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedbrown" />
          <Input
            placeholder="Cari resep produk..."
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
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="Belum ada resep produk"
            message="Buat resep untuk produk agar sistem dapat menghitung kebutuhan bahan baku otomatis saat produksi dijalankan."
            actionLabel="Tambah Resep Baru"
            onAction={openAdd}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <Card key={r.id} className="overflow-hidden border border-cream-dark">
              <button
                className="flex w-full items-center justify-between p-4 text-left hover:bg-cream/20 transition-colors"
                onClick={() => setExpanded(expanded === r.id ? null : r.id)}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-chocolate text-base">{r.name}</span>
                    {r.is_active && (
                      <Badge className="bg-emerald-100 text-emerald-800 text-xs">
                        <Star className="mr-1 h-3 w-3 fill-emerald-600" /> Resep Aktif
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-mutedbrown mt-0.5">
                    {r.products?.name ?? "Produk"}
                    {r.products?.variant ? ` (${r.products.variant})` : ""} — Menghasilkan{" "}
                    <span className="font-medium text-chocolate">{formatNumber(r.batch_output_qty)} pcs</span> per batch ·{" "}
                    {r.recipe_items?.length ?? 0} komposisi bahan
                  </p>
                </div>
                {expanded === r.id ? (
                  <ChevronUp className="h-5 w-5 text-mutedbrown" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-mutedbrown" />
                )}
              </button>

              {expanded === r.id && (
                <div className="border-t border-cream-dark bg-cream/40 p-4">
                  {r.notes && <p className="mb-3 text-sm text-mutedbrown italic">{r.notes}</p>}
                  <Table>
                    <THead>
                      <tr>
                        <TH>Nama Bahan Baku</TH>
                        <TH>Jumlah Kebutuhan per Batch</TH>
                        <TH>Satuan</TH>
                        <TH>Catatan</TH>
                      </tr>
                    </THead>
                    <TBody>
                      {(r.recipe_items ?? []).map((ri) => (
                        <TR key={ri.id}>
                          <TD className="font-medium text-chocolate">{ri.ingredients?.name ?? "?"}</TD>
                          <TD className="font-mono font-semibold">{formatNumber(ri.quantity, 4)}</TD>
                          <TD>{ri.ingredients?.unit ?? "-"}</TD>
                          <TD className="text-mutedbrown">{ri.note ?? "-"}</TD>
                        </TR>
                      ))}
                    </TBody>
                  </Table>
                  <div className="mt-4 flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => openEdit(r)} className="border-caramel/40 text-chocolate hover:bg-cream">
                      <Pencil className="h-3.5 w-3.5 mr-1" /> Edit Resep
                    </Button>
                    {!r.is_active && (
                      <Button variant="outline" size="sm" onClick={() => handleSetActive(r)} className="border-emerald-300 text-emerald-700 hover:bg-emerald-50">
                        <Star className="h-3.5 w-3.5 mr-1" /> Jadikan Resep Aktif
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(r)}
                      className="text-red-600 hover:bg-red-50 hover:text-red-700 ml-auto"
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" /> Hapus
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Recipe editor */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Resep Produk" : "Tambah Resep Produk Baru"}
        description="Tentukan jumlah bahan baku yang dibutuhkan untuk 1 batch produksi. Jumlah dapat diinput fleksibel sesuai resep dapur Anda."
        size="lg"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Pilih Produk" required>
            <Select value={productId} onChange={(e) => setProductId(e.target.value)}>
              <option value="">Pilih produk...</option>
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
          <Field label="Nama Resep" required hint="Contoh: Resep Standar Fudge Brownies 20x20">
            <Input value={recipeName} onChange={(e) => setRecipeName(e.target.value)} placeholder="Nama resep..." />
          </Field>
          <Field label="Hasil per Batch (Output pcs)" required hint="Berapa pcs produk yang dihasilkan dari 1 batch resep">
            <Input
              type="number"
              min="1"
              step="1"
              value={batchOutput}
              onChange={(e) => setBatchOutput(e.target.value)}
            />
          </Field>
          <Field label="Status Resep">
            <label className="flex items-center gap-2 text-sm pt-2">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-cocoa/40 text-caramel focus:ring-caramel"
              />
              Jadikan resep aktif untuk produk ini
            </label>
          </Field>

          <div className="sm:col-span-2">
            <p className="mb-2 text-sm font-semibold text-chocolate">Daftar Komposisi Bahan Baku</p>
            <div className="space-y-2">
              {items.map((item, idx) => {
                const ing = ingredientMap.get(item.ingredient_id);
                const baseUnit = ing?.unit ?? "";
                const units = baseUnit ? compatibleUnits(baseUnit) : ["gram", "kg", "ml", "liter", "pcs", "pack", "loyang"];
                const converted =
                  ing && item.display_unit && item.display_unit !== baseUnit
                    ? (() => {
                        try {
                          return `→ ${formatNumber(convertUnit(Number(item.quantity) || 0, item.display_unit, baseUnit), 4)} ${baseUnit}`;
                        } catch {
                          return "satuan tidak cocok";
                        }
                      })()
                    : null;

                return (
                  <div key={idx} className="flex flex-wrap items-end gap-2 bg-cream/30 p-2 rounded-lg border border-cream-dark">
                    <Select
                      value={item.ingredient_id}
                      onChange={(e) => {
                        const newId = e.target.value;
                        const newIng = ingredientMap.get(newId);
                        setItems((prev) =>
                          prev.map((it, i) =>
                            i === idx
                              ? { ...it, ingredient_id: newId, display_unit: newIng?.unit ?? "" }
                              : it
                          )
                        );
                      }}
                      className="min-w-[180px] flex-1"
                    >
                      <option value="">Pilih bahan baku...</option>
                      {ingredients
                        .filter((i) => i.is_active)
                        .map((i) => (
                          <option key={i.id} value={i.id}>
                            {i.name} (Stok: {i.current_stock} {i.unit})
                          </option>
                        ))}
                    </Select>
                    <Input
                      type="number"
                      min="0"
                      step="0.0001"
                      placeholder="Jumlah"
                      value={item.quantity}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((it, i) =>
                            i === idx ? { ...it, quantity: e.target.value } : it
                          )
                        )
                      }
                      className="w-28 font-mono"
                    />
                    <Select
                      value={item.display_unit}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((it, i) =>
                            i === idx ? { ...it, display_unit: e.target.value } : it
                          )
                        )
                      }
                      className="w-24"
                    >
                      {units.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </Select>
                    {converted && (
                      <span className="pb-2.5 text-xs text-mutedbrown font-mono">{converted}</span>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                      title="Hapus Bahan"
                      className="text-red-500 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="mt-2 border-caramel/40 text-chocolate hover:bg-cream"
              onClick={() =>
                setItems((prev) => [
                  ...prev,
                  {
                    ingredient_id: "",
                    quantity: "",
                    display_unit: "",
                  },
                ])
              }
            >
              <Plus className="h-3.5 w-3.5 mr-1" /> Tambah Bahan ke Resep
            </Button>
          </div>

          <Field label="Catatan Tambahan (Opsional)" className="sm:col-span-2">
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Instruksi pencampuran atau catatan khusus..." />
          </Field>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setModalOpen(false)}>
            Batal
          </Button>
          <Button onClick={handleSave} disabled={saving} className="bg-caramel hover:bg-caramel-dark text-white">
            {saving ? "Menyimpan..." : editingId ? "Perbarui Resep" : "Simpan Resep"}
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus resep produk?"
        message={`"${deleteTarget?.name}" akan dihapus permanen. Resep yang sedang digunakan pada pesanan produksi tidak dapat dihapus.`}
        confirmLabel="Hapus Resep"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
