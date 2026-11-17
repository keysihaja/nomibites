"use client";

import * as React from "react";
import {
  Table, THead, TH, TBody, TR, TD,
  EmptyState, PageHeader,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input, Field, Textarea } from "@/components/ui/input";
import { Badge, Modal, ConfirmDialog } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import {
  saveSupplier,
  deactivateSupplier,
  activateSupplier,
  type SupplierInput,
} from "@/lib/actions/procurement";
import { formatDate } from "@/lib/utils";
import { Plus, Pencil, Building2, Phone, MapPin, Trash2, RotateCcw } from "lucide-react";
import type { Supplier } from "@/types/database";

interface SuppliersClientProps {
  initialSuppliers: Supplier[];
}

export function SuppliersClient({ initialSuppliers }: SuppliersClientProps) {
  const { toast } = useToast();
  const [suppliers, setSuppliers] = React.useState(initialSuppliers);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);

  const [form, setForm] = React.useState<SupplierInput>({
    name: "",
    contact_person: "",
    phone: "",
    address: "",
    category: "",
    notes: "",
  });

  const [deactivateTarget, setDeactivateTarget] = React.useState<Supplier | null>(null);
  const [deactivating, setDeactivating] = React.useState(false);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      name: "",
      contact_person: "",
      phone: "",
      address: "",
      category: "Toko Bahan Kue",
      notes: "",
    });
    setModalOpen(true);
  };

  const openEdit = (s: Supplier) => {
    setEditingId(s.id);
    setForm({
      id: s.id,
      name: s.name,
      contact_person: s.contact_person || "",
      phone: s.phone || "",
      address: s.address || "",
      category: s.category || "",
      notes: s.notes || "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await saveSupplier({
      ...form,
      id: editingId || undefined,
    });
    setSaving(false);

    if (res.error) {
      toast({ title: "Gagal menyimpan supplier", description: res.error, variant: "error" });
    } else {
      toast({ title: "Berhasil", description: res.success, variant: "success" });
      setModalOpen(false);
      window.location.reload();
    }
  };

  const handleDeactivate = async () => {
    if (!deactivateTarget) return;
    setDeactivating(true);
    const res = await deactivateSupplier(deactivateTarget.id);
    setDeactivating(false);
    setDeactivateTarget(null);

    if (res.error) {
      toast({ title: "Gagal menonaktifkan", description: res.error, variant: "error" });
    } else {
      toast({ title: "Supplier Dinonaktifkan", description: res.success, variant: "success" });
      window.location.reload();
    }
  };

  const handleReactivate = async (id: string) => {
    const res = await activateSupplier(id);
    if (res.error) {
      toast({ title: "Gagal", description: res.error, variant: "error" });
    } else {
      toast({ title: "Supplier Diaktifkan Kembali", description: res.success, variant: "success" });
      window.location.reload();
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Supplier & Pemasok Bahan"
        description="Kelola toko dan pemasok tempat membeli bahan baku (misal Toko Sri Rejeki Banyumanik, dsb)."
        action={
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" /> Tambah Supplier
          </Button>
        }
      />

      {suppliers.length === 0 ? (
        <EmptyState
          title="Belum ada data supplier"
          message="Daftarkan supplier atau toko bahan kue tempat Anda membeli tepung, gula, mentega, dll."
          actionLabel="Tambah Supplier"
          onAction={openAdd}
        />
      ) : (
        <Table>
          <THead>
            <TR>
              <TH>Nama Supplier</TH>
              <TH>Kontak & Telepon</TH>
              <TH>Alamat</TH>
              <TH>Kategori</TH>
              <TH>Status</TH>
              <TH className="text-right">Aksi</TH>
            </TR>
          </THead>
          <TBody>
            {suppliers.map((s) => (
              <TR key={s.id} className={!s.is_active ? "opacity-60 bg-cream/20" : ""}>
                <TD>
                  <p className="font-semibold text-chocolate">{s.name}</p>
                  {s.notes && <p className="text-xs text-mutedbrown line-clamp-1">{s.notes}</p>}
                </TD>
                <TD>
                  <p className="text-charcoal font-medium">{s.contact_person || "-"}</p>
                  {s.phone && (
                    <p className="text-xs text-mutedbrown flex items-center gap-1">
                      <Phone className="h-3 w-3" /> {s.phone}
                    </p>
                  )}
                </TD>
                <TD>
                  {s.address ? (
                    <p className="text-xs text-charcoal flex items-start gap-1 max-w-xs">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-caramel mt-0.5" /> {s.address}
                    </p>
                  ) : (
                    <span className="text-xs text-mutedbrown">-</span>
                  )}
                </TD>
                <TD>
                  <span className="rounded-md bg-cream-dark/60 px-2 py-1 text-xs text-charcoal font-medium">
                    {s.category || "Umum"}
                  </span>
                </TD>
                <TD>
                  {s.is_active ? (
                    <Badge className="bg-emerald-100 text-emerald-800">Aktif</Badge>
                  ) : (
                    <Badge className="bg-gray-100 text-gray-600">Nonaktif</Badge>
                  )}
                </TD>
                <TD className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(s)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    {s.is_active ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:bg-red-50"
                        onClick={() => setDeactivateTarget(s)}
                        title="Nonaktifkan supplier"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-emerald-600 hover:bg-emerald-50"
                        onClick={() => handleReactivate(s.id)}
                        title="Aktifkan kembali"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}

      {/* Supplier Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Supplier" : "Tambah Supplier Baru"}
        description="Informasi kontak pemasok bahan baku bakery Bites Numi."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Field label="Nama Toko / Supplier" required>
            <Input
              required
              placeholder="cth: Toko Sri Rejeki Banyumanik"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Kontak Person (Nama PIC)">
              <Input
                placeholder="cth: Bu Sri"
                value={form.contact_person}
                onChange={(e) => setForm({ ...form, contact_person: e.target.value })}
              />
            </Field>

            <Field label="Nomor Telepon / WhatsApp">
              <Input
                placeholder="08xx-xxxx-xxxx"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </Field>
          </div>

          <Field label="Kategori Supplier">
            <Input
              placeholder="cth: Toko Bahan Kue, Grosir Telur, Kemasan"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </Field>

          <Field label="Alamat Toko / Gudang">
            <Textarea
              placeholder="Alamat lengkap supplier..."
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </Field>

          <Field label="Catatan Tambahan">
            <Input
              placeholder="cth: Buka jam 08.00-17.00, bisa pesan via WA terlebih dahulu"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan Supplier"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Deactivate confirmation */}
      <ConfirmDialog
        open={!!deactivateTarget}
        onClose={() => setDeactivateTarget(null)}
        onConfirm={handleDeactivate}
        title="Nonaktifkan Supplier?"
        description={`Supplier ${deactivateTarget?.name} akan dinonaktifkan. Seluruh histori pembelian sebelumnya tetap tersimpan rapi.`}
        confirmLabel="Nonaktifkan"
        variant="destructive"
        loading={deactivating}
      />
    </div>
  );
}
