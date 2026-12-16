"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CakeSlice,
  CheckCircle2,
  CreditCard,
  Truck,
  Store,
  Tag,
  ArrowRight,
  Phone,
  AlertCircle,
  Copy,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Field, Textarea, Select } from "@/components/ui/input";
import { useCart } from "@/lib/cart-context";
import { useToast } from "@/components/ui/toast";
import { placeOrder, validatePromoCode } from "@/lib/actions/shop";
import { formatIDR } from "@/lib/utils";

interface CheckoutClientProps {
  user: {
    id: string;
    email?: string;
    fullName: string;
    phone?: string | null;
    address?: string | null;
  } | null;
  settings: Record<string, string>;
  authRequired?: boolean;
}

export function CheckoutClient({
  user,
  settings,
  authRequired = false,
}: CheckoutClientProps) {
  const router = useRouter();
  const { items, subtotal, clearCart } = useCart();
  const { toast } = useToast();

  const [form, setForm] = React.useState({
    customer_name: user?.fullName || "",
    customer_email: user?.email || "",
    customer_phone: user?.phone || "",
    fulfillment: "pickup" as "delivery" | "pickup",
    address: user?.address || "",
    notes: "",
    pickup_date: "",
    pickup_time: "",
  });
  const [termsAccepted, setTermsAccepted] = React.useState(false);

  const [promoCode, setPromoCode] = React.useState("");
  const [checkingPromo, setCheckingPromo] = React.useState(false);
  const [appliedPromo, setAppliedPromo] = React.useState<{
    code: string;
    discount: number;
    promo_id: string;
  } | null>(null);

  const [submitting, setSubmitting] = React.useState(false);
  const [orderResult, setOrderResult] = React.useState<{
    orderId: string;
    orderNumber: string;
    publicCode?: string;
    totalAmount: number;
  } | null>(null);

  const discountAmount = appliedPromo?.discount || 0;
  const finalTotal = Math.max(0, subtotal - discountAmount);

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) return;
    setCheckingPromo(true);
    const res = await validatePromoCode(promoCode.trim(), subtotal);
    setCheckingPromo(false);

    if (res.error) {
      toast({ title: "Kupon tidak valid", description: res.error, variant: "error" });
      setAppliedPromo(null);
    } else {
      setAppliedPromo({
        code: promoCode.trim().toUpperCase(),
        discount: res.discount || 0,
        promo_id: res.promo_id || "",
      });
      toast({
        title: "Kupon Berhasil Dipasang!",
        description: `Hemat sebesar ${formatIDR(res.discount || 0)}`,
        variant: "success",
      });
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authRequired && !user) {
      toast({
        title: "Silakan Masuk",
        description: "Anda perlu masuk atau mendaftar akun agar pesanan tersimpan ke akun Anda.",
        variant: "error",
      });
      router.push(`/login?next=/checkout`);
      return;
    }

    if (items.length === 0) {
      toast({ title: "Keranjang kosong", description: "Pilih produk terlebih dahulu.", variant: "error" });
      return;
    }

    const phoneClean = (form.customer_phone || "").replace(/[\s\-()]/g, "");
    if (!/^08\d{8,11}$/.test(phoneClean)) {
      toast({
        title: "Nomor WhatsApp tidak valid",
        description: "Nomor harus diawali 08 dan terdiri dari 10–13 digit angka.",
        variant: "error",
      });
      return;
    }

    if (form.fulfillment === "pickup") {
      if (!form.pickup_date) {
        toast({ title: "Pilih tanggal pengambilan", description: "Pengambilan hanya tersedia Sabtu atau Minggu.", variant: "error" });
        return;
      }
      const d = new Date(form.pickup_date + "T00:00:00");
      if (Number.isNaN(d.getTime()) || (d.getDay() !== 0 && d.getDay() !== 6)) {
        toast({ title: "Tanggal tidak valid", description: "Pengambilan hanya tersedia pada hari Sabtu atau Minggu.", variant: "error" });
        return;
      }
    }

    if (!termsAccepted) {
      toast({ title: "Syarat & Ketentuan", description: "Anda harus menyetujui Syarat & Ketentuan sebelum memesan.", variant: "error" });
      return;
    }

    setSubmitting(true);
    const res = await placeOrder({
      customer_name: form.customer_name,
      customer_email: form.customer_email,
      customer_phone: phoneClean,
      fulfillment: form.fulfillment,
      address: form.fulfillment === "delivery" ? form.address : "",
      notes: form.notes,
      promo_code: appliedPromo ? appliedPromo.code : "",
      items: items.map((i) => ({ product_id: i.productId, quantity: i.quantity })),
      pickup_date: form.fulfillment === "pickup" ? form.pickup_date : null,
      pickup_time: form.fulfillment === "pickup" ? form.pickup_time || null : null,
      terms_accepted: true,
    });
    setSubmitting(false);

    if (res.error) {
      toast({ title: "Gagal memproses pesanan", description: res.error, variant: "error" });
    } else if (res.orderId && res.orderNumber) {
      clearCart();
      setOrderResult({
        orderId: res.orderId,
        orderNumber: res.orderNumber,
        publicCode: res.publicCode || res.public_code || undefined,
        totalAmount: res.totalAmount || finalTotal,
      });
    }
  };

  // Order Success Screen
  if (orderResult) {
    const waNumber = settings.contact_whatsapp?.replace(/[^0-9]/g, "") || "6281239982218";
    const pickupInfo =
      form.fulfillment === "pickup"
        ? `\nMetode: Ambil di tempat (koordinasi via WhatsApp)\nTanggal: ${form.pickup_date || "-"}${form.pickup_time ? `\nJam: ${form.pickup_time}` : ""}`
        : `\nMetode: Delivery`;
    const publicCodeLine = orderResult.publicCode ? `\nKode Lacak: ${orderResult.publicCode}` : "";
    const waMsg = encodeURIComponent(
      `Halo Nomibites, saya telah membuat pesanan baru.\nKode Pesanan: ${orderResult.orderNumber}${publicCodeLine}\nTotal: ${formatIDR(orderResult.totalAmount)}${pickupInfo}\nMohon konfirmasinya ya!`
    );

    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-caramel/30 bg-white p-8 text-center shadow-lg space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="h-10 w-10" />
        </div>

        <div>
          <h2 className="font-display text-2xl font-bold text-chocolate sm:text-3xl">
            Pesanan Berhasil Dibuat!
          </h2>
          <p className="mt-1 text-sm text-mutedbrown">
            Nomor Pesanan: <strong className="font-mono text-chocolate text-base">{orderResult.orderNumber}</strong>
          </p>
          {orderResult.publicCode && (
            <p className="mt-1 text-sm text-mutedbrown">
              Kode Lacak: <strong className="font-mono text-chocolate text-base">{orderResult.publicCode}</strong>
            </p>
          )}
        </div>

        {/* Payment info card */}
        <div className="rounded-xl border border-caramel/20 bg-cream/40 p-5 text-left text-sm space-y-3">
          <p className="font-semibold text-chocolate flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-caramel" /> Instruksi Pembayaran Manual
          </p>
          <p className="text-xs text-mutedbrown leading-relaxed">
            Silakan lakukan transfer sebesar <strong className="text-chocolate font-bold">{formatIDR(orderResult.totalAmount)}</strong> ke rekening pemilik:
          </p>

          <div className="rounded-lg bg-white p-3 border border-caramel/20 space-y-1 text-xs">
            <p><strong>Bank:</strong> {settings.bank_name || "BCA / Bank Transfer"}</p>
            <p className="flex items-center gap-2">
              <strong>No. Rekening:</strong>{" "}
              <span className="font-mono text-chocolate font-bold text-sm">
                {settings.bank_account_number || "(Hubungi Admin via WhatsApp)"}
              </span>
            </p>
            <p><strong>Atas Nama:</strong> {settings.bank_account_holder || "Nomibites"}</p>
          </div>

          <p className="text-[11px] text-mutedbrown italic">
            *Pesanan berstatus <strong>Pending</strong> dan akan segera dikonfirmasi oleh pemilik setelah bukti transfer diterima.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          {waNumber && (
            <a
              href={`https://wa.me/${waNumber}?text=${waMsg}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto"
            >
              <Button className="w-full gap-2 bg-emerald-700 hover:bg-emerald-800">
                <Phone className="h-4 w-4" /> Konfirmasi ke WhatsApp Pemilik
              </Button>
            </a>
          )}

          {user && (
            <Link href="/account" className="w-full sm:w-auto">
              <Button variant="secondary" className="w-full">
                Lihat Riwayat di Akun Saya
              </Button>
            </Link>
          )}
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-caramel/30 bg-white p-10 text-center">
        <p className="text-sm text-mutedbrown">Keranjang belanjamu kosong.</p>
        <Link href="/catalog" className="mt-4 inline-block">
          <Button size="sm">Kembali ke Menu</Button>
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      {/* Form Details */}
      <div className="lg:col-span-7 space-y-6">
        {/* Customer Information */}
        <Card className="p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-chocolate border-b border-cream-dark pb-2">
            1. Data Pemesan
          </h3>

          {!user && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <span>
                {authRequired ? (
                  <>
                    Anda belum login.{" "}
                    <Link href="/login?next=/checkout" className="font-bold underline">
                      Masuk atau Daftar
                    </Link>{" "}
                    agar pesanan otomatis terhubung ke riwayat akun Anda.
                  </>
                ) : (
                  <>
                    Pesanan bisa dibuat tanpa akun. Isi nama dan nomor WhatsApp
                    yang aktif, lalu konfirmasi ke admin setelah checkout.
                  </>
                )}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Nama Lengkap" required>
              <Input
                required
                placeholder="Nama Anda"
                value={form.customer_name}
                onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
              />
            </Field>

            <Field label="Nomor WhatsApp" required hint="Hanya angka, diawali 08, panjang 10–13 digit (contoh: 081234567890)">
              <Input
                required
                placeholder="08xxxxxxxxxx"
                inputMode="numeric"
                value={form.customer_phone}
                onChange={(e) => setForm({ ...form, customer_phone: e.target.value.replace(/[^\d]/g, "") })}
              />
            </Field>
          </div>

          <Field label="Alamat Email" hint="Opsional — untuk konfirmasi pesanan">
            <Input
              type="email"
              placeholder="email@example.com"
              value={form.customer_email}
              onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
            />
          </Field>
        </Card>

        {/* Fulfillment Option */}
        <Card className="p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-chocolate border-b border-cream-dark pb-2">
            2. Metode Pengambilan / Pengiriman
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label
              className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer transition ${
                form.fulfillment === "pickup"
                  ? "border-caramel bg-cream/40 ring-2 ring-caramel/20"
                  : "border-cream-dark bg-white hover:bg-cream/20"
              }`}
            >
              <input
                type="radio"
                name="fulfillment"
                value="pickup"
                checked={form.fulfillment === "pickup"}
                onChange={() => setForm({ ...form, fulfillment: "pickup" })}
                className="mt-1"
              />
              <div className="text-xs">
                <p className="font-semibold text-chocolate flex items-center gap-1">
                  <Store className="h-4 w-4 text-caramel" /> Ambil di tempat (koordinasi via WhatsApp)
                </p>
                <p className="text-mutedbrown mt-1">
                  Pilih tanggal Sabtu/Minggu dan jam opsional (kesepakatan akhir via WhatsApp). Koordinasi pengambilan dilakukan lewat WhatsApp; lokasi/detail tidak diatur di sini.
                </p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer transition ${
                form.fulfillment === "delivery"
                  ? "border-caramel bg-cream/40 ring-2 ring-caramel/20"
                  : "border-cream-dark bg-white hover:bg-cream/20"
              }`}
            >
              <input
                type="radio"
                name="fulfillment"
                value="delivery"
                checked={form.fulfillment === "delivery"}
                onChange={() => setForm({ ...form, fulfillment: "delivery" })}
                className="mt-1"
              />
              <div className="text-xs">
                <p className="font-semibold text-chocolate flex items-center gap-1">
                  <Truck className="h-4 w-4 text-caramel" /> Antar ke Alamat (Delivery)
                </p>
                <p className="text-mutedbrown mt-1">
                  Isi alamat lengkap untuk pengantaran.
                </p>
              </div>
            </label>
          </div>

          {form.fulfillment === "pickup" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Tanggal Pengambilan (Sabtu/Minggu)" required>
                <Input
                  type="date"
                  required
                  value={form.pickup_date}
                  onChange={(e) => setForm({ ...form, pickup_date: e.target.value })}
                />
              </Field>
              <Field label="Jam Pengambilan (opsional)">
                <Input
                  type="text"
                  placeholder="cth: 10.00 atau siang"
                  value={form.pickup_time}
                  onChange={(e) => setForm({ ...form, pickup_time: e.target.value })}
                />
              </Field>
            </div>
          )}

          {form.fulfillment === "delivery" && (
            <Field label="Alamat Lengkap Pengantaran" required>
              <Textarea
                required
                placeholder="Nama jalan, kosan/fakultas, nomor kamar, dsb..."
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </Field>
          )}

          <Field label="Catatan Tambahan untuk Baker">
            <Input
              placeholder="cth: Mohon jangan terlalu manis, atau minta kartu ucapan"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </Field>
        </Card>
      </div>

      {/* Order Summary & Payment Method */}
      <div className="lg:col-span-5 space-y-6">
        <Card className="p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-chocolate border-b border-cream-dark pb-2">
            Ringkasan Pesanan
          </h3>

          <div className="divide-y divide-cream-dark space-y-2">
            {items.map((i) => (
              <div key={i.productId} className="flex justify-between items-center text-xs py-2">
                <div>
                  <p className="font-semibold text-chocolate">{i.name}</p>
                  <p className="text-mutedbrown">{i.quantity}x @ {formatIDR(i.price)}</p>
                </div>
                <span className="font-bold text-chocolate">{formatIDR(i.price * i.quantity)}</span>
              </div>
            ))}
          </div>

          {/* Promo Code Input */}
          <div className="border-t border-cream-dark pt-3">
            <label className="text-xs font-semibold text-chocolate block mb-1">
              Kupon Diskon / Promo
            </label>
            <div className="flex gap-2">
              <Input
                placeholder="Masukkan kode promo"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                className="text-xs uppercase"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleApplyPromo}
                disabled={checkingPromo || !promoCode.trim()}
              >
                {checkingPromo ? "Cek..." : "Gunakan"}
              </Button>
            </div>
            {appliedPromo && (
              <p className="mt-1 text-xs text-emerald-700 font-semibold">
                ✓ Promo {appliedPromo.code} aktif (-{formatIDR(appliedPromo.discount)})
              </p>
            )}
          </div>

          {/* Calculation */}
          <div className="border-t border-cream-dark pt-3 text-xs space-y-1.5">
            <div className="flex justify-between text-mutedbrown">
              <span>Subtotal</span>
              <span>{formatIDR(subtotal)}</span>
            </div>
            {appliedPromo && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Diskon Kupon</span>
                <span>-{formatIDR(discountAmount)}</span>
              </div>
            )}
            <div className="border-t border-cream-dark pt-2 flex justify-between items-baseline">
              <span className="font-bold text-chocolate text-sm">Total Pembayaran:</span>
              <span className="font-display text-2xl font-bold text-chocolate">
                {formatIDR(finalTotal)}
              </span>
            </div>
          </div>

          {/* T&C */}
          <div className="rounded-lg border border-caramel/30 bg-cream/30 p-3 text-[11px] text-mutedbrown space-y-2">
            <p className="font-semibold text-chocolate">Syarat & Ketentuan</p>
            <p className="leading-relaxed">
              Barang yang sudah dibayar tidak dapat dikembalikan. Komplain tidak diterima karena pesanan dibuat baru dan dijamin memenuhi standar kebersihan dan keamanan pangan.
            </p>
            <label className="flex items-start gap-2 cursor-pointer text-chocolate">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
              />
              <span className="text-[11px]">Saya telah membaca dan menyetujui syarat dan ketentuan tersebut.</span>
            </label>
          </div>

          {/* Payment Notice */}
          <div className="rounded-lg bg-softbeige/40 p-3 text-[11px] text-mutedbrown space-y-1">
            <p className="font-semibold text-chocolate">Metode Pembayaran: Transfer Manual / Cash</p>
            <p>
              Setelah klik buat pesanan, detail nomor rekening akan ditampilkan. Pesanan akan segera diproses oleh pemilik setelah konfirmasi.
            </p>
          </div>

          <Button type="submit" size="lg" className="w-full gap-2 shadow-md" disabled={submitting || !termsAccepted}>
            {submitting ? "Memproses Pesanan..." : "Konfirmasi & Buat Pesanan"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Card>
      </div>
    </form>
  );
}
