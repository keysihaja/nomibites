"use client";

import * as React from "react";
import {
  Table, THead, TH, TBody, TR, TD,
  EmptyState, PageHeader,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Field, Textarea, Select } from "@/components/ui/input";
import { Badge, Modal, Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { updateComplaint } from "@/lib/actions/crm";
import { formatDate, humanizeStatus, STATUS_STYLES } from "@/lib/utils";
import { Star, MessageSquareWarning, MessageCircle, CheckCircle2, Clock } from "lucide-react";
import type { Feedback, Complaint } from "@/types/database";

type FeedbackWithUser = Feedback & {
  profiles: { full_name: string } | null;
  products: { name: string } | null;
};

type ComplaintWithUser = Complaint & {
  profiles: { full_name: string; phone: string | null } | null;
  orders: { order_number: string } | null;
};

interface FeedbackClientProps {
  initialFeedback: FeedbackWithUser[];
  initialComplaints: ComplaintWithUser[];
}

export function FeedbackClient({
  initialFeedback,
  initialComplaints,
}: FeedbackClientProps) {
  const { toast } = useToast();
  const [tab, setTab] = React.useState<"feedback" | "complaints">("complaints");
  const [complaints, setComplaints] = React.useState(initialComplaints);
  const [feedbackList] = React.useState(initialFeedback);

  // Complaint response modal
  const [selectedComplaint, setSelectedComplaint] = React.useState<ComplaintWithUser | null>(null);
  const [statusVal, setStatusVal] = React.useState<"new" | "in_review" | "responded" | "resolved">("new");
  const [responseVal, setResponseVal] = React.useState("");
  const [notesVal, setNotesVal] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const openHandleModal = (c: ComplaintWithUser) => {
    setSelectedComplaint(c);
    setStatusVal(c.status);
    setResponseVal(c.admin_response || "");
    setNotesVal(c.internal_notes || "");
  };

  const handleSaveComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    setSaving(true);
    const res = await updateComplaint(selectedComplaint.id, {
      status: statusVal,
      admin_response: responseVal.trim() || undefined,
      internal_notes: notesVal.trim() || undefined,
    });
    setSaving(false);

    if (res.error) {
      toast({ title: "Gagal memperbarui", description: res.error, variant: "error" });
    } else {
      toast({ title: "Berhasil", description: "Status komplain diperbarui.", variant: "success" });
      setSelectedComplaint(null);
      window.location.reload();
    }
  };

  const pendingComplaints = complaints.filter(
    (c) => c.status === "new" || c.status === "in_review"
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Feedback & Komplain Pelanggan"
        description="Kelola masukan, ulasan produk, dan penanganan keluhan pelanggan Bites Numi."
      />

      {/* Tabs */}
      <div className="flex border-b border-caramel/20">
        <button
          onClick={() => setTab("complaints")}
          className={`flex items-center gap-2 border-b-2 px-6 py-3 text-sm font-semibold transition-colors ${
            tab === "complaints"
              ? "border-caramel text-chocolate"
              : "border-transparent text-mutedbrown hover:text-chocolate"
          }`}
        >
          <MessageSquareWarning className="h-4 w-4" />
          Komplain Pelanggan
          {pendingComplaints > 0 && (
            <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs text-white">
              {pendingComplaints}
            </span>
          )}
        </button>
        <button
          onClick={() => setTab("feedback")}
          className={`flex items-center gap-2 border-b-2 px-6 py-3 text-sm font-semibold transition-colors ${
            tab === "feedback"
              ? "border-caramel text-chocolate"
              : "border-transparent text-mutedbrown hover:text-chocolate"
          }`}
        >
          <Star className="h-4 w-4" />
          Ulasan & Rating ({feedbackList.length})
        </button>
      </div>

      {tab === "complaints" ? (
        complaints.length === 0 ? (
          <EmptyState
            title="Belum ada komplain"
            message="Pelanggan dapat mengirimkan kendala pemesanan melalui formulir kontak/komplain."
          />
        ) : (
          <div className="space-y-4">
            {complaints.map((c) => (
              <Card key={c.id} className="p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-chocolate">
                        {c.profiles?.full_name || "Pelanggan"}
                      </span>
                      {c.orders?.order_number && (
                        <span className="rounded bg-cream-dark px-2 py-0.5 text-xs text-charcoal">
                          Ref: {c.orders.order_number}
                        </span>
                      )}
                      <Badge className={STATUS_STYLES[c.status] || "bg-gray-100 text-gray-800"}>
                        {humanizeStatus(c.status)}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-mutedbrown">
                      Kategori: <strong className="text-charcoal">{c.category}</strong> • Masuk pada {formatDate(c.created_at)}
                    </p>
                    <p className="mt-3 text-sm text-charcoal leading-relaxed bg-cream/30 p-3 rounded-lg border border-caramel/10">
                      {c.description}
                    </p>
                  </div>

                  <div className="shrink-0">
                    <Button size="sm" onClick={() => openHandleModal(c)}>
                      Tanggapi Komplain
                    </Button>
                  </div>
                </div>

                {/* Response / Internal notes preview */}
                {(c.admin_response || c.internal_notes) && (
                  <div className="mt-3 border-t border-cream-dark pt-3 text-xs space-y-1">
                    {c.admin_response && (
                      <p className="text-emerald-800">
                        <strong>Tanggapan ke Pelanggan:</strong> {c.admin_response}
                      </p>
                    )}
                    {c.internal_notes && (
                      <p className="text-mutedbrown">
                        <strong>Catatan Internal Admin:</strong> {c.internal_notes}
                      </p>
                    )}
                  </div>
                )}
              </Card>
            ))}
          </div>
        )
      ) : (
        /* Feedback & Reviews */
        feedbackList.length === 0 ? (
          <EmptyState
            title="Belum ada ulasan"
            message="Ulasan dan rating dari pembeli akan otomatis muncul di sini."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {feedbackList.map((f) => (
              <Card key={f.id} className="p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex text-amber-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${
                            i < f.rating ? "fill-amber-400 text-amber-400" : "text-gray-300"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-mutedbrown">{formatDate(f.created_at)}</span>
                  </div>

                  {f.products?.name && (
                    <p className="mt-2 text-xs font-semibold text-caramel">
                      {f.products.name}
                    </p>
                  )}

                  <p className="mt-2 text-sm text-charcoal italic">
                    &quot;{f.comment || "Tidak ada komentar teks."}&quot;
                  </p>
                </div>

                <div className="mt-4 border-t border-cream-dark pt-2">
                  <p className="text-xs font-medium text-chocolate">
                    {f.profiles?.full_name || "Pelanggan"}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        )
      )}

      {/* Modal Handle Complaint */}
      {selectedComplaint && (
        <Modal
          open={!!selectedComplaint}
          onClose={() => setSelectedComplaint(null)}
          title="Tanggapi Komplain Pelanggan"
          description={`Pelanggan: ${selectedComplaint.profiles?.full_name} (${selectedComplaint.category})`}
        >
          <form onSubmit={handleSaveComplaint} className="space-y-4">
            <Field label="Status Penanganan">
              <Select
                value={statusVal}
                onChange={(e) =>
                  setStatusVal(e.target.value as "new" | "in_review" | "responded" | "resolved")
                }
              >
                <option value="new">New (Baru Masuk)</option>
                <option value="in_review">In Review (Sedang Ditinjau)</option>
                <option value="responded">Responded (Sudah Dibalas)</option>
                <option value="resolved">Resolved (Selesai)</option>
              </Select>
            </Field>

            <Field label="Tanggapan / Solusi untuk Pelanggan">
              <Textarea
                placeholder="Tuliskan jawaban ramah atau konfirmasi solusi komplain untuk pelanggan..."
                rows={3}
                value={responseVal}
                onChange={(e) => setResponseVal(e.target.value)}
              />
            </Field>

            <Field label="Catatan Internal Owner (Rahasia)">
              <Textarea
                placeholder="Catatan internal penyebab masalah atau instruksi perbaikan kualitas produksi..."
                rows={2}
                value={notesVal}
                onChange={(e) => setNotesVal(e.target.value)}
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setSelectedComplaint(null)}>
                Batal
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Menyimpan..." : "Simpan Tanggapan"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
