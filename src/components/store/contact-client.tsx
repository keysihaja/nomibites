"use client";

import * as React from "react";
import Link from "next/link";
import {
  Phone,
  Instagram,
  MapPin,
  Store,
  Star,
  MessageSquareWarning,
  Send,
  MessageCircle,
  CheckCircle2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Field, Textarea, Select } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { submitFeedback, submitComplaint } from "@/lib/actions/crm";
import type { Product } from "@/types/database";

interface ContactClientProps {
  settings: Record<string, string>;
  products: Product[];
  isLoggedIn: boolean;
}

export function ContactClient({ settings, products, isLoggedIn }: ContactClientProps) {
  const { toast } = useToast();
  const [activeForm, setActiveForm] = React.useState<"feedback" | "complaint">("feedback");

  // Feedback Form
  const [feedbackRating, setFeedbackRating] = React.useState(5);
  const [feedbackComment, setFeedbackComment] = React.useState("");
  const [feedbackProductId, setFeedbackProductId] = React.useState<string>(products[0]?.id || "");
  const [sendingFeedback, setSendingFeedback] = React.useState(false);

  // Complaint Form
  const [complaintCategory, setComplaintCategory] = React.useState("Kualitas Produk");
  const [complaintDescription, setComplaintDescription] = React.useState("");
  const [sendingComplaint, setSendingComplaint] = React.useState(false);

  const whatsapp = settings.contact_whatsapp || "";
  const instagram = settings.contact_instagram || "";
  const address = settings.contact_address || "Tembalang, Semarang (Dekat Kampus UNDIP)";
  const storeNote = settings.store_note || "Tersedia juga di etalase Kantin FEB UNDIP setiap hari kuliah.";

  const handleSendFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn) {
      toast({
        title: "Perlu Masuk Akun",
        description: "Silakan masuk atau buat akun terlebih dahulu untuk mengirimkan ulasan.",
        variant: "error",
      });
      return;
    }

    setSendingFeedback(true);
    const res = await submitFeedback({
      rating: feedbackRating,
      comment: feedbackComment,
      product_id: feedbackProductId || null,
      order_id: null,
    });
    setSendingFeedback(false);

    if (res.error) {
      toast({ title: "Gagal mengirim", description: res.error, variant: "error" });
    } else {
      toast({ title: "Ulasan Terkirim!", description: "Terima kasih atas penilaian Anda.", variant: "success" });
      setFeedbackComment("");
    }
  };

  const handleSendComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn) {
      toast({
        title: "Perlu Masuk Akun",
        description: "Silakan masuk terlebih dahulu agar keluhan Anda dapat ditindaklanjuti pemilik.",
        variant: "error",
      });
      return;
    }

    setSendingComplaint(true);
    const res = await submitComplaint({
      category: complaintCategory,
      description: complaintDescription,
      order_id: null,
    });
    setSendingComplaint(false);

    if (res.error) {
      toast({ title: "Gagal mengirim", description: res.error, variant: "error" });
    } else {
      toast({
        title: "Komplain Diterima",
        description: "Keluhan Anda telah masuk ke sistem dan akan segera ditinjau oleh pemilik.",
        variant: "success",
      });
      setComplaintDescription("");
    }
  };

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
      {/* Contact Info Cards */}
      <div className="lg:col-span-5 space-y-4">
        {/* WhatsApp Card */}
        <Card className="p-6 space-y-3 border-caramel/30 bg-white">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-100 p-3 text-emerald-700">
              <Phone className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-chocolate">WhatsApp Resmi</h3>
              <p className="text-xs text-mutedbrown">Tanya menu & konfirmasi transfer</p>
            </div>
          </div>
          <p className="text-sm font-semibold text-charcoal">
            {whatsapp ? whatsapp : "(Nomor kontak dapat diisi admin pada menu Settings)"}
          </p>
          {whatsapp && (
            <a
              href={`https://wa.me/${whatsapp.replace(/[^0-9]/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block pt-1"
            >
              <Button size="sm" className="gap-2 bg-emerald-700 hover:bg-emerald-800">
                <MessageCircle className="h-4 w-4" /> Hubungi via WhatsApp
              </Button>
            </a>
          )}
        </Card>

        {/* Instagram Card */}
        <Card className="p-6 space-y-3 border-caramel/30 bg-white">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-pink-100 p-3 text-pink-700">
              <Instagram className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-chocolate">Instagram</h3>
              <p className="text-xs text-mutedbrown">Update menu & promo harian</p>
            </div>
          </div>
          <p className="text-sm font-semibold text-charcoal">
            {instagram ? `@${instagram.replace("@", "")}` : "(Akun Instagram diatur di Settings)"}
          </p>
          {instagram && (
            <a
              href={`https://instagram.com/${instagram.replace("@", "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block pt-1"
            >
              <Button variant="secondary" size="sm" className="gap-2">
                Kunjungi Instagram
              </Button>
            </a>
          )}
        </Card>

        {/* Location & Kantin FEB Card */}
        <Card className="p-6 space-y-3 bg-cream/40 border-caramel/30">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-chocolate p-3 text-cream">
              <Store className="h-6 w-6 text-caramel" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-chocolate">Lokasi & Konsinyasi</h3>
              <p className="text-xs text-mutedbrown">Tempat pickup & etalase kantin</p>
            </div>
          </div>
          <div className="text-xs text-charcoal space-y-2 pt-1 leading-relaxed">
            <p className="flex items-start gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-caramel mt-0.5" />
              <span><strong>Alamat Pickup:</strong> {address}</span>
            </p>
            <p className="rounded-lg bg-white p-3 border border-caramel/20 text-chocolate">
              ★ <strong>Kantin FEB UNDIP:</strong> {storeNote}
            </p>
          </div>
        </Card>
      </div>

      {/* Interactive Forms: Feedback & Complaints */}
      <div className="lg:col-span-7">
        <Card className="p-6 sm:p-8 space-y-6">
          {/* Form Switcher */}
          <div className="flex rounded-xl bg-cream p-1 border border-caramel/20">
            <button
              onClick={() => setActiveForm("feedback")}
              className={`flex-1 rounded-lg py-2.5 text-xs font-bold transition flex items-center justify-center gap-2 ${
                activeForm === "feedback"
                  ? "bg-chocolate text-cream shadow-sm"
                  : "text-charcoal hover:bg-white/60"
              }`}
            >
              <Star className="h-4 w-4 text-caramel" />
              Beri Ulasan & Rating
            </button>
            <button
              onClick={() => setActiveForm("complaint")}
              className={`flex-1 rounded-lg py-2.5 text-xs font-bold transition flex items-center justify-center gap-2 ${
                activeForm === "complaint"
                  ? "bg-chocolate text-cream shadow-sm"
                  : "text-charcoal hover:bg-white/60"
              }`}
            >
              <MessageSquareWarning className="h-4 w-4 text-caramel" />
              Kirim Komplain / Keluhan
            </button>
          </div>

          {!isLoggedIn && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
              Silakan <Link href="/login?next=/contact" className="font-bold underline text-chocolate">Masuk</Link> atau <Link href="/register" className="font-bold underline text-chocolate">Daftar Akun</Link> untuk mengirimkan ulasan atau komplain.
            </div>
          )}

          {activeForm === "feedback" ? (
            /* FEEDBACK FORM */
            <form onSubmit={handleSendFeedback} className="space-y-4">
              <div>
                <h3 className="font-display text-xl font-bold text-chocolate">
                  Bagikan Pengalaman Manismu
                </h3>
                <p className="text-xs text-mutedbrown mt-1">
                  Bagaimana rasa brownies dan cookies yang kamu coba? Masukanmu sangat berharga bagi Bites Numi.
                </p>
              </div>

              <Field label="Pilih Varian Produk">
                <Select
                  value={feedbackProductId}
                  onChange={(e) => setFeedbackProductId(e.target.value)}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Rating Bintang">
                <div className="flex gap-2 py-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setFeedbackRating(star)}
                      className="p-1"
                    >
                      <Star
                        className={`h-7 w-7 transition ${
                          star <= feedbackRating
                            ? "fill-amber-400 text-amber-400 scale-110"
                            : "text-gray-300"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </Field>

              <Field label="Ulasan & Komentar" required>
                <Textarea
                  required
                  rows={4}
                  placeholder="Ceritakan sensasi rasa fudge brownies atau cookies..."
                  value={feedbackComment}
                  onChange={(e) => setFeedbackComment(e.target.value)}
                />
              </Field>

              <Button type="submit" size="lg" className="w-full gap-2" disabled={sendingFeedback}>
                <Send className="h-4 w-4" />
                {sendingFeedback ? "Mengirimkan..." : "Kirim Ulasan"}
              </Button>
            </form>
          ) : (
            /* COMPLAINT FORM */
            <form onSubmit={handleSendComplaint} className="space-y-4">
              <div>
                <h3 className="font-display text-xl font-bold text-chocolate">
                  Formulir Keluhan Pelanggan
                </h3>
                <p className="text-xs text-mutedbrown mt-1">
                  Ada kendala dengan pesananmu? Sampaikan di sini agar pemilik langsung menindaklanjutinya.
                </p>
              </div>

              <Field label="Kategori Kendala" required>
                <Select
                  value={complaintCategory}
                  onChange={(e) => setComplaintCategory(e.target.value)}
                >
                  <option value="Kualitas Produk">Kualitas Produk (Rasa, Tekstur)</option>
                  <option value="Keterlambatan">Waktu Pengantaran / Penyerahan</option>
                  <option value="Kemasan Rusak">Kondisi Kemasan</option>
                  <option value="Kekurangan Item">Item Kurang / Tertukar</option>
                  <option value="Lainnya">Lainnya</option>
                </Select>
              </Field>

              <Field label="Rincian Masalah yang Dialami" required>
                <Textarea
                  required
                  rows={4}
                  placeholder="Jelaskan kendala secara detail..."
                  value={complaintDescription}
                  onChange={(e) => setComplaintDescription(e.target.value)}
                />
              </Field>

              <Button
                type="submit"
                size="lg"
                variant="destructive"
                className="w-full gap-2"
                disabled={sendingComplaint}
              >
                <Send className="h-4 w-4" />
                {sendingComplaint ? "Mengirim Komplain..." : "Kirimkan Komplain"}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
