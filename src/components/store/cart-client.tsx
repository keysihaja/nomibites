"use client";

import * as React from "react";
import Link from "next/link";
import { CakeSlice, ShoppingCart, Trash2, ArrowRight, Plus, Minus, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useCart } from "@/lib/cart-context";
import { formatIDR } from "@/lib/utils";

export function CartClient() {
  const { items, updateQuantity, removeItem, clearCart, subtotal, totalItems } = useCart();

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-caramel/30 bg-white p-12 text-center">
        <ShoppingCart className="mx-auto h-14 w-14 text-caramel/40" />
        <h2 className="mt-4 font-display text-2xl font-bold text-chocolate">
          Keranjang Belanja Masih Kosong
        </h2>
        <p className="mt-1 text-sm text-mutedbrown">
          Yuk pilih Whole Fudgy Brownies atau Fudgy Brownies in Pieces di katalog menu.
        </p>
        <div className="mt-6">
          <Link href="/catalog">
            <Button size="lg" className="gap-2">
              Lihat Menu & Katalog <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      {/* Items list */}
      <div className="lg:col-span-8 space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-mutedbrown">
            Ada <strong className="text-chocolate">{totalItems}</strong> item dalam keranjangmu
          </p>
          <Button variant="ghost" size="sm" onClick={clearCart} className="text-xs text-red-500">
            Kosongkan Keranjang
          </Button>
        </div>

        <div className="divide-y divide-cream-dark rounded-2xl border border-caramel/20 bg-white shadow-sm overflow-hidden">
          {items.map((item) => (
            <div key={item.productId} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cream border border-caramel/20 text-chocolate shrink-0">
                  <CakeSlice className="h-6 w-6 text-caramel" />
                </div>
                <div>
                  <h4 className="font-display text-base font-bold text-chocolate">{item.name}</h4>
                  <p className="text-xs text-mutedbrown">{item.variant || "Bakery"} • {formatIDR(item.price)} / pcs</p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-6 border-t sm:border-t-0 pt-2 sm:pt-0">
                {/* Quantity */}
                <div className="flex flex-col items-center sm:items-end gap-1">
                  <div className="flex items-center rounded-lg border border-caramel/30 bg-cream/40 p-1">
                    <button
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      className="rounded p-1 text-chocolate hover:bg-cream transition"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-xs font-bold text-chocolate">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      disabled={item.maxStock !== undefined && item.maxStock !== null && item.quantity >= item.maxStock}
                      className="rounded p-1 text-chocolate hover:bg-cream transition disabled:opacity-40"
                      title={item.maxStock && item.quantity >= item.maxStock ? "Mencapai batas stok tersedia" : undefined}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {item.maxStock !== undefined && item.maxStock !== null && item.quantity >= item.maxStock && (
                    <span className="text-[10px] text-amber-700 font-medium">Maks. {item.maxStock} pcs</span>
                  )}
                </div>

                {/* Subtotal line */}
                <span className="font-display text-sm font-bold text-chocolate w-28 text-right">
                  {formatIDR(item.price * item.quantity)}
                </span>

                {/* Remove */}
                <button
                  onClick={() => removeItem(item.productId)}
                  className="rounded p-1 text-mutedbrown hover:text-red-600 transition"
                  title="Hapus"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <Link
          href="/catalog"
          className="inline-flex items-center gap-2 text-xs font-semibold text-chocolate hover:text-caramel transition pt-2"
        >
          <ArrowLeft className="h-4 w-4" /> Lanjut Pilih Menu Lain
        </Link>
      </div>

      {/* Summary card */}
      <div className="lg:col-span-4">
        <Card className="p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-chocolate border-b border-cream-dark pb-3">
            Ringkasan Pesanan
          </h3>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-mutedbrown">
              <span>Subtotal Produk</span>
              <span className="font-semibold text-charcoal">{formatIDR(subtotal)}</span>
            </div>
            <div className="flex justify-between text-mutedbrown">
              <span>Biaya Pengiriman</span>
              <span className="text-xs text-charcoal">Disesuaikan saat checkout</span>
            </div>
          </div>

          <div className="border-t border-cream-dark pt-3 flex justify-between items-baseline">
            <span className="font-semibold text-chocolate">Estimasi Total:</span>
            <span className="font-display text-2xl font-bold text-chocolate">
              {formatIDR(subtotal)}
            </span>
          </div>

          <Link href="/checkout" className="block pt-2">
            <Button size="lg" className="w-full gap-2 shadow-md">
              Lanjut ke Checkout <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>

          <p className="text-[11px] text-center text-mutedbrown">
            Pembayaran dapat dilakukan melalui transfer manual atau tunai saat pengambilan (pickup).
          </p>
        </Card>
      </div>
    </div>
  );
}
