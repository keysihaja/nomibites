"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Field, Textarea } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { saveSiteSettings, triggerGoogleSheetsFullSync } from "@/lib/actions/crm";
import { Save, Store, CreditCard, FileSpreadsheet, RefreshCw, Copy, ExternalLink } from "lucide-react";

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
    google_sheets_webhook_url: initialSettings.google_sheets_webhook_url || "",
  });
  const [saving, setSaving] = React.useState(false);
  const [syncing, setSyncing] = React.useState(false);

  const APPS_SCRIPT_CODE = `function doGet() {
  return ContentService.createTextOutput(JSON.stringify({ ok: true, status: "Nomibites Webhook Active" }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  var ss = SpreadsheetApp.openById(data.spreadsheetId || "11yj_DuNilr2Yifs81Jn_Ll4dkCUUStJ1Q3Oo47GvRk4");

  function ensureSheet(name, headers) {
    var sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
      sheet.appendRow(headers);
    } else if (sheet.getLastRow() === 0) {
      sheet.appendRow(headers);
    }
    return sheet;
  }

  var custHeaders = ["ID Pelanggan", "Nama Lengkap", "Email", "Nomor WhatsApp / HP", "Alamat", "Role", "Tanggal Daftar"];
  var finHeaders = ["ID Transaksi", "Tanggal", "Tipe", "Sumber", "Kategori", "Nominal (Rp)", "Referensi", "Keterangan", "Waktu Dicatat"];

  if (data.action === "append_customer") {
    var cs = ensureSheet(data.sheetName || "Data Pelanggan", custHeaders);
    cs.appendRow(data.row);
  } else if (data.action === "append_finance") {
    var fs = ensureSheet(data.sheetName || "Data Keuangan", finHeaders);
    fs.appendRow(data.row);
  } else if (data.action === "sync_all") {
    var csAll = ensureSheet(data.customerSheetName || "Data Pelanggan", custHeaders);
    csAll.clearContents();
    csAll.appendRow(custHeaders);
    if (data.customers && data.customers.length) {
      csAll.getRange(2, 1, data.customers.length, custHeaders.length).setValues(data.customers);
    }
    var fsAll = ensureSheet(data.financeSheetName || "Data Keuangan", finHeaders);
    fsAll.clearContents();
    fsAll.appendRow(finHeaders);
    if (data.finances && data.finances.length) {
      fsAll.getRange(2, 1, data.finances.length, finHeaders.length).setValues(data.finances);
    }
  }

  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}`;

  const handleSyncAll = async () => {
    setSyncing(true);
    try {
      await saveSiteSettings(settings);
      const res = await triggerGoogleSheetsFullSync();
      if (res.error) {
        toast({ title: "Sinkronisasi Gagal", description: res.error, variant: "error" });
      } else {
        toast({ title: "Sinkronisasi Berhasil", description: res.success, variant: "success" });
      }
    } catch {
      toast({ title: "Sinkronisasi Gagal", description: "Terjadi kesalahan saat menghubungi server.", variant: "error" });
    } finally {
      setSyncing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSiteSettings(settings);
    } catch {}
    setSaving(false);
    toast({ title: "Pengaturan Tersimpan", description: "Informasi bisnis telah diperbarui.", variant: "success" });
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
              <Store className="h-5 w-5 text-caramel" /> Profil & Kontak Nomibites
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

              <Field label="Akun Instagram" hint="Contoh: nomibites (tanpa tanda @)">
                <Input
                  placeholder="nomibites"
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
                  placeholder="cth: Nomibites"
                  value={settings.bank_account_holder}
                  onChange={(e) => setSettings({ ...settings, bank_account_holder: e.target.value })}
                />
              </Field>
            </div>
          </CardContent>
        </Card>

        {/* Google Spreadsheet Auto-Sync */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-caramel" /> Integrasi Otomatis Google Spreadsheet
            </CardTitle>
            <CardDescription>
              Setiap pendaftaran pelanggan baru dan transaksi keuangan otomatis dikirim ke sheet{" "}
              <strong>Data Pelanggan</strong> dan <strong>Data Keuangan</strong>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-caramel/20 bg-cream/60 p-3 text-xs">
              <span className="text-chocolate font-medium">
                Spreadsheet: DATABASE PELANGGAN NOMIBITES
              </span>
              <a
                href="https://docs.google.com/spreadsheets/d/11yj_DuNilr2Yifs81Jn_Ll4dkCUUStJ1Q3Oo47GvRk4/edit"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-caramel hover:underline"
              >
                Buka Spreadsheet <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <Field
              label="URL Web App Google Apps Script"
              hint="Tempel URL Web App dari Extensions → Apps Script → Deploy → Web app (Who has access: Anyone)"
            >
              <Input
                placeholder="https://script.google.com/macros/s/.../exec"
                value={settings.google_sheets_webhook_url}
                onChange={(e) =>
                  setSettings({ ...settings, google_sheets_webhook_url: e.target.value })
                }
              />
            </Field>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleSyncAll}
                disabled={syncing}
                className="text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${syncing ? "animate-spin" : ""}`} />
                {syncing ? "Menyinkronkan..." : "Simpan & Sinkronkan Semua Data Sekarang"}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="text-xs"
                onClick={() => {
                  navigator.clipboard.writeText(APPS_SCRIPT_CODE);
                  toast({
                    title: "Kode Apps Script Disalin",
                    description: "Tempel ke Extensions → Apps Script pada Google Spreadsheet Anda.",
                    variant: "success",
                  });
                }}
              >
                <Copy className="h-3.5 w-3.5 mr-1.5" />
                Salin Kode Apps Script
              </Button>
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
