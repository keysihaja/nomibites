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
  saveProduct, deactivateProduct, activateProduct, saveCategory,
  type ProductInput,
} from "@/lib/actions/products";
import { formatIDR } from "@/lib/utils";
import { Plus, Pencil, Trash2, RotateCcw, Search, Image as ImageIcon } from "lucide-react";
import type { Product, ProductCategory } from "@/types/database";

export function ProductsClient({
  initialProducts,
  categories,
}: {
  initialProducts: Product[];
  categories: ProductCategory[];
}) {
  const { toast } = useToast();
  const [products, setProducts] = React.useState(initialProducts);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Product | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = React.useState(false);
  const [newCategory, setNewCategory] = React.useState("");

  // form state
  const [form, setForm] = React.useState({
    name: "",
    category_id: "",
    variant: "",
    description: "",
    selling_price: "",
    min_stock: "0",
    is_available: false,
    image_url: "",
  });

  const reload = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { data, error } = await supabase
        .from("products")
        .select("*, product_categories(name)")
        .order("name");
      if (error) throw error;
      setProducts(data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load products");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (products === initialProducts) return;
  }, [products, initialProducts]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: "",
      category_id: categories[0]?.id ?? "",
      variant: "",
      description: "",
      selling_price: "",
      min_stock: "0",
      is_available: false,
      image_url: "",
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      category_id: p.category_id ?? "",
      variant: p.variant ?? "",
      description: p.description ?? "",
      selling_price: String(p.selling_price),
      min_stock: String(p.min_stock),
      is_available: p.is_available,
      image_url: p.image_url ?? "",
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    const input: ProductInput = {
      id: editing?.id,
      name: form.name,
      category_id: form.category_id || null,
      variant: form.variant,
      description: form.description,
      selling_price: Number(form.selling_price) || 0,
      min_stock: Number(form.min_stock) || 0,
      is_available: form.is_available,
      image_url: form.image_url.trim() || null,
    };
    const result = await saveProduct(input);
    setSaving(false);
    if (result.error) {
      toast(result.error, "error");
    } else {
      toast(result.success ?? "Saved.");
      setModalOpen(false);
      reload();
    }
  };

  const handleDeactivate = async () => {
    if (!deleteTarget) return;
    const result = await deactivateProduct(deleteTarget.id);
    setDeleteTarget(null);
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Deactivated.");
      reload();
    }
  };

  const handleActivate = async (p: Product) => {
    const result = await activateProduct(p.id);
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Activated.");
      reload();
    }
  };

  const handleAddCategory = async () => {
    if (!newCategory.trim()) return;
    const result = await saveCategory(newCategory);
    if (result.error) toast(result.error, "error");
    else {
      toast(result.success ?? "Added.");
      setNewCategory("");
      setCategoryModalOpen(false);
      // refresh categories via reload of page data
      window.location.reload();
    }
  };

  const filtered = products.filter((p) => {
    const matchesSearch =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.variant ?? "").toLowerCase().includes(search.toLowerCase());
    const matchesCategory =
      !categoryFilter || p.category_id === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div>
      <PageHeader
        title="Products"
        description="Manage your bakery products, prices and availability."
        actions={
          <>
            <Button variant="outline" onClick={() => setCategoryModalOpen(true)}>
              <Plus className="h-4 w-4" /> Category
            </Button>
            <Button onClick={openAdd}>
              <Plus className="h-4 w-4" /> Add Product
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedbrown" />
          <Input
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="w-48"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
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
            title="No products found"
            message={
              products.length === 0
                ? "Add your first product — for example Fudge Brownies Choco Chip."
                : "No products match your search or filter."
            }
            actionLabel={products.length === 0 ? "Add Product" : undefined}
            onAction={products.length === 0 ? openAdd : undefined}
          />
        </Card>
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>Product</TH>
              <TH>Category</TH>
              <TH>Price</TH>
              <TH>Stock</TH>
              <TH>Status</TH>
              <TH className="text-right">Actions</TH>
            </tr>
          </THead>
          <TBody>
            {filtered.map((p) => (
              <TR key={p.id}>
                <TD>
                  <div className="flex items-center gap-3">
                    {p.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.image_url}
                        alt={p.name}
                        className="h-10 w-10 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cream-dark text-caramel">
                        <ImageIcon className="h-5 w-5" />
                      </div>
                    )}
                    <div>
                      <p className="font-medium">{p.name}</p>
                      {p.variant && (
                        <p className="text-xs text-mutedbrown">{p.variant}</p>
                      )}
                    </div>
                  </div>
                </TD>
                <TD>{p.product_categories?.name ?? "-"}</TD>
                <TD>
                  {p.selling_price > 0 ? (
                    formatIDR(p.selling_price)
                  ) : (
                    <Badge className="bg-yellow-100 text-yellow-800">Price not set</Badge>
                  )}
                </TD>
                <TD>{p.stock_qty}</TD>
                <TD>
                  <div className="flex flex-col gap-1">
                    <Badge className={p.is_active ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-700"}>
                      {p.is_active ? "Active" : "Inactive"}
                    </Badge>
                    {p.is_active && (
                      <Badge className={p.is_available ? "bg-blue-100 text-blue-800" : "bg-yellow-100 text-yellow-800"}>
                        {p.is_available ? "Available" : "Unavailable"}
                      </Badge>
                    )}
                  </div>
                </TD>
                <TD className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(p)} title="Edit">
                      <Pencil className="h-4 w-4" />
                    </Button>
                    {p.is_active ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Deactivate"
                        onClick={() => setDeleteTarget(p)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Reactivate"
                        onClick={() => handleActivate(p)}
                      >
                        <RotateCcw className="h-4 w-4 text-green-600" />
                      </Button>
                    )}
                  </div>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}

      {/* Product form modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Product" : "Add Product"}
        size="lg"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Product Name" required className="sm:col-span-2">
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Fudge Brownies Choco Chip"
            />
          </Field>
          <Field label="Category">
            <Select
              value={form.category_id}
              onChange={(e) => setForm({ ...form, category_id: e.target.value })}
            >
              <option value="">Select category...</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Variant" hint="e.g. Choco Chip, Oreo, Original">
            <Input
              value={form.variant}
              onChange={(e) => setForm({ ...form, variant: e.target.value })}
            />
          </Field>
          <Field
            label="Selling Price (IDR)"
            hint="Set the real price — it stays 0 (not orderable) until you do"
          >
            <Input
              type="number"
              min="0"
              step="1"
              value={form.selling_price}
              onChange={(e) => setForm({ ...form, selling_price: e.target.value })}
              placeholder="0"
            />
          </Field>
          <Field label="Minimum Stock (pcs)">
            <Input
              type="number"
              min="0"
              value={form.min_stock}
              onChange={(e) => setForm({ ...form, min_stock: e.target.value })}
            />
          </Field>
          <Field label="Description" className="sm:col-span-2">
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Short description shown on the public catalog"
            />
          </Field>
          <Field
            label="Image URL"
            className="sm:col-span-2"
            hint="Paste a Supabase Storage image URL (product-images bucket) or any image URL"
          >
            <Input
              value={form.image_url}
              onChange={(e) => setForm({ ...form, image_url: e.target.value })}
              placeholder="https://..."
            />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.is_available}
              onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
              className="h-4 w-4 rounded border-cocoa/40"
            />
            Available for ordering on the website
          </label>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setModalOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : editing ? "Update Product" : "Add Product"}
          </Button>
        </div>
      </Modal>

      {/* Category modal */}
      <Modal
        open={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        title="Add Product Category"
      >
        <Field label="Category Name" required>
          <Input
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="e.g. Brownies, Cookies, Bread"
          />
        </Field>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setCategoryModalOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleAddCategory}>Add Category</Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Deactivate product?"
        message={`"${deleteTarget?.name}" will be deactivated and removed from the public catalog. All historical data (orders, recipes, production) is preserved. You can reactivate it later.`}
        confirmLabel="Deactivate"
        onConfirm={handleDeactivate}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
