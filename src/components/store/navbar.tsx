"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CakeSlice, ShoppingCart, User, Menu, X, Shield } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { Button } from "@/components/ui/button";

interface StoreNavbarProps {
  user?: {
    id: string;
    email?: string;
    role: "admin" | "customer";
    fullName: string;
  } | null;
}

export function StoreNavbar({ user }: StoreNavbarProps) {
  const pathname = usePathname();
  const { totalItems } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const navLinks = [
    { href: "/", label: "Beranda" },
    { href: "/catalog", label: "Menu & Katalog" },
    { href: "/#canteen-info", label: "Pickup & Antar" },
    { href: "/contact", label: "Kontak & Feedback" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-caramel/20 bg-cream/95 backdrop-blur supports-[backdrop-filter]:bg-cream/80">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-chocolate text-cream shadow-sm">
            <CakeSlice className="h-5 w-5 text-caramel" />
          </div>
          <div>
            <span className="font-display text-xl font-bold tracking-tight text-chocolate">
              Nomibites
            </span>
            <span className="block text-[10px] uppercase tracking-wider text-mutedbrown">
              Sweet treats after class
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex md:items-center md:gap-7">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-medium transition-colors hover:text-caramel ${
                  active ? "font-semibold text-chocolate" : "text-charcoal/80"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {/* Cart Pill */}
          <Link href="/cart">
            <button className="relative flex items-center gap-2 rounded-full border border-caramel/30 bg-white px-3.5 py-1.5 text-sm font-medium text-chocolate shadow-sm transition hover:border-caramel hover:bg-softbeige/30">
              <ShoppingCart className="h-4 w-4 text-caramel" />
              <span>Keranjang</span>
              {totalItems > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-caramel text-xs font-bold text-white">
                  {totalItems}
                </span>
              )}
            </button>
          </Link>

          {/* User Auth / Admin link */}
          {user ? (
            <div className="flex items-center gap-2">
              {user.role === "admin" && (
                <Link href="/admin">
                  <Button variant="secondary" size="sm" className="gap-1.5">
                    <Shield className="h-3.5 w-3.5 text-chocolate" />
                    Admin Area
                  </Button>
                </Link>
              )}
              <Link href="/account">
                <Button variant="outline" size="sm" className="gap-1.5">
                  <User className="h-3.5 w-3.5 text-caramel" />
                  {user.fullName || "Akun Saya"}
                </Button>
              </Link>
            </div>
          ) : (
            <Link href="/login">
              <Button size="sm">Masuk / Daftar</Button>
            </Link>
          )}
        </div>

        {/* Mobile Menu Button */}
        <div className="flex items-center gap-2 md:hidden">
          <Link href="/cart" className="relative p-2 text-chocolate">
            <ShoppingCart className="h-5 w-5" />
            {totalItems > 0 && (
              <span className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center rounded-full bg-caramel text-[10px] font-bold text-white">
                {totalItems}
              </span>
            )}
          </Link>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="rounded-lg p-2 text-chocolate hover:bg-softbeige"
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-b border-caramel/20 bg-cream px-4 pb-5 pt-2 md:hidden">
          <nav className="flex flex-col space-y-3">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-medium text-chocolate hover:bg-softbeige"
              >
                {link.label}
              </Link>
            ))}
            <div className="border-t border-caramel/20 pt-3 flex flex-col gap-2">
              {user ? (
                <>
                  {user.role === "admin" && (
                    <Link
                      href="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-md bg-chocolate px-3 py-2 text-sm font-medium text-cream"
                    >
                      <Shield className="h-4 w-4 text-caramel" /> Ke Dashboard Admin
                    </Link>
                  )}
                  <Link
                    href="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 rounded-md bg-white border border-caramel/30 px-3 py-2 text-sm font-medium text-chocolate"
                  >
                    <User className="h-4 w-4 text-caramel" /> Akun Saya ({user.fullName})
                  </Link>
                </>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-md bg-chocolate px-3 py-2 text-center text-sm font-medium text-cream"
                >
                  Masuk / Daftar Akun
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
