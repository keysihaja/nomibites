"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  CakeSlice,
  BookOpen,
  Factory,
  Boxes,
  ShoppingCart,
  Store,
  Truck,
  Building2,
  Wallet,
  Users,
  MessageSquareWarning,
  Megaphone,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";
import { logout } from "@/lib/actions/auth";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Products", icon: CakeSlice },
  { href: "/admin/recipes", label: "Recipes & BOM", icon: BookOpen },
  { href: "/admin/production", label: "Production", icon: Factory },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes },
  { href: "/admin/sales", label: "Sales", icon: ShoppingCart },
  { href: "/admin/consignment", label: "Consignment", icon: Store },
  { href: "/admin/procurement", label: "Procurement", icon: Truck },
  { href: "/admin/suppliers", label: "Suppliers", icon: Building2 },
  { href: "/admin/finance", label: "Finance", icon: Wallet },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/feedback", label: "Feedback & Complaints", icon: MessageSquareWarning },
  { href: "/admin/promotions", label: "Promotions", icon: Megaphone },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

interface SidebarProps {
  userName: string;
}

export function AdminSidebar({ userName }: SidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const nav = (
    <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
      {NAV_ITEMS.map((item) => {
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
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-caramel/20 text-chocolate"
                : "text-cream/70 hover:bg-chocolate/60 hover:text-cream"
            )}
          >
            <Icon className="h-4.5 w-4.5 h-[18px] w-[18px] shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="border-t border-chocolate/60 p-4">
      <p className="truncate text-sm font-medium text-cream">{userName}</p>
      <p className="text-xs text-cream/60">Admin / Owner</p>
      <form action={logout} className="mt-3">
        <button
          type="submit"
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-cream/70 hover:bg-chocolate/60 hover:text-cream"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </form>
    </div>
  );

  return (
    <>
      {/* mobile top bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between bg-chocolate px-4 py-3 lg:hidden">
        <span className="font-display text-lg font-bold text-cream">Nomibites</span>
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="rounded-lg p-2 text-cream hover:bg-chocolate/60"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-charcoal/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 flex h-full w-72 flex-col bg-chocolate">
            <div className="px-5 py-4">
              <span className="font-display text-xl font-bold text-cream">Nomibites</span>
              <p className="text-xs text-cream/60">Bites Numi Admin</p>
            </div>
            {nav}
            {footer}
          </aside>
        </div>
      )}

      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-chocolate lg:flex">
        <div className="px-5 py-5">
          <Link href="/admin" className="block">
            <span className="font-display text-2xl font-bold text-cream">Nomibites</span>
            <p className="text-xs text-cream/60">Bites Numi Admin</p>
          </Link>
        </div>
        {nav}
        {footer}
      </aside>
    </>
  );
}
