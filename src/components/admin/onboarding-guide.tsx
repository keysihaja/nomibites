"use client";

import * as React from "react";
import Link from "next/link";
import {
  Wheat,
  BookOpen,
  Factory,
  Wallet,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  X,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "nomibites_admin_onboarding_v1";

interface OnboardingStep {
  title: string;
  subtitle: string;
  description: string;
  tips: string[];
  icon: React.ComponentType<{ className?: string }>;
  ctaLabel?: string;
  ctaHref?: string;
}

const STEPS: OnboardingStep[] = [
  {
    title: "Selamat Datang di Panel Admin Nomibites!",
    subtitle: "Panduan singkat untuk pengguna baru (bisa dilewati kapan saja)",
    description:
      "Panel ini dirancang khusus agar pengelolaan dapur dan toko Nomibites lebih mudah. Alur kerjanya cukup mengikuti 4 langkah berurutan:",
    tips: [
      "1. Catat stok Bahan Baku yang ada di dapur.",
      "2. Buat Resep Produk untuk setiap varian kue/cookies.",
      "3. Gunakan Kalkulator Produksi sebelum mulai memanggang.",
      "4. Pantau Pesanan & Keuangan yang otomatis terhitung.",
    ],
    icon: Sparkles,
  },
  {
    title: "Langkah 1 & 2: Bahan Baku & Resep",
    subtitle: "Menu: Bahan Baku & Resep Produk",
    description:
      "Masukkan daftar bahan baku yang dipakai (misalnya tepung, gula, cokelat, butter) beserta satuan dan batas stok minimumnya. Setelah itu, buat resep untuk tiap produk.",
    tips: [
      "Gunakan tombol 'Stock In' saat Anda baru belanja bahan baku.",
      "Jika stok menipis di bawah batas minimum, sistem otomatis memberi tanda 'Low Stock'.",
      "Di menu Resep Produk, atur takaran bahan untuk 1 batch (loyang/pack).",
    ],
    icon: Wheat,
    ctaLabel: "Lihat Menu Bahan Baku",
    ctaHref: "/admin/inventory",
  },
  {
    title: "Langkah 3: Kalkulator Bahan & Produksi",
    subtitle: "Menu: Produksi",
    description:
      "Bingung butuh berapa gram tepung atau cokelat untuk membuat beberapa batch? Cukup pilih produk dan masukkan target produksi, sistem akan menghitung semuanya otomatis.",
    tips: [
      "Sistem langsung membandingkan kebutuhan resep dengan stok di dapur.",
      "Jika ada bahan yang kurang, jumlah kekurangannya langsung ditampilkan.",
      "Saat produksi selesai, stok bahan otomatis berkurang dan stok produk jadi otomatis bertambah.",
    ],
    icon: Factory,
    ctaLabel: "Coba Kalkulator Produksi",
    ctaHref: "/admin/production",
  },
  {
    title: "Langkah 4: Pesanan, Keuangan & Spreadsheet",
    subtitle: "Menu: Penjualan, Keuangan & Pengaturan",
    description:
      "Setiap pesanan yang masuk dan dikonfirmasi otomatis mengurangi stok produk jadi dan mencatat pemasukan. Anda juga bisa memantau database lewat Google Spreadsheet.",
    tips: [
      "Buka menu Keuangan untuk melihat pemasukan, pengeluaran, dan akses langsung Spreadsheet Keuangan.",
      "Buka menu Pengaturan Toko untuk mengatur WhatsApp, rekening bank, dan sinkronisasi Spreadsheet.",
      "Anda dapat membuka kembali panduan ini kapan saja melalui tombol 'Panduan Awal' di Dashboard.",
    ],
    icon: Wallet,
    ctaLabel: "Buka Menu Keuangan",
    ctaHref: "/admin/finance",
  },
];

interface OnboardingGuideProps {
  open: boolean;
  onClose: () => void;
}

export function OnboardingGuide({ open, onClose }: OnboardingGuideProps) {
  const [stepIndex, setStepIndex] = React.useState(0);

  React.useEffect(() => {
    if (open) setStepIndex(0);
  }, [open]);

  if (!open) return null;

  const current = STEPS[stepIndex];
  const Icon = current.icon;
  const isLast = stepIndex === STEPS.length - 1;

  const finish = () => {
    try {
      localStorage.setItem(STORAGE_KEY, "done");
    } catch {}
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-caramel/30 bg-white shadow-2xl">
        {/* Top Banner */}
        <div className="flex items-start justify-between bg-chocolate px-6 py-5 text-cream">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-caramel text-white shadow-sm">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-caramel">
                Panduan Awal • Langkah {stepIndex + 1} dari {STEPS.length}
              </p>
              <h2 id="onboarding-title" className="font-display text-lg font-bold text-white">
                {current.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={finish}
            className="rounded-lg p-1 text-cream/70 hover:bg-white/10 hover:text-white transition"
            aria-label="Tutup panduan"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 px-6 py-5">
          <p className="text-xs font-semibold text-caramel">{current.subtitle}</p>
          <p className="text-sm leading-relaxed text-chocolate/90">{current.description}</p>

          <div className="space-y-2 rounded-xl border border-caramel/20 bg-cream/60 p-4">
            {current.tips.map((tip, i) => (
              <div key={i} className="flex items-start gap-2.5 text-xs text-chocolate">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-caramel" />
                <span>{tip}</span>
              </div>
            ))}
          </div>

          {current.ctaHref && current.ctaLabel && (
            <div className="pt-1">
              <Link href={current.ctaHref} onClick={finish}>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full border-caramel/40 text-chocolate hover:bg-cream text-xs"
                >
                  <BookOpen className="mr-1.5 h-3.5 w-3.5 text-caramel" />
                  {current.ctaLabel}
                </Button>
              </Link>
            </div>
          )}

          {/* Progress Dots */}
          <div className="flex items-center justify-center gap-1.5 pt-1">
            {STEPS.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setStepIndex(idx)}
                aria-label={`Langkah ${idx + 1}`}
                className={`h-2 rounded-full transition-all ${
                  idx === stepIndex ? "w-6 bg-caramel" : "w-2 bg-caramel/25 hover:bg-caramel/50"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-cream-dark bg-cream/40 px-6 py-3.5">
          <button
            type="button"
            onClick={finish}
            className="text-xs font-medium text-mutedbrown hover:text-chocolate hover:underline"
          >
            Lewati Panduan
          </button>

          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="text-xs"
              >
                <ChevronLeft className="mr-1 h-3.5 w-3.5" />
                Sebelumnya
              </Button>
            )}
            {isLast ? (
              <Button
                type="button"
                size="sm"
                onClick={finish}
                className="bg-chocolate hover:bg-chocolate/90 text-white text-xs"
              >
                Mulai Gunakan
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={() => setStepIndex((i) => Math.min(STEPS.length - 1, i + 1))}
                className="bg-caramel hover:bg-caramel-dark text-white text-xs"
              >
                Lanjut
                <ChevronRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function useAutoOnboarding() {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    try {
      const done = localStorage.getItem(STORAGE_KEY);
      if (!done) {
        setOpen(true);
      }
    } catch {}
  }, []);

  return { open, setOpen };
}
