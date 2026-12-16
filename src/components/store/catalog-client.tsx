"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  CakeSlice,
  Check,
  Cookie,
  MessageCircle,
  Search,
  ShoppingCart,
  SlidersHorizontal,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { useCart } from "@/lib/cart-context";
import { useToast } from "@/components/ui/toast";
import { formatIDR } from "@/lib/utils";
import type { Product, ProductCategory } from "@/types/database";

interface CatalogClientProps {
  products: (Product & { product_categories?: { name: string } | null })[];
  categories: ProductCategory[];
  whatsapp?: string;
}

type SortOption = "default" | "price-asc" | "price-desc" | "name";

export function CatalogClient({
  products,
  categories,
  whatsapp,
}: CatalogClientProps) {
  const { addItem } = useCart();
  const { toast } = useToast();
  const [selectedCategory, setSelectedCategory] = React.useState<string>("all");
  const [search, setSearch] = React.useState("");
  const [sort, setSort] = React.useState<SortOption>("default");
  const [justAdded, setJustAdded] = React.useState<string | null>(null);

  const waNumber = whatsapp?.replace(/[^0-9]/g, "") || "6281239982218";
  const waAskCookies = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    "Halo Nomibites! Saya mau tanya harga menu cookies."
  )}`;

  const filtered = React.useMemo(() => {
    const result = products.filter((product) => {
      const matchesCategory =
        selectedCategory === "all" ||
        product.category_id === selectedCategory ||
        product.product_categories?.name?.toLowerCase() ===
          selectedCategory.toLowerCase();
      const keyword = search.trim().toLowerCase();
      const matchesSearch =
        !keyword ||
        product.name.toLowerCase().includes(keyword) ||
        (product.variant ?? "").toLowerCase().includes(keyword) ||
        (product.description ?? "").toLowerCase().includes(keyword) ||
        (product.product_categories?.name ?? "").toLowerCase().includes(keyword);
      return matchesCategory && matchesSearch;
    });

    switch (sort) {
      case "price-asc":
        return [...result].sort((a, b) => {
          if (a.selling_price === 0) return 1;
          if (b.selling_price === 0) return -1;
          return a.selling_price - b.selling_price;
        });
      case "price-desc":
        return [...result].sort((a, b) => b.selling_price - a.selling_price);
      case "name":
        return [...result].sort((a, b) => a.name.localeCompare(b.name));
      default:
        return result;
    }
  }, [products, selectedCategory, search, sort]);

  const handleAddToCart = (product: Product) => {
    if (!product.is_available) {
      toast({
        title: "Menu belum tersedia",
        description: "Varian ini sedang habis atau belum dibuka untuk pemesanan.",
        variant: "error",
      });
      return;
    }
    if ((product.stock_qty ?? 0) <= 0) {
      toast({
        title: "Stok habis",
        description: `Maaf, stok ${product.name} saat ini sedang habis.`,
        variant: "error",
      });
      return;
    }
    if (product.selling_price <= 0) {
      toast({
        title: "Harga belum ditentukan",
        description:
          "Harga menu ini masih dihitung. Silakan tanya admin lewat WhatsApp.",
        variant: "error",
      });
      return;
    }

    addItem({
      productId: product.id,
      name: product.name,
      variant: product.variant,
      price: product.selling_price,
      quantity: 1,
      maxStock: product.stock_qty ?? 0,
    });

    setJustAdded(product.id);
    window.setTimeout(() => setJustAdded(null), 1500);

    toast({
      title: "Ditambahkan ke keranjang",
      description: `${product.name} berhasil dimasukkan ke keranjang.`,
      variant: "success",
    });
  };

  return (
    <div className="space-y-8">
      {/* Filters */}
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedCategory("all")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              selectedCategory === "all"
                ? "bg-chocolate text-cream shadow-sm"
                : "border border-caramel/30 bg-white text-chocolate hover:bg-cream-dark"
            }`}
          >
            Semua Menu ({products.length})
          </button>
          {categories.map((category) => {
            const count = products.filter(
              (p) =>
                p.category_id === category.id ||
                p.product_categories?.name?.toLowerCase() ===
                  category.name.toLowerCase()
            ).length;
            return (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  selectedCategory === category.id
                    ? "bg-chocolate text-cream shadow-sm"
                    : "border border-caramel/30 bg-white text-chocolate hover:bg-cream-dark"
                }`}
              >
                {category.name} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedbrown" />
            <Input
              placeholder="Cari brownies, cookies..."
              className="bg-white pl-9"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-caramel" />
            <Select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortOption)}
              className="w-44 bg-white text-xs"
            >
              <option value="default">Urutan default</option>
              <option value="price-asc">Harga terendah</option>
              <option value="price-desc">Harga tertinggi</option>
              <option value="name">Nama A-Z</option>
            </Select>
          </div>
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-caramel/20 bg-white p-12 text-center text-cocoa">
          <CakeSlice className="mx-auto h-12 w-12 text-caramel/40" />
          <p className="mt-3 text-base font-semibold text-chocolate">
            Tidak ada menu yang sesuai.
          </p>
          <p className="mt-1 text-xs">
            Coba kata kunci lain atau pilih kategori yang berbeda.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => {
            const outOfStock =
              !product.is_available || (product.stock_qty ?? 0) <= 0;
            const hasPrice = product.selling_price > 0;
            const isCookies =
              product.product_categories?.name?.toLowerCase() === "cookies";

            return (
              <Card
                key={product.id}
                className="flex flex-col justify-between overflow-hidden rounded-3xl transition-all duration-200 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="relative flex aspect-[4/3] items-center justify-center border-b border-caramel/20 bg-gradient-to-br from-cream-dark to-cream p-6">
                  <div className="absolute left-3 top-3">
                    <span className="rounded-full bg-chocolate px-2.5 py-0.5 text-[11px] font-bold text-white">
                      {product.product_categories?.name || "Menu"}
                    </span>
                  </div>
                  <div className="absolute right-3 top-3">
                    {outOfStock ? (
                      <span className="rounded-full border border-rose-200 bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-800">
                        Stok habis
                      </span>
                    ) : (product.stock_qty ?? 0) <= 5 ? (
                      <span className="rounded-full border border-amber-200 bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                        Sisa {product.stock_qty} pcs
                      </span>
                    ) : (
                      <span className="rounded-full border border-emerald-200 bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                        Tersedia ({product.stock_qty} pcs)
                      </span>
                    )}
                  </div>

                  {product.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="h-full w-full rounded-2xl object-cover"
                    />
                  ) : (
                    <div className="text-center">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-caramel/20 bg-white text-chocolate shadow-sm">
                        {isCookies ? (
                          <Cookie className="h-8 w-8 text-caramel" />
                        ) : (
                          <CakeSlice className="h-8 w-8 text-caramel" />
                        )}
                      </div>
                      <span className="mt-3 inline-block rounded-full border border-caramel/30 bg-caramel/10 px-3 py-0.5 text-xs font-semibold text-chocolate">
                        {product.variant || "Satuan"}
                      </span>
                    </div>
                  )}
                </div>

                <CardContent className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <Link href={`/products/${product.id}`} className="hover:underline">
                      <h3 className="font-display text-lg font-bold text-chocolate">
                        {product.name}
                      </h3>
                    </Link>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-cocoa">
                      {product.description ||
                        "Camilan manis homemade dari Nomibites."}
                    </p>
                  </div>

                  <div className="mt-6 border-t border-cream-dark pt-3">
                    <div className="mb-3 flex items-end justify-between gap-2">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-mutedbrown">
                          Harga satuan
                        </span>
                        <p className="font-display text-lg font-bold text-chocolate">
                          {hasPrice ? formatIDR(product.selling_price) : "Harga menyusul"}
                        </p>
                      </div>
                      <span className="pb-1 text-[11px] text-mutedbrown">
                        per pcs
                      </span>
                    </div>

                    {!hasPrice && (
                      <p className="mb-3 flex items-start gap-1.5 rounded-lg bg-amber-50 p-2 text-[11px] leading-relaxed text-amber-800">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        Harga cookies masih dihitung (sekitar belasan ribu).
                        Tanya admin untuk info terbaru.
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <Link href={`/products/${product.id}`} className="w-full">
                        <Button variant="secondary" size="sm" className="w-full">
                          Detail
                        </Button>
                      </Link>

                      {hasPrice ? (
                        <Button
                          size="sm"
                          disabled={outOfStock}
                          onClick={() => handleAddToCart(product)}
                          className={`gap-1.5 ${
                            outOfStock
                              ? "cursor-not-allowed bg-mutedbrown/20 text-mutedbrown hover:bg-mutedbrown/20"
                              : ""
                          }`}
                        >
                          {justAdded === product.id ? (
                            <>
                              <Check className="h-3.5 w-3.5" /> Masuk!
                            </>
                          ) : (
                            <>
                              <ShoppingCart className="h-3.5 w-3.5" />
                              {outOfStock ? "Habis" : "+ Keranjang"}
                            </>
                          )}
                        </Button>
                      ) : (
                        <a
                          href={waAskCookies}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full"
                        >
                          <Button size="sm" className="w-full gap-1.5">
                            <MessageCircle className="h-3.5 w-3.5" />
                            Tanya Harga
                          </Button>
                        </a>
                      )}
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
