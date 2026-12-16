"use client";

import * as React from "react";
import Link from "next/link";
import {
  ShoppingCart,
  Star,
  ArrowLeft,
  Plus,
  Minus,
  Store,
  MessageCircle,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useCart } from "@/lib/cart-context";
import { useToast } from "@/components/ui/toast";
import { formatIDR, formatDate } from "@/lib/utils";
import { ProductImage } from "@/components/store/product-image";
import {
  parseProductVariants,
  productUnitLabel,
  resolveProductFallbackImage,
  resolveProductImage,
} from "@/lib/menu/images";
import type { Product, Feedback } from "@/types/database";

interface ProductDetailProps {
  product: Product & { product_categories?: { name: string } | null };
  reviews: (Feedback & { profiles?: { full_name: string } | null })[];
  whatsapp?: string;
}

export function ProductDetailClient({
  product,
  reviews,
  whatsapp,
}: ProductDetailProps) {
  const { addItem } = useCart();
  const { toast } = useToast();
  const variantOptions = React.useMemo(
    () => parseProductVariants(product.variant),
    [product.variant]
  );
  const [selectedVariant, setSelectedVariant] = React.useState<string>(
    variantOptions[0] ?? product.variant ?? ""
  );
  const [qty, setQty] = React.useState(1);

  const stock = product.stock_qty ?? 0;
  const isOutOfStock = !product.is_available || stock <= 0;
  const hasPrice = product.selling_price > 0;
  const canOrder = !isOutOfStock && hasPrice;
  const isCookies =
    product.product_categories?.name?.toLowerCase() === "cookies";
  const imageSrc = resolveProductImage(product);
  const fallbackImageSrc = resolveProductFallbackImage(product);
  const unitLabel = productUnitLabel(product);

  const waNumber = whatsapp?.replace(/[^0-9]/g, "") || "6281239982218";
  const waAskUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    `Halo Nomibites! Saya mau tanya harga ${product.name}${selectedVariant ? ` (${selectedVariant})` : ""}.`
  )}`;

  const handleAddToCart = () => {
    if (!canOrder) return;
    if (stock <= 0) {
      toast({
        title: "Stok Habis",
        description: "Maaf, stok produk ini sedang habis.",
        variant: "error",
      });
      return;
    }
    const chosenVariant = selectedVariant || product.variant;
    addItem({
      productId: product.id,
      name: product.name,
      variant: chosenVariant,
      price: product.selling_price,
      quantity: qty,
      maxStock: stock,
      imageUrl: imageSrc,
    });
    toast({
      title: "Berhasil ditambahkan!",
      description: `${qty}x ${product.name}${chosenVariant ? ` (${chosenVariant})` : ""} dimasukkan ke keranjang.`,
      variant: "success",
    });
  };

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  return (
    <div className="space-y-10">
      <Link
        href="/catalog"
        className="inline-flex items-center gap-2 text-xs font-semibold text-chocolate hover:text-caramel transition"
      >
        <ArrowLeft className="h-4 w-4" /> Kembali ke Katalog
      </Link>

      <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
        {/* Product Visual */}
        <div className="aspect-square w-full rounded-2xl border border-caramel/20 bg-gradient-to-br from-cream to-cream-dark p-8 flex flex-col items-center justify-center text-center shadow-sm">
          <ProductImage
            src={imageSrc}
            fallbackSrc={fallbackImageSrc}
            alt={product.name}
            isCookies={isCookies}
            fallbackLabel={selectedVariant || product.product_categories?.name || "Menu"}
            variant="detail"
            className="h-full w-full rounded-xl object-cover"
          />
        </div>

        {/* Product Info & Order Action */}
        <div className="flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase tracking-wider text-mutedbrown font-semibold">
                {product.product_categories?.name || "Menu Satuan"}
              </span>
              {avgRating && (
                <div className="flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700 border border-amber-200">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  {avgRating} ({reviews.length} ulasan)
                </div>
              )}
            </div>

            <h1 className="font-display text-3xl font-bold text-chocolate sm:text-4xl">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-3">
              <span className="font-display text-3xl font-bold text-chocolate">
                {hasPrice ? formatIDR(product.selling_price) : "Harga menyusul"}
              </span>
              {hasPrice && (
                <span className="text-xs font-medium text-mutedbrown">
                  {unitLabel}
                </span>
              )}
              {isOutOfStock ? (
                <span className="rounded-full bg-rose-100 border border-rose-200 px-3 py-0.5 text-xs font-bold text-rose-800">
                  Stok Habis
                </span>
              ) : stock <= 5 ? (
                <span className="rounded-full bg-amber-100 border border-amber-200 px-3 py-0.5 text-xs font-semibold text-amber-800">
                  Sisa {stock} pcs lagi
                </span>
              ) : (
                <span className="rounded-full bg-emerald-100 border border-emerald-200 px-3 py-0.5 text-xs font-semibold text-emerald-800">
                  Stok Tersedia ({stock} pcs)
                </span>
              )}
            </div>

            <p className="text-sm text-charcoal/80 leading-relaxed pt-2">
              {product.description ||
                "Camilan manis homemade dari Nomibites — dibuat fresh dalam batch kecil dengan bahan pilihan."}
            </p>

            {variantOptions.length > 0 && (
              <div className="space-y-2 pt-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-mutedbrown">
                  Pilih Varian
                </span>
                <div className="flex flex-wrap gap-2">
                  {variantOptions.map((option) => {
                    const active = selectedVariant === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setSelectedVariant(option)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? "border-chocolate bg-chocolate text-cream shadow-sm"
                            : "border-caramel/30 bg-white text-chocolate hover:border-caramel"
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {!hasPrice && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Harga menu ini masih dalam tahap perhitungan (sekitar belasan
                  ribu rupiah). Hubungi admin lewat WhatsApp untuk info harga
                  terbaru.
                </span>
              </div>
            )}

            <div className="rounded-xl border border-caramel/20 bg-cream/40 p-4 text-xs space-y-1.5">
              <p className="font-semibold text-chocolate flex items-center gap-1.5">
                <Store className="h-4 w-4 text-caramel" /> Pickup & antar area kampus
              </p>
              <p className="text-mutedbrown">
                Bisa diambil di Tembalang atau diantar sekitar kampus. Pesan
                lewat website atau WhatsApp admin.
              </p>
            </div>
          </div>

          {/* Action box */}
          <div className="rounded-2xl border border-caramel/20 bg-white p-5 shadow-sm space-y-4">
            {hasPrice && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-charcoal">Jumlah Pesanan:</span>
                  <div className="flex items-center rounded-lg border border-caramel/30 bg-cream/30 p-1">
                    <button
                      onClick={() => setQty(Math.max(1, qty - 1))}
                      className="rounded p-1 text-chocolate hover:bg-cream transition disabled:opacity-40"
                      disabled={qty <= 1 || isOutOfStock}
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-12 text-center text-sm font-bold text-chocolate">
                      {isOutOfStock ? 0 : qty}
                    </span>
                    <button
                      onClick={() => setQty(Math.min(stock > 0 ? stock : 1, qty + 1))}
                      className="rounded p-1 text-chocolate hover:bg-cream transition disabled:opacity-40"
                      disabled={qty >= stock || isOutOfStock}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-cream-dark pt-3">
                  <span className="text-xs text-mutedbrown">Total:</span>
                  <span className="font-display text-xl font-bold text-chocolate">
                    {hasPrice && !isOutOfStock ? formatIDR(product.selling_price * qty) : "-"}
                  </span>
                </div>
              </>
            )}

            {hasPrice ? (
              <Button
                size="lg"
                className={`w-full gap-2 ${
                  isOutOfStock
                    ? "bg-mutedbrown/20 text-mutedbrown cursor-not-allowed hover:bg-mutedbrown/20"
                    : ""
                }`}
                disabled={!canOrder}
                onClick={handleAddToCart}
              >
                <ShoppingCart className="h-5 w-5" />
                {isOutOfStock
                  ? "Stok Produk Habis"
                  : canOrder
                    ? "Tambahkan ke Keranjang"
                    : "Belum Dapat Dipesan"}
              </Button>
            ) : (
              <a
                href={waAskUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full"
              >
                <Button size="lg" className="w-full gap-2">
                  <MessageCircle className="h-5 w-5" />
                  Tanya Harga via WhatsApp
                </Button>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <div className="border-t border-caramel/20 pt-10">
        <h2 className="font-display text-2xl font-bold text-chocolate mb-6">
          Ulasan Pelanggan ({reviews.length})
        </h2>

        {reviews.length === 0 ? (
          <div className="rounded-xl border border-dashed border-caramel/30 bg-white p-8 text-center text-mutedbrown">
            <p className="text-sm">Belum ada ulasan untuk varian ini.</p>
            <p className="text-xs mt-1">Jadilah yang pertama mencoba dan memberikan ulasan!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {reviews.map((r) => (
              <Card key={r.id} className="p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex text-amber-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < r.rating ? "fill-amber-400 text-amber-400" : "text-gray-200"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] text-mutedbrown">{formatDate(r.created_at)}</span>
                  </div>
                  <p className="text-xs text-charcoal italic leading-relaxed">
                    &quot;{r.comment || "Suka banget!"}&quot;
                  </p>
                </div>
                <p className="mt-3 border-t border-cream-dark pt-2 text-xs font-semibold text-chocolate">
                  {r.profiles?.full_name || "Pelanggan Nomibites"}
                </p>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
