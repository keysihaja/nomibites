"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Wheat,
  BookOpen,
  Factory,
  Boxes,
  History,
  ShoppingCart,
  Store,
  CakeSlice,
  Settings,
  Wallet,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from "lucide-react";
import { useState } from "react";
import { logout } from "@/lib/actions/auth";

// Core MVP Menu (Section 8)
const CORE_NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/inventory", label: "Bahan Baku", icon: Wheat },
  { href: "/admin/recipes", label: "Resep Produk", icon: BookOpen },
  { href: "/admin/production", label: "Produksi", icon: Factory },
  { href: "/admin/finished-goods", label: "Stok Produk Jadi", icon: Boxes },
  { href: "/admin/movements", label: "Riwayat Stok", icon: History },
];

const SECONDARY_NAV_ITEMS = [
  { href: "/admin/sales", label: "Penjualan & Pesanan", icon: ShoppingCart },
  { href: "/admin/finance", label: "Keuangan", icon: Wallet },
  { href: "/admin/consignment", label: "Konsinyasi Kantin", icon: Store },
  { href: "/admin/products", label: "Katalog Produk", icon: CakeSlice },
  { href: "/admin/settings", label: "Pengaturan Toko", icon: Settings },
];

interface SidebarProps {
  userName: string;
}

export function AdminSidebar({ userName }: SidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const renderNavSection = (items: typeof CORE_NAV_ITEMS) => (
    <div className="space-y-1">
      {items.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-150",
              active
                ? "bg-caramel text-white shadow-sm"
                : "text-cream/80 hover:bg-white/10 hover:text-white"
            )}
          >
            <Icon className="h-4.5 w-4.5 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </div>
  );

  const nav = (
    <nav className="flex-1 space-y-6 overflow-y-auto px-4 py-5">
      <div>
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-caramel/90">
          Manajemen Utama
        </p>
        {renderNavSection(CORE_NAV_ITEMS)}
      </div>

      <div>
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-cream/40">
          Penjualan & Operasional
        </p>
        {renderNavSection(SECONDARY_NAV_ITEMS)}
      </div>

      <div className="pt-2">
        <Link
          href="/"
          target="_blank"
          className="flex items-center justify-between rounded-xl border border-caramel/30 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-cream/90 hover:bg-white/10 transition"
        >
          <span>Kunjungi Toko Online</span>
          <ExternalLink className="h-3.5 w-3.5 text-caramel" />
        </Link>
      </div>
    </nav>
  );

  const footer = (
    <div className="border-t border-white/10 p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="truncate text-sm font-bold text-cream">{userName}</p>
          <span className="inline-block rounded-full bg-caramel/20 px-2 py-0.5 text-[10px] font-semibold text-caramel">
            Admin / Owner
          </span>
        </div>
      </div>
      <form action={logout} className="mt-3">
        <button
          type="submit"
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-cream/70 hover:bg-white/10 hover:text-cream transition"
        >
          <LogOut className="h-4 w-4" /> Keluar (Sign Out)
        </button>
      </form>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between bg-chocolate px-4 py-3 border-b border-caramel/20 lg:hidden">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-caramel flex items-center justify-center font-bold text-chocolate text-xs shadow-xs">
            NB
          </div>
          <span className="font-display font-bold text-cream text-lg">Nomibites Admin</span>
        </div>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg p-1.5 text-cream hover:bg-white/10"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-72 flex-col bg-chocolate shadow-xl">
            <div className="flex h-16 items-center justify-between px-5 border-b border-white/10">
              <span className="font-display font-bold text-cream text-lg">Nomibites Admin</span>
              <button
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1 text-cream/80 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {nav}
            {footer}
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:inset-y-0 lg:fixed bg-chocolate border-r border-caramel/20">
        <div className="flex h-18 items-center gap-3 px-6 border-b border-white/10">
          <div className="h-9 w-9 rounded-xl bg-caramel flex items-center justify-center font-bold text-chocolate shadow-xs">
            NB
          </div>
          <div>
            <span className="font-display text-lg font-bold text-cream block leading-tight">
              Nomibites
            </span>
            <span className="text-[10px] uppercase font-bold tracking-wider text-caramel">
              ERP & Produksi UMKM
            </span>
          </div>
        </div>
        {nav}
        {footer}
      </aside>
    </>
  );
}
