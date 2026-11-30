"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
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
import {
  Plus, Pencil, Trash2, RotateCcw, Search, Image as ImageIcon, AlertTriangle,
} from "lucide-react";
import type { Product, ProductCategory } from "@/types/database";

interface ProductsClientProps {
  initialProducts: Product[];
  categories: ProductCategory[];
  source: "database" | "fallback";
}

const EMPTY_FORM = {
  name: "",
  category_id: "",
  variant: "",
  description: "",
  selling_price: "",
  stock_qty: "0",
  min_stock: "0",
  is_available: false,
  image_url: "",
};

export function ProductsClient({
  initialProducts,
  categories,
  source,
}: ProductsClientProps) {
  const router = useRouter();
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

  const [form, setForm] = React.useState(EMPTY_FORM);

  React.useEffect(() => {
    setProducts(initialProducts);
  }, [initialProducts]);

  const refresh = () => {
    setLoading(true);
    router.refresh();
    // router.refresh is not awaitable; the loading hint disappears quickly.
    window.setTimeout(() => setLoading(false), 600);
  };

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      category_id: categories[0]?.id ?? "",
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
      stock_qty: String(p.stock_qty),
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
      stock_qty: Number(form.stock_qty) || 0,
      min_stock: Number(form.min_stock) || 0,
      is_available: form.is_available,
      image_url: form.image_url.trim() || null,
    };
    const result = await saveProduct(input);
    setSaving(false);
    if (result.error) {
      toast({ title: "Gagal menyimpan", description: result.error, variant: "error" });
    } else {
      toast({ title: "Berhasil", description: result.success ?? "Menu disimpan." });
      setModalOpen(false);
      refresh();
    }
  };

  const handleDeactivate = async () => {
    if (!deleteTarget) return;
    const result = await deactivateProduct(deleteTarget.id);
    setDeleteTarget(null);
    if (result.error) {
      toast({ title: "Gagal", description: result.error, variant: "error" });
    } else {
      toast({ title: "Berhasil", description: result.success ?? "Menu dinonaktifkan." });
      refresh();
    }
  };

  const handleActivate = async (p: Product) => {
    const result = await activateProduct(p.id);
    if (result.error) {
      toast({ title: "Gagal", description: result.error, variant: "error" });
    } else {
      toast({ title: "Berhasil", description: result.success ?? "Menu diaktifkan." });
      refresh();
    }
  };

  const handleAddCategory = async () => {
    if (!newCategory.trim()) return;
    const result = await saveCategory(newCategory);
    if (result.error) {
      toast({ title: "Gagal", description: result.error, variant: "error" });
    } else {
      toast({ title: "Berhasil", description: result.success ?? "Kategori ditambahkan." });
      setNewCategory("");
      setCategoryModalOpen(false);
      router.refresh();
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
        title="Menu Satuan"
        description="Kelola menu Nomibites. Perubahan di sini langsung tampil di halaman katalog dan beranda."
        actions={
          <>
            <Button variant="outline" onClick={() => setCategoryModalOpen(true)}>
              <Plus className="h-4 w-4" /> Kategori
            </Button>
            <Button onClick={openAdd}>
              <Plus className="h-4 w-4" /> Tambah Menu
            </Button>
          </>
        }
      />

      {source === "fallback" && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
          <span>
            Database menu belum terhubung, jadi yang tampil adalah menu contoh.
            Hubungkan <code className="font-mono">DATABASE_URL</code> agar menu
            bisa disimpan permanen.
          </span>
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedbrown" />
          <Input
            placeholder="Cari menu..."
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
          <option value="">Semua Kategori</option>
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
        <ErrorState message={error} onRetry={refresh} />
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="Belum ada menu"
            message={
              products.length === 0
                ? "Tambahkan menu pertama, misalnya Fudge Brownies Choco Chip."
                : "Tidak ada menu yang cocok dengan pencarian atau filter."
            }
            actionLabel={products.length === 0 ? "Tambah Menu" : undefined}
            onAction={products.length === 0 ? openAdd : undefined}
          />
        </Card>
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>Menu</TH>
              <TH>Kategori</TH>
              <TH>Harga</TH>
              <TH>Stok</TH>
              <TH>Status</TH>
              <TH className="text-right">Aksi</TH>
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
                    <Badge className="bg-yellow-100 text-yellow-800">
                      Harga menyusul
                    </Badge>
                  )}
                </TD>
                <TD>{p.stock_qty}</TD>
                <TD>
                  <div className="flex flex-col gap-1">
                    <Badge className={p.is_active ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-700"}>
                      {p.is_active ? "Aktif" : "Nonaktif"}
                    </Badge>
                    {p.is_active && (
                      <Badge className={p.is_available ? "bg-blue-100 text-blue-800" : "bg-yellow-100 text-yellow-800"}>
                        {p.is_available ? "Tersedia" : "Kosong"}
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
                        title="Nonaktifkan"
                        onClick={() => setDeleteTarget(p)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Aktifkan"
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
        title={editing ? "Edit Menu" : "Tambah Menu"}
        size="lg"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama Menu" required className="sm:col-span-2">
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="cth: Fudge Brownies Choco Chip"
            />
          </Field>
          <Field label="Kategori">
            <Select
              value={form.category_id}
              onChange={(e) => setForm({ ...form, category_id: e.target.value })}
            >
              <option value="">Pilih kategori...</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Varian" hint="cth: Choco Chip, Oreo, Classic">
            <Input
              value={form.variant}
              onChange={(e) => setForm({ ...form, variant: e.target.value })}
            />
          </Field>
          <Field
            label="Harga Satuan (Rp)"
            hint="Isi 0 jika harga masih dalam perhitungan (katalog menampilkan 'Harga menyusul')"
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
          <Field label="Stok Tersedia (pcs)">
            <Input
              type="number"
              min="0"
              value={form.stock_qty}
              onChange={(e) => setForm({ ...form, stock_qty: e.target.value })}
            />
          </Field>
          <Field label="Stok Minimum (pcs)">
            <Input
              type="number"
              min="0"
              value={form.min_stock}
              onChange={(e) => setForm({ ...form, min_stock: e.target.value })}
            />
          </Field>
          <Field label="Deskripsi" className="sm:col-span-2">
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Deskripsi singkat yang tampil di katalog"
            />
          </Field>
          <Field
            label="URL Gambar"
            className="sm:col-span-2"
            hint="Opsional — tempel URL gambar produk"
          >
            <Input
              value={form.image_url}
              onChange={(e) => setForm({ ...form, image_url: e.target.value })}
              placeholder="https://..."
            />
          </Field>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input
              type="checkbox"
              checked={form.is_available}
              onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
              className="h-4 w-4 rounded border-cocoa/40"
            />
            Tersedia untuk dipesan di website
          </label>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setModalOpen(false)}>
            Batal
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Tambah Menu"}
          </Button>
        </div>
      </Modal>

      {/* Category modal */}
      <Modal
        open={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        title="Tambah Kategori Menu"
      >
        <Field label="Nama Kategori" required>
          <Input
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="cth: Brownies, Cookies"
          />
        </Field>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setCategoryModalOpen(false)}>
            Batal
          </Button>
          <Button onClick={handleAddCategory}>Tambah Kategori</Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Nonaktifkan menu?"
        message={`"${deleteTarget?.name}" akan dinonaktifkan dan hilang dari katalog publik. Data pesanan lama tetap tersimpan dan menu bisa diaktifkan kembali.`}
        confirmLabel="Nonaktifkan"
        onConfirm={handleDeactivate}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
