"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Field, Textarea } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { saveSiteSettings } from "@/lib/actions/crm";
import { Save, Store, Phone, Instagram, MapPin, CreditCard } from "lucide-react";

interface SettingsClientProps {
  initialSettings: Record<string, string>;
}

export function SettingsClient({ initialSettings }: SettingsClientProps) {
  const { toast } = useToast();
  const [settings, setSettings] = React.useState({
    contact_whatsapp: initialSettings.contact_whatsapp || "",
    contact_instagram: initialSettings.contact_instagram || "",
    contact_email: initialSettings.contact_email || "",
    contact_address: initialSettings.contact_address || "",
    store_note: initialSettings.store_note || "",
    bank_name: initialSettings.bank_name || "",
    bank_account_number: initialSettings.bank_account_number || "",
    bank_account_holder: initialSettings.bank_account_holder || "",
  });
  const [saving, setSaving] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await saveSiteSettings(settings);
    setSaving(false);

    if (res.error) {
      toast({ title: "Gagal menyimpan", description: res.error, variant: "error" });
    } else {
      toast({ title: "Pengaturan Tersimpan", description: "Informasi bisnis telah diperbarui.", variant: "success" });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengaturan Bisnis & Informasi Kontak"
        description="Atur nomor kontak WhatsApp, Instagram, alamat pickup, dan rekening transfer pembayaran manual."
      />

      <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
        {/* Contact & Social */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Store className="h-5 w-5 text-caramel" /> Profil & Kontak Bites Numi
            </CardTitle>
            <CardDescription>
              Informasi ini akan ditampilkan kepada pelanggan di halaman Contact dan footer website.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Nomor WhatsApp Pemilik" hint="Contoh: 08123456789 (akan dihubungkan ke wa.me)">
                <Input
                  placeholder="0812xxxx"
                  value={settings.contact_whatsapp}
                  onChange={(e) => setSettings({ ...settings, contact_whatsapp: e.target.value })}
                />
              </Field>

              <Field label="Akun Instagram" hint="Contoh: bitesnumi (tanpa tanda @)">
                <Input
                  placeholder="bitesnumi"
                  value={settings.contact_instagram}
                  onChange={(e) => setSettings({ ...settings, contact_instagram: e.target.value })}
                />
              </Field>
            </div>

            <Field label="Alamat / Titik Pengambilan (Pickup)">
              <Textarea
                placeholder="Contoh: Tembalang / Dekat Kampus UNDIP Semarang..."
                value={settings.contact_address}
                onChange={(e) => setSettings({ ...settings, contact_address: e.target.value })}
              />
            </Field>

            <Field label="Catatan Tambahan untuk Pelanggan">
              <Input
                placeholder="Contoh: Pengiriman area Tembalang & Banyumanik. Tersedia juga di Kantin FEB UNDIP!"
                value={settings.store_note}
                onChange={(e) => setSettings({ ...settings, store_note: e.target.value })}
              />
            </Field>
          </CardContent>
        </Card>

        {/* Bank Transfer Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-caramel" /> Rekening Pembayaran Manual
            </CardTitle>
            <CardDescription>
              Detail rekening yang akan muncul di layar konfirmasi checkout pesanan customer.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Nama Bank / E-Wallet">
                <Input
                  placeholder="cth: BCA / Mandiri / GoPay"
                  value={settings.bank_name}
                  onChange={(e) => setSettings({ ...settings, bank_name: e.target.value })}
                />
              </Field>

              <Field label="Nomor Rekening">
                <Input
                  placeholder="cth: 1234567890"
                  value={settings.bank_account_number}
                  onChange={(e) => setSettings({ ...settings, bank_account_number: e.target.value })}
                />
              </Field>

              <Field label="Atas Nama (Pemilik Rekening)">
                <Input
                  placeholder="cth: Bites Numi"
                  value={settings.bank_account_holder}
                  onChange={(e) => setSettings({ ...settings, bank_account_holder: e.target.value })}
                />
              </Field>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={saving}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </div>
      </form>
    </div>
  );
}
