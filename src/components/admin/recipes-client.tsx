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
    setSaving(true);
    const input: RecipeInput = {
      id: editingId,
      product_id: productId,
      name: recipeName,
      batch_output_qty: Number(batchOutput) || 0,
      notes,
      is_active: isActive,
      items: items
        .filter((i) => i.ingredient_id)
        .map((i) => {
          const baseUnit = ingredientMap.get(i.ingredient_id)?.unit ?? i.display_unit;
          const qty = Number(i.quantity) || 0;
          // convert display unit → ingredient base unit (validated conversion)
          let baseQty = qty;
          try {
            baseQty = i.display_unit && i.display_unit !== baseUnit
              ? convertUnit(qty, i.display_unit, baseUnit)
              : qty;
          } catch {
            baseQty = qty;
          }
          return { ingredient_id: i.ingredient_id, quantity: baseQty };
        }),
    };
    const result = await saveRecipe(input);
    setSaving(false);
    if (result.error) {
      toast(result.error, "error");
    } else {
      toast(result.success ?? "Saved.");
      setModalOpen(false);
      reload();
    }
  };

  const handleSetActive = async (r: ExtendedRecipe) => {
    const result = await setRecipeActive(r.id, r.product_id);
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Updated.");
      reload();
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const result = await deleteRecipe(deleteTarget.id);
    setDeleteTarget(null);
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Deleted.");
      reload();
    }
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
        title="Recipes & Bill of Materials"
        description="Define what goes into each product per batch. The material calculator uses this to compute ingredient needs automatically."
        actions={
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" /> Add Recipe
          </Button>
        }
      />

      <div className="mb-4 max-w-xs">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedbrown" />
          <Input
            placeholder="Search recipes..."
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
            title="No recipes yet"
            message="Create a recipe so the system can calculate ingredient needs per production batch. Add your ingredients in Inventory first."
            actionLabel="Add Recipe"
            onAction={openAdd}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <Card key={r.id} className="overflow-hidden">
              <button
                className="flex w-full items-center justify-between p-4 text-left"
                onClick={() => setExpanded(expanded === r.id ? null : r.id)}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-charcoal">{r.name}</span>
                    {r.is_active && (
                      <Badge className="bg-green-100 text-green-800">
                        <Star className="mr-1 h-3 w-3" /> Active version
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-mutedbrown">
                    {r.products?.name ?? "Unknown product"}
                    {r.products?.variant ? ` (${r.products.variant})` : ""} — yields{" "}
                    {formatNumber(r.batch_output_qty)} pcs/batch ·{" "}
                    {r.recipe_items?.length ?? 0} ingredients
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
                  {r.notes && <p className="mb-3 text-sm text-mutedbrown">{r.notes}</p>}
                  <Table>
                    <THead>
                      <tr>
                        <TH>Ingredient</TH>
                        <TH>Quantity per batch</TH>
                        <TH>Unit</TH>
                        <TH>Note</TH>
                      </tr>
                    </THead>
                    <TBody>
                      {(r.recipe_items ?? []).map((ri) => (
                        <TR key={ri.id}>
                          <TD>{ri.ingredients?.name ?? "?"}</TD>
                          <TD>{formatNumber(ri.quantity, 4)}</TD>
                          <TD>{ri.ingredients?.unit ?? "-"}</TD>
                          <TD className="text-mutedbrown">{ri.note ?? "-"}</TD>
                        </TR>
                      ))}
                    </TBody>
                  </Table>
                  <div className="mt-3 flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => openEdit(r)}>
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </Button>
                    {!r.is_active && (
                      <Button variant="outline" size="sm" onClick={() => handleSetActive(r)}>
                        <Star className="h-3.5 w-3.5" /> Set as active version
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(r)}
                      className="text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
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
        title={editingId ? "Edit Recipe" : "Add Recipe"}
        description="Quantities are stored in each ingredient's base unit (as defined in Inventory). You may enter them in kg/liter and the system converts automatically."
        size="lg"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Product" required>
            <Select value={productId} onChange={(e) => setProductId(e.target.value)}>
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
          <Field label="Recipe Name" required hint="e.g. Fudge Brownies — v1">
            <Input value={recipeName} onChange={(e) => setRecipeName(e.target.value)} />
          </Field>
          <Field label="Batch Output (pcs per batch)" required>
            <Input
              type="number"
              min="1"
              step="1"
              value={batchOutput}
              onChange={(e) => setBatchOutput(e.target.value)}
            />
          </Field>
          <Field label="Version status">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-cocoa/40"
              />
              Set as the active version for this product
            </label>
          </Field>

          <div className="sm:col-span-2">
            <p className="mb-2 text-sm font-medium">Ingredients (Bill of Materials)</p>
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
                          return "incompatible unit";
                        }
                      })()
                    : null;

                return (
                  <div key={idx} className="flex flex-wrap items-end gap-2">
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
                      <option value="">Select ingredient...</option>
                      {ingredients
                        .filter((i) => i.is_active)
                        .map((i) => (
                          <option key={i.id} value={i.id}>
                            {i.name} ({i.unit})
                          </option>
                        ))}
                    </Select>
                    <Input
                      type="number"
                      min="0"
                      step="0.0001"
                      placeholder="Qty"
                      value={item.quantity}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((it, i) =>
                            i === idx ? { ...it, quantity: e.target.value } : it
                          )
                        )
                      }
                      className="w-28"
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
                      <span className="pb-2.5 text-xs text-mutedbrown">{converted}</span>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                      title="Remove"
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                );
              })}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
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
              <Plus className="h-3.5 w-3.5" /> Add Ingredient
            </Button>
          </div>

          <Field label="Notes" className="sm:col-span-2">
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setModalOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : editingId ? "Update Recipe" : "Create Recipe"}
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete recipe?"
        message={`"${deleteTarget?.name}" will be permanently deleted. Recipes used by production orders cannot be deleted — deactivate them instead.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
