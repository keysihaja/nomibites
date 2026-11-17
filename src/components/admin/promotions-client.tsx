"use client";

import * as React from "react";
import {
  Table, THead, TH, TBody, TR, TD,
  EmptyState, PageHeader,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input, Field, Textarea, Select } from "@/components/ui/input";
import { Badge, Modal, ConfirmDialog } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import {
  savePromotion,
  togglePromotion,
  deletePromotion,
  type PromotionInput,
} from "@/lib/actions/crm";
import { formatIDR, formatDate } from "@/lib/utils";
import { Plus, Tag, Trash2, Power, Pencil } from "lucide-react";
import type { Promotion } from "@/types/database";

interface PromotionsClientProps {
  initialPromotions: Promotion[];
}

export function PromotionsClient({ initialPromotions }: PromotionsClientProps) {
  const { toast } = useToast();
  const [promotions, setPromotions] = React.useState(initialPromotions);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);

  const [form, setForm] = React.useState<PromotionInput>({
    name: "",
    code: "",
    discount_type: "percentage",
    discount_value: 10,
    min_purchase: 0,
    bundle_description: "",
    start_date: "",
    end_date: "",
    is_active: true,
  });

  const [deleteTargetId, setDeleteTargetId] = React.useState<string | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      name: "",
      code: "",
      discount_type: "percentage",
      discount_value: 10,
      min_purchase: 0,
      bundle_description: "",
      start_date: "",
      end_date: "",
      is_active: true,
    });
    setModalOpen(true);
  };

  const openEdit = (p: Promotion) => {
    setEditingId(p.id);
    setForm({
      id: p.id,
      name: p.name,
      code: p.code,
      discount_type: p.discount_type,
      discount_value: Number(p.discount_value),
      min_purchase: Number(p.min_purchase),
      bundle_description: p.bundle_description || "",
      start_date: p.start_date || "",
      end_date: p.end_date || "",
      is_active: p.is_active,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await savePromotion({
      ...form,
      id: editingId || undefined,
    });
    setSaving(false);

    if (res.error) {
      toast({ title: "Gagal menyimpan promo", description: res.error, variant: "error" });
    } else {
      toast({ title: "Berhasil", description: res.success, variant: "success" });
      setModalOpen(false);
      window.location.reload();
    }
  };

  const handleToggle = async (id: string, currentStatus: boolean) => {
    const res = await togglePromotion(id, !currentStatus);
    if (res.error) {
      toast({ title: "Gagal mengubah status", description: res.error, variant: "error" });
    } else {
      toast({ title: "Status Promo Diperbarui", description: res.success, variant: "success" });
      window.location.reload();
    }
  };

  const handleDelete = async () => {
    if (!deleteTargetId) return;
    setDeleting(true);
    const res = await deletePromotion(deleteTargetId);
    setDeleting(false);
    setDeleteTargetId(null);

    if (res.error) {
      toast({ title: "Gagal menghapus", description: res.error, variant: "error" });
    } else {
      toast({ title: "Promo Dihapus", description: res.success, variant: "success" });
      window.location.reload();
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Promosi & Kupon Diskon"
        description="Kelola kode voucher diskon dan promosi bundling untuk pelanggan website."
        action={
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" /> Buat Promo Baru
          </Button>
        }
      />

      {promotions.length === 0 ? (
        <EmptyState
          title="Belum ada promosi"
          message="Buat kode diskon atau paket bundling brownies/cookies untuk menarik minat beli mahasiswa."
          actionLabel="Buat Promo"
          onAction={openAdd}
        />
      ) : (
        <Table>
          <THead>
            <TR>
              <TH>Nama Promo</TH>
              <TH>Kode Voucher</TH>
              <TH>Diskon</TH>
              <TH>Min. Belanja</TH>
              <TH>Periode Berlaku</TH>
              <TH>Status</TH>
              <TH className="text-right">Aksi</TH>
            </TR>
          </THead>
          <TBody>
            {promotions.map((p) => (
              <TR key={p.id}>
                <TD>
                  <p className="font-semibold text-chocolate">{p.name}</p>
                  {p.bundle_description && (
                    <p className="text-xs text-mutedbrown line-clamp-1">{p.bundle_description}</p>
                  )}
                </TD>
                <TD>
                  <span className="rounded-md border border-caramel/40 bg-cream px-2.5 py-1 font-mono text-xs font-bold text-chocolate">
                    {p.code}
                  </span>
                </TD>
                <TD className="font-semibold text-emerald-700">
                  {p.discount_type === "percentage"
                    ? `${p.discount_value}%`
                    : formatIDR(p.discount_value)}
                </TD>
                <TD className="text-mutedbrown">
                  {p.min_purchase > 0 ? formatIDR(p.min_purchase) : "Tanpa minimum"}
                </TD>
                <TD className="text-xs text-mutedbrown">
                  {p.start_date || p.end_date
                    ? `${p.start_date ? formatDate(p.start_date) : "Sekarang"} s/d ${p.end_date ? formatDate(p.end_date) : "Seterusnya"}`
                    : "Selalu aktif"}
                </TD>
                <TD>
                  <button
                    onClick={() => handleToggle(p.id, p.is_active)}
                    className="inline-flex items-center gap-1"
                    title="Klik untuk ubah status"
                  >
                    <Badge className={p.is_active ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-600"}>
                      <Power className="h-3 w-3 mr-1" />
                      {p.is_active ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </button>
                </TD>
                <TD className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(p)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-500 hover:bg-red-50"
                      onClick={() => setDeleteTargetId(p.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}

      {/* Promotion Form Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Promosi" : "Buat Promosi Baru"}
        description="Pelanggan dapat memasukkan kode kupon saat proses checkout pesanan."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Field label="Nama Promosi" required>
            <Input
              required
              placeholder="cth: Promo Ujian Akhir Mahasiswa FEB"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>

          <Field label="Kode Promo / Voucher" required hint="Gunakan huruf kapital tanpa spasi">
            <Input
              required
              placeholder="cth: FEBJOSS10"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Tipe Diskon">
              <Select
                value={form.discount_type}
                onChange={(e) =>
                  setForm({
                    ...form,
                    discount_type: e.target.value as "percentage" | "fixed",
                  })
                }
              >
                <option value="percentage">Persentase (%)</option>
                <option value="fixed">Nominal Tetap (Rp)</option>
              </Select>
            </Field>

            <Field label="Besar Diskon" required>
              <Input
                type="number"
                min="1"
                max={form.discount_type === "percentage" ? 100 : undefined}
                required
                value={form.discount_value}
                onChange={(e) => setForm({ ...form, discount_value: Number(e.target.value) })}
              />
            </Field>

            <Field label="Minimum Belanja (Rp)">
              <Input
                type="number"
                min="0"
                value={form.min_purchase}
                onChange={(e) => setForm({ ...form, min_purchase: Number(e.target.value) })}
              />
            </Field>

            <Field label="Deskripsi Bundling / Syarat">
              <Input
                placeholder="cth: Beli 2 box brownies oreo diskon 10%"
                value={form.bundle_description}
                onChange={(e) => setForm({ ...form, bundle_description: e.target.value })}
              />
            </Field>

            <Field label="Tanggal Mulai">
              <Input
                type="date"
                value={form.start_date || ""}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              />
            </Field>

            <Field label="Tanggal Berakhir">
              <Input
                type="date"
                value={form.end_date || ""}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
              />
            </Field>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan Promosi"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={handleDelete}
        title="Hapus Promosi?"
        description="Kupon ini akan dihapus permanen dan tidak dapat digunakan lagi."
        confirmLabel="Hapus"
        variant="destructive"
        loading={deleting}
      />
    </div>
  );
}
