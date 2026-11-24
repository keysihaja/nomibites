"use client";

import * as React from "react";
import Link from "next/link";
import { CakeSlice, ShoppingCart, Search, Check, AlertCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/card";
import { useCart } from "@/lib/cart-context";
import { useToast } from "@/components/ui/toast";
import { formatIDR } from "@/lib/utils";
import type { Product, ProductCategory } from "@/types/database";

interface CatalogClientProps {
  products: (Product & { product_categories?: { name: string } | null })[];
  categories: ProductCategory[];
}

export function CatalogClient({ products, categories }: CatalogClientProps) {
  const { addItem } = useCart();
  const { toast } = useToast();
  const [selectedCategory, setSelectedCategory] = React.useState<string>("all");
  const [search, setSearch] = React.useState("");

  const filtered = products.filter((p) => {
    const matchesCat =
      selectedCategory === "all" ||
      p.category_id === selectedCategory ||
      p.product_categories?.name?.toLowerCase() === selectedCategory.toLowerCase();
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.variant && p.variant.toLowerCase().includes(search.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  const handleAddToCart = (p: Product) => {
    if (!p.is_available) {
      toast({
        title: "Produk belum tersedia",
        description: "Varian ini sedang habis atau belum dibuka untuk pemesanan.",
        variant: "error",
      });
      return;
    }
    const currentStock = p.stock_qty ?? 0;
    if (currentStock <= 0) {
      toast({
        title: "Stok Habis",
        description: `Maaf, stok ${p.name} saat ini sedang habis.`,
        variant: "error",
      });
      return;
    }
    if (p.selling_price <= 0) {
      toast({
        title: "Harga belum ditentukan",
        description: "Admin masih menghitung HPP varian ini.",
        variant: "error",
      });
      return;
    }

    addItem({
      productId: p.id,
      name: p.name,
      variant: p.variant,
      price: p.selling_price,
      quantity: 1,
      maxStock: currentStock,
    });

    toast({
      title: "Ditambahkan ke keranjang!",
      description: `${p.name} berhasil dimasukkan ke keranjang belanja.`,
      variant: "success",
    });
  };

  return (
    <div className="space-y-8">
      {/* Search and Category Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedCategory("all")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              selectedCategory === "all"
                ? "bg-chocolate text-cream shadow-sm"
                : "border border-caramel/30 bg-white text-charcoal hover:bg-cream"
            }`}
          >
            Semua Menu ({products.length})
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                selectedCategory === c.id
                  ? "bg-chocolate text-cream shadow-sm"
                  : "border border-caramel/30 bg-white text-charcoal hover:bg-cream"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative max-w-xs w-full">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-mutedbrown" />
          <Input
            placeholder="Cari brownies, cookies..."
            className="pl-9 bg-white"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-caramel/20 bg-white p-12 text-center text-mutedbrown">
          <CakeSlice className="mx-auto h-12 w-12 text-caramel/40" />
          <p className="mt-3 text-base font-semibold text-chocolate">
            Tidak ada produk yang sesuai filter.
          </p>
          <p className="mt-1 text-xs">Coba ganti kata kunci pencarian atau pilih kategori lain.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => {
            const isOutOfStock = !p.is_available || (p.stock_qty !== null && p.stock_qty <= 0);
            const canOrder = !isOutOfStock && p.selling_price > 0;
            const stock = p.stock_qty ?? 0;

            return (
              <Card
                key={p.id}
                className="flex flex-col justify-between overflow-hidden transition-all duration-200 hover:shadow-lg"
              >
                {/* Visual Header */}
                <div className="relative aspect-[4/3] bg-gradient-to-br from-cream to-softbeige flex items-center justify-center p-6 border-b border-caramel/20">
                  <div className="text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-sm border border-caramel/20 text-chocolate">
                      <CakeSlice className="h-8 w-8 text-caramel" />
                    </div>
                    <span className="mt-3 inline-block rounded-full bg-caramel/10 border border-caramel/30 px-3 py-0.5 text-xs font-semibold text-chocolate">
                      {p.variant || p.product_categories?.name || "Bakery"}
                    </span>
                  </div>

                  <div className="absolute right-3 top-3">
                    {isOutOfStock ? (
                      <span className="rounded-full bg-rose-100 border border-rose-200 px-2.5 py-0.5 text-[11px] font-bold text-rose-800">
                        Stok Habis
                      </span>
                    ) : stock <= 5 ? (
                      <span className="rounded-full bg-amber-100 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                        Sisa {stock} pcs
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-100 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                        Tersedia ({stock} pcs)
                      </span>
                    )}
                  </div>
                </div>

                {/* Content */}
                <CardContent className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <Link href={`/products/${p.id}`} className="hover:underline">
                      <h3 className="font-display text-lg font-bold text-chocolate">
                        {p.name}
                      </h3>
                    </Link>
                    <p className="mt-1 text-xs text-mutedbrown line-clamp-2 leading-relaxed">
                      {p.description || "Fresh homemade baking Bites Numi."}
                    </p>
                  </div>

                  <div className="mt-6 border-t border-cream-dark pt-3">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-mutedbrown">
                          Harga Satuan
                        </span>
                        <p className="font-display text-lg font-bold text-chocolate">
                          {p.selling_price > 0 ? formatIDR(p.selling_price) : "Harga dihitung"}
                        </p>
                      </div>

                      <span className="text-xs text-mutedbrown font-medium">
                        {isOutOfStock ? (
                          <span className="text-rose-600 font-semibold">Stok Habis</span>
                        ) : (
                          <span>Stok: {stock} pcs</span>
                        )}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Link href={`/products/${p.id}`} className="w-full">
                        <Button variant="secondary" size="sm" className="w-full">
                          Detail
                        </Button>
                      </Link>

                      <Button
                        size="sm"
                        disabled={!canOrder}
                        onClick={() => handleAddToCart(p)}
                        className={`gap-1.5 ${isOutOfStock ? "bg-mutedbrown/20 text-mutedbrown cursor-not-allowed hover:bg-mutedbrown/20" : ""}`}
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        {isOutOfStock ? "Habis" : "+ Keranjang"}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
