"use client";

import * as React from "react";
import Link from "next/link";
import {
  User,
  ShoppingBag,
  Star,
  MessageSquareWarning,
  LogOut,
  Clock,
  CheckCircle2,
  Package,
  Phone,
  MapPin,
  Mail,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Field, Textarea, Select } from "@/components/ui/input";
import { Badge, Modal } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { logout } from "@/lib/actions/auth";
import { updateMyProfile, submitFeedback, submitComplaint } from "@/lib/actions/crm";
import { formatIDR, formatDate, humanizeStatus, STATUS_STYLES } from "@/lib/utils";
import type { Profile, Order, OrderItem, Product, Feedback, Complaint } from "@/types/database";

type OrderWithItems = Order & {
  order_items: OrderItem[];
};

interface AccountClientProps {
  profile: Profile;
  orders: OrderWithItems[];
  feedbackList: Feedback[];
  complaints: Complaint[];
  products: Product[];
}

export function AccountClient({
  profile,
  orders,
  feedbackList,
  complaints,
  products,
}: AccountClientProps) {
  const { toast } = useToast();
  const [tab, setTab] = React.useState<"orders" | "profile" | "feedback" | "complaints">("orders");

  // Profile Form
  const [profileForm, setProfileForm] = React.useState({
    full_name: profile.full_name || "",
    phone: profile.phone || "",
    address: profile.address || "",
  });
  const [savingProfile, setSavingProfile] = React.useState(false);

  // Expanded Order items
  const [expandedOrderId, setExpandedOrderId] = React.useState<string | null>(null);

  // Feedback Modal
  const [feedbackModalOpen, setFeedbackModalOpen] = React.useState(false);
  const [feedbackRating, setFeedbackRating] = React.useState(5);
  const [feedbackComment, setFeedbackComment] = React.useState("");
  const [feedbackProductId, setFeedbackProductId] = React.useState<string>(products[0]?.id || "");
  const [submittingFeedback, setSubmittingFeedback] = React.useState(false);

  // Complaint Modal
  const [complaintModalOpen, setComplaintModalOpen] = React.useState(false);
  const [complaintCategory, setComplaintCategory] = React.useState("Kualitas Produk");
  const [complaintDescription, setComplaintDescription] = React.useState("");
  const [complaintOrderId, setComplaintOrderId] = React.useState<string>("");
  const [submittingComplaint, setSubmittingComplaint] = React.useState(false);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    const res = await updateMyProfile(profileForm);
    setSavingProfile(false);

    if (res.error) {
      toast({ title: "Gagal memperbarui profil", description: res.error, variant: "error" });
    } else {
      toast({ title: "Profil Disimpan", description: "Perubahan profil berhasil disimpan.", variant: "success" });
    }
  };

  const handleSendFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingFeedback(true);
    const res = await submitFeedback({
      rating: feedbackRating,
      comment: feedbackComment,
      product_id: feedbackProductId || null,
      order_id: null,
    });
    setSubmittingFeedback(false);

    if (res.error) {
      toast({ title: "Gagal", description: res.error, variant: "error" });
    } else {
      toast({ title: "Terima Kasih!", description: "Ulasan Anda sangat berarti bagi kami.", variant: "success" });
      setFeedbackModalOpen(false);
      setFeedbackComment("");
      window.location.reload();
    }
  };

  const handleSendComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingComplaint(true);
    const res = await submitComplaint({
      category: complaintCategory,
      description: complaintDescription,
      order_id: complaintOrderId || null,
    });
    setSubmittingComplaint(false);

    if (res.error) {
      toast({ title: "Gagal", description: res.error, variant: "error" });
    } else {
      toast({ title: "Komplain Terkirim", description: "Kami akan segera meninjau kendala Anda.", variant: "success" });
      setComplaintModalOpen(false);
      setComplaintDescription("");
      window.location.reload();
    }
  };

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-start">
      {/* Sidebar */}
      <div className="md:col-span-4 space-y-4">
        <Card className="p-6 text-center space-y-3">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-caramel/20 text-chocolate">
            <User className="h-8 w-8 text-caramel" />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-chocolate break-words">
              {profile.full_name || "Pelanggan Nomibites"}
            </h3>
            <p className="text-xs text-mutedbrown">Pelanggan Nomibites</p>
          </div>

          <div className="border-t border-cream-dark pt-3 text-xs text-left space-y-2 text-charcoal">
            {profile.phone && (
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-caramel" /> {profile.phone}
              </p>
            )}
            {profile.address && (
              <p className="flex items-start gap-2">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-caramel mt-0.5" /> {profile.address}
              </p>
            )}
          </div>

          <div className="border-t border-cream-dark pt-3">
            <form action={logout}>
              <Button variant="ghost" size="sm" className="w-full text-xs text-red-600 gap-1.5">
                <LogOut className="h-4 w-4" /> Keluar Akun
              </Button>
            </form>
          </div>
        </Card>

        {/* Navigation Tabs */}
        <div className="flex flex-col space-y-1 rounded-xl border border-caramel/20 bg-white p-2">
          {[
            { id: "orders", label: `Riwayat Pesanan (${orders.length})`, icon: ShoppingBag },
            { id: "profile", label: "Edit Profil & Alamat", icon: User },
            { id: "feedback", label: `Ulasan Saya (${feedbackList.length})`, icon: Star },
            { id: "complaints", label: `Status Komplain (${complaints.length})`, icon: MessageSquareWarning },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as any)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition ${
                  tab === t.id
                    ? "bg-chocolate text-cream"
                    : "text-charcoal hover:bg-cream"
                }`}
              >
                <Icon className="h-4 w-4 text-caramel" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="md:col-span-8 min-w-0">
        {/* TAB 1: ORDERS */}
        {tab === "orders" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-chocolate">Riwayat Pesanan Anda</h2>
              <Link href="/catalog">
                <Button size="sm" variant="secondary">
                  + Pesan Baru
                </Button>
              </Link>
            </div>

            {orders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-caramel/30 bg-white p-10 text-center text-mutedbrown">
                <ShoppingBag className="mx-auto h-12 w-12 text-caramel/40" />
                <p className="mt-2 text-sm font-semibold text-chocolate">Belum ada riwayat pesanan.</p>
                <p className="text-xs mt-1">Pesanan online yang Anda buat akan muncul di sini.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((ord) => {
                  const isExpanded = expandedOrderId === ord.id;

                  return (
                    <Card key={ord.id} className="p-5 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-cream-dark pb-3">
                        <div>
                          <span className="font-mono text-xs font-bold text-chocolate">
                            {ord.order_number}
                          </span>
                          <span className="text-xs text-mutedbrown ml-2">
                            • {formatDate(ord.created_at)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Badge className={STATUS_STYLES[ord.status] || "bg-gray-100"}>
                            {humanizeStatus(ord.status)}
                          </Badge>
                          <Badge className={ord.payment_status === "paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}>
                            {ord.payment_status === "paid" ? "Lunas" : "Menunggu Konfirmasi"}
                          </Badge>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-charcoal">
                        <div>
                          <p>
                            Metode: <strong className="capitalize">{ord.fulfillment}</strong>
                          </p>
                          {ord.address && (
                            <p className="text-mutedbrown line-clamp-1 mt-0.5">
                              Tujuan: {ord.address}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <span className="text-mutedbrown">Total Belanja:</span>
                          <p className="font-display text-lg font-bold text-chocolate">
                            {formatIDR(ord.total)}
                          </p>
                        </div>
                      </div>

                      {/* Items toggle */}
                      <button
                        onClick={() => setExpandedOrderId(isExpanded ? null : ord.id)}
                        className="flex items-center gap-1 text-xs font-semibold text-caramel hover:underline pt-1"
                      >
                        {isExpanded ? (
                          <>
                            Sembunyikan Rincian Item <ChevronUp className="h-3.5 w-3.5" />
                          </>
                        ) : (
                          <>
                            Lihat Rincian Item ({(ord.order_items ?? []).length}) <ChevronDown className="h-3.5 w-3.5" />
                          </>
                        )}
                      </button>

                      {isExpanded && (
                        <div className="mt-2 rounded-lg bg-cream/40 p-3 text-xs space-y-1.5 border border-caramel/10">
                          {(ord.order_items ?? []).map((it) => (
                            <div key={it.id} className="flex justify-between">
                              <span>
                                {it.quantity}x {it.product_name}
                              </span>
                              <span className="font-semibold text-chocolate">
                                {formatIDR(it.line_total)}
                              </span>
                            </div>
                          ))}
                          {ord.discount_amount > 0 && (
                            <div className="flex justify-between text-emerald-700 font-semibold border-t border-cream-dark pt-1">
                              <span>Diskon Kupon</span>
                              <span>-{formatIDR(ord.discount_amount)}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PROFILE */}
        {tab === "profile" && (
          <Card className="p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-chocolate border-b border-cream-dark pb-2">
              Pengaturan Profil & Alamat
            </h2>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <Field label="Nama Lengkap" required>
                <Input
                  required
                  value={profileForm.full_name}
                  onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                />
              </Field>

              <Field label="Nomor WhatsApp" hint="Untuk mempermudah konfirmasi pesanan">
                <Input
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                />
              </Field>

              <Field label="Alamat Pengantaran Utama">
                <Textarea
                  placeholder="Kosan, nama jalan, atau fakultas di Tembalang..."
                  value={profileForm.address}
                  onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                />
              </Field>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={savingProfile}>
                  {savingProfile ? "Menyimpan..." : "Simpan Perubahan"}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* TAB 3: FEEDBACK */}
        {tab === "feedback" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-chocolate">Ulasan & Rating Anda</h2>
              <Button size="sm" onClick={() => setFeedbackModalOpen(true)}>
                + Tulis Ulasan
              </Button>
            </div>

            {feedbackList.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-caramel/30 bg-white p-10 text-center text-mutedbrown">
                <Star className="mx-auto h-12 w-12 text-caramel/40" />
                <p className="mt-2 text-sm font-semibold text-chocolate">Belum ada ulasan yang dikirim.</p>
                <p className="text-xs mt-1">Bantu kami meningkatkan kualitas dengan memberi rating!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {feedbackList.map((f) => (
                  <Card key={f.id} className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex text-amber-500">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-4 w-4 ${
                              i < f.rating ? "fill-amber-400 text-amber-400" : "text-gray-200"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-mutedbrown">{formatDate(f.created_at)}</span>
                    </div>
                    <p className="text-xs text-charcoal italic">&quot;{f.comment}&quot;</p>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: COMPLAINTS */}
        {tab === "complaints" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-chocolate">Keluhan & Komplain</h2>
              <Button size="sm" variant="secondary" onClick={() => setComplaintModalOpen(true)}>
                + Kirim Komplain
              </Button>
            </div>

            {complaints.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-caramel/30 bg-white p-10 text-center text-mutedbrown">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
                <p className="mt-2 text-sm font-semibold text-chocolate">Tidak ada komplain aktif.</p>
                <p className="text-xs mt-1">Jika menemui kendala pesanan atau rasa, Anda dapat menyampaikan di sini.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {complaints.map((c) => (
                  <Card key={c.id} className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-chocolate text-xs">
                        Kategori: {c.category}
                      </span>
                      <Badge className={STATUS_STYLES[c.status] || "bg-gray-100"}>
                        {humanizeStatus(c.status)}
                      </Badge>
                    </div>
                    <p className="text-xs text-charcoal">{c.description}</p>
                    {c.admin_response && (
                      <div className="mt-2 rounded-lg bg-emerald-50 border border-emerald-200 p-2.5 text-xs text-emerald-900">
                        <strong>Tanggapan Pemilik:</strong> {c.admin_response}
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Write Feedback Modal */}
      <Modal
        open={feedbackModalOpen}
        onClose={() => setFeedbackModalOpen(false)}
        title="Tulis Ulasan Produk"
        description="Bagikan pengalaman mencicipi brownies atau cookies Nomibites."
      >
        <form onSubmit={handleSendFeedback} className="space-y-4">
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

          <Field label="Beri Rating Bintang">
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
              placeholder="Ceritakan tekstur, rasa cokelat, atau kemasannya..."
              value={feedbackComment}
              onChange={(e) => setFeedbackComment(e.target.value)}
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setFeedbackModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={submittingFeedback}>
              {submittingFeedback ? "Mengirim..." : "Kirim Ulasan"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Submit Complaint Modal */}
      <Modal
        open={complaintModalOpen}
        onClose={() => setComplaintModalOpen(false)}
        title="Kirim Komplain / Keluhan"
        description="Sampaikan masalah pada pesanan Anda. Pemilik akan segera menanggapi."
      >
        <form onSubmit={handleSendComplaint} className="space-y-4">
          <Field label="Kategori Keluhan" required>
            <Select
              value={complaintCategory}
              onChange={(e) => setComplaintCategory(e.target.value)}
            >
              <option value="Kualitas Produk">Kualitas Produk (Rasa, Tekstur)</option>
              <option value="Keterlambatan">Waktu Pengantaran / Pickup</option>
              <option value="Kemasan Rusak">Kondisi Kemasan</option>
              <option value="Kekurangan Item">Item Kurang / Tertukar</option>
              <option value="Lainnya">Lainnya</option>
            </Select>
          </Field>

          <Field label="Deskripsi Masalah" required>
            <Textarea
              required
              rows={3}
              placeholder="Jelaskan kendala yang dialami secara rinci..."
              value={complaintDescription}
              onChange={(e) => setComplaintDescription(e.target.value)}
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setComplaintModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="destructive" disabled={submittingComplaint}>
              {submittingComplaint ? "Mengirim..." : "Kirim Komplain"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
