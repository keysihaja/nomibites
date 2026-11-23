import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { StoreNavbar } from "@/components/store/navbar";
import { StoreFooter } from "@/components/store/footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatIDR } from "@/lib/utils";
import {
  Sparkles,
  Store,
  ArrowRight,
  Heart,
  Star,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ShoppingBag,
  CakeSlice,
} from "lucide-react";
import type { Product } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();
  const supabase = createClient();

  const [productsRes, settingsRes, feedbackRes] = await Promise.all([
    supabase
      .from("products")
      .select("*, product_categories(name)")
      .eq("is_active", true)
      .order("created_at", { ascending: true }),
    supabase.from("site_settings").select("*"),
    supabase
      .from("feedback")
      .select("*, profiles(full_name)")
      .order("rating", { ascending: false })
      .limit(3),
  ]);

  const products = (productsRes.data as Product[]) ?? [];
  const settingsRows = settingsRes.data ?? [];
  const feedbackList = (feedbackRes.data as any[]) ?? [];

  const settingsMap: Record<string, string> = {};
  for (const row of settingsRows) {
    settingsMap[row.key] = row.value ?? "";
  }

  return (
    <div className="min-h-screen flex flex-col bg-cream text-charcoal">
      <StoreNavbar
        user={
          user
            ? {
                id: user.id,
                role: user.role,
                fullName: user.full_name,
                email: user.email,
              }
            : null
        }
      />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden bg-gradient-to-b from-warmcream via-cream to-softbeige/30 py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
              {/* Text column */}
              <div className="lg:col-span-7 space-y-6 text-left">
                <div className="inline-flex items-center gap-2 rounded-full border border-caramel/30 bg-white/80 px-4 py-1.5 shadow-sm">
                  <Sparkles className="h-4 w-4 text-caramel" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-chocolate">
                    Freshly Baked Homemade Bakery
                  </span>
                </div>

                <h1 className="font-display text-4xl font-bold tracking-tight text-chocolate sm:text-5xl lg:text-6xl leading-[1.15]">
                  Sweet Moments, <br />
                  <span className="italic font-normal text-caramel">Baked with Love.</span>
                </h1>

                <p className="text-base text-mutedbrown sm:text-lg max-w-xl leading-relaxed">
                  Nikmati kelezatan legitnya <strong>Fudge Brownies</strong> kaya cokelat dan renyahnya <strong>Cookies</strong> artisan buatan Bites Numi. Teman manis sempurna untuk momen kuliah, belajar, dan kumpul santai.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link href="/catalog">
                    <Button size="lg" className="gap-2 shadow-md">
                      <ShoppingBag className="h-5 w-5" /> Pesan Sekarang
                    </Button>
                  </Link>
                  <a href="#canteen-info">
                    <Button variant="secondary" size="lg" className="gap-2">
                      <Store className="h-4 w-4 text-caramel" /> Kantin FEB UNDIP
                    </Button>
                  </a>
                </div>

                {/* Highlights pill */}
                <div className="pt-6 grid grid-cols-3 gap-4 border-t border-caramel/20 text-xs text-charcoal">
                  <div>
                    <p className="font-bold text-chocolate text-sm">2 Loyang</p>
                    <p className="text-mutedbrown">Batch fresh per oven</p>
                  </div>
                  <div>
                    <p className="font-bold text-chocolate text-sm">100% Homemade</p>
                    <p className="text-mutedbrown">Dibuat penuh cinta</p>
                  </div>
                  <div>
                    <p className="font-bold text-chocolate text-sm">FEB UNDIP</p>
                    <p className="text-mutedbrown">Tersedia di kantin</p>
                  </div>
                </div>
              </div>

              {/* Visual Card / Hero image placeholder */}
              <div className="lg:col-span-5 flex justify-center">
                <div className="relative w-full max-w-md rounded-2xl border border-caramel/30 bg-white p-6 shadow-xl">
                  <div className="aspect-[4/3] w-full rounded-xl bg-gradient-to-tr from-chocolate to-cocoa flex flex-col items-center justify-center p-6 text-cream text-center shadow-inner relative overflow-hidden">
                    <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#C58B52_1px,transparent_1px)] [background-size:16px_16px]" />
                    <CakeSlice className="h-16 w-16 text-caramel mb-2" />
                    <p className="font-display text-2xl font-bold">Bites Numi Bakery</p>
                    <p className="text-xs text-cream/70 mt-1">Fudge Brownies & Artisan Cookies</p>
                    <div className="mt-4 rounded-full bg-caramel/20 border border-caramel/40 px-3 py-1 text-xs text-cream">
                      Sensasi Cokelat Nyata & Crunchy
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-chocolate">Menu Utama Favorit:</span>
                      <span className="text-xs text-caramel font-medium">Bestseller</span>
                    </div>
                    <ul className="text-xs text-mutedbrown space-y-1">
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-caramel shrink-0" />
                        Fudge Brownies Choco Chip (Topping melimpah)
                      </li>
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-caramel shrink-0" />
                        Fudge Brownies Oreo (Perpaduan renyah & legit)
                      </li>
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-caramel shrink-0" />
                        Artisan Cookies (Crispy outside, soft inside)
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CANTEEN HIGHLIGHT BANNER */}
        <section id="canteen-info" className="border-y border-caramel/20 bg-softbeige/60 py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6 rounded-2xl border border-caramel/30 bg-white p-6 sm:p-8 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="rounded-xl bg-chocolate p-3.5 text-cream shrink-0">
                  <Store className="h-7 w-7 text-caramel" />
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold text-chocolate sm:text-2xl">
                    Kunjungi Booth Konsinyasi Kami di Kantin FEB UNDIP
                  </h3>
                  <p className="mt-1 text-sm text-mutedbrown max-w-2xl">
                    Buat mahasiswa FEB dan Tembalang yang mau langsung nyemil tanpa nunggu pesan online,
                    produk Bites Numi rutin dititipkan fresh di etalase Kantin FEB UNDIP setiap hari kuliah!
                  </p>
                </div>
              </div>
              <Link href="/catalog" className="shrink-0">
                <Button variant="accent" className="gap-2">
                  Lihat Menu & Harga <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* FEATURED PRODUCTS */}
        <section className="py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <h2 className="font-display text-3xl font-bold text-chocolate sm:text-4xl">
                Koleksi Manis Bites Numi
              </h2>
              <p className="text-sm text-mutedbrown">
                Setiap varian dipanggang dengan bahan-bahan pilihan berkualitas dari Toko Sri Rejeki Banyumanik, menghasilkan tekstur fudge yang memanjakan lidah.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((p) => (
                <Card
                  key={p.id}
                  className="flex flex-col justify-between overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="aspect-[4/3] bg-gradient-to-br from-cream to-softbeige flex items-center justify-center p-6 border-b border-caramel/20">
                    <div className="text-center">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-sm border border-caramel/20 text-chocolate">
                        <CakeSlice className="h-8 w-8 text-caramel" />
                      </div>
                      <span className="mt-3 inline-block rounded-full bg-caramel/10 border border-caramel/30 px-3 py-0.5 text-xs font-semibold text-chocolate">
                        {p.variant || p.product_categories?.name || "Bakery"}
                      </span>
                    </div>
                  </div>

                  <CardContent className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-display text-lg font-bold text-chocolate">
                        {p.name}
                      </h3>
                      <p className="mt-1 text-xs text-mutedbrown line-clamp-2">
                        {p.description || "Freshly baked brownies by Bites Numi."}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-cream-dark pt-3">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-mutedbrown">Harga</span>
                        <p className="font-display text-lg font-bold text-chocolate">
                          {p.selling_price > 0 ? formatIDR(p.selling_price) : "Harga dihitung"}
                        </p>
                      </div>

                      <Link href={`/products/${p.id}`}>
                        <Button size="sm" variant={p.is_available ? "default" : "secondary"}>
                          Detail Produk
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="mt-12 text-center">
              <Link href="/catalog">
                <Button size="lg" variant="secondary" className="gap-2">
                  Buka Seluruh Menu & Order Online <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* CUSTOMER REVIEWS / TESTIMONIALS */}
        {feedbackList.length > 0 && (
          <section className="bg-white py-16 border-t border-caramel/20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="text-center max-w-xl mx-auto space-y-2">
                <h2 className="font-display text-3xl font-bold text-chocolate">
                  Kata Pelanggan Kami
                </h2>
                <p className="text-xs text-mutedbrown">
                  Ulasan nyata dari teman-teman mahasiswa dan pelanggan Bites Numi.
                </p>
              </div>

              <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
                {feedbackList.map((f) => (
                  <div
                    key={f.id}
                    className="rounded-xl border border-caramel/20 bg-cream/30 p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex text-amber-500 mb-2">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-4 w-4 ${
                              i < f.rating ? "fill-amber-400 text-amber-400" : "text-gray-200"
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-sm text-charcoal italic leading-relaxed">
                        &quot;{f.comment || "Browniesnya enak banget!"}&quot;
                      </p>
                    </div>
                    <p className="mt-4 border-t border-cream-dark pt-2 text-xs font-semibold text-chocolate">
                      {f.profiles?.full_name || "Pelanggan Bites Numi"}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <StoreFooter settings={settingsMap} />
    </div>
  );
}
