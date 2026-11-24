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
  Flame,
  Award,
  Coffee,
  MessageCircle,
} from "lucide-react";
import type { Product } from "@/types/database";

export const dynamic = "force-dynamic";

// Fallback products matching Bites Numi bakery business profile
const FALLBACK_PRODUCTS: (Product & { product_categories?: { name: string } | null })[] = [
  {
    id: "prod-fudge-choco-chip",
    category_id: "cat-brownies",
    name: "Fudge Brownies Choco Chip",
    variant: "Choco Chip Signature",
    slug: "fudge-brownies-choco-chip",
    description:
      "Signature fudgy brownies Bites Numi dengan tekstur padat legit, shiny crackly crust di permukaan, dan lelehan butiran choco chip berlimpah di setiap gigitan.",
    selling_price: 35000,
    stock_qty: 12,
    min_stock: 3,
    is_available: true,
    is_active: true,
    image_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_categories: { name: "Fudge Brownies" },
  },
  {
    id: "prod-fudge-oreo",
    category_id: "cat-brownies",
    name: "Fudge Brownies Oreo Crunch",
    variant: "Oreo Special Edition",
    slug: "fudge-brownies-oreo-crunch",
    description:
      "Perpaduan sempurna dark chocolate fudge yang pekat dan legit dengan topping biskuit Oreo renyah melimpah. Favorit utama mahasiswa FEB UNDIP!",
    selling_price: 38000,
    stock_qty: 8,
    min_stock: 3,
    is_available: true,
    is_active: true,
    image_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_categories: { name: "Fudge Brownies" },
  },
  {
    id: "prod-artisan-cookies",
    category_id: "cat-cookies",
    name: "Artisan Chocolate Chunk Cookies",
    variant: "Classic Choco & Sea Salt",
    slug: "artisan-chocolate-chunk-cookies",
    description:
      "Cookies homemade bertekstur crispy di tepi dan chewy gooey lumer di tengah. Dibuat dengan dark chocolate chunk asli dan aroma butter yang harum menggoda.",
    selling_price: 25000,
    stock_qty: 15,
    min_stock: 4,
    is_available: true,
    is_active: true,
    image_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_categories: { name: "Artisan Cookies" },
  },
];

const FALLBACK_FEEDBACK = [
  {
    id: "fb-1",
    comment:
      "Brownies choco chip-nya beneran fudgy dan legit banget! Shiny crust di atasnya renyah, dalemnya nyoklat parah. Rutin beli di kantin FEB!",
    rating: 5,
    customer_name: "Dinda Pratiwi (Mahasiswi Manajemen FEB UNDIP)",
  },
  {
    id: "fb-2",
    comment:
      "Varian Oreo favorit temen-temen pas nugas di perpus. Manisnya pas nggak bikin enek, rasa dark chocolatenya berasa premium.",
    rating: 5,
    customer_name: "Reza Aditya (FEB UNDIP 2023)",
  },
  {
    id: "fb-3",
    comment:
      "Cookiesnya wangi butter banget, bagian tengahnya chewy lumer. Packaging rapi dan selalu fresh pas sampai kosan.",
    rating: 5,
    customer_name: "Nabila Saraswati (Tembalang)",
  },
];

export default async function HomePage() {
  let user = null;
  let products: (Product & { product_categories?: { name: string } | null })[] = [];
  let feedbackList = FALLBACK_FEEDBACK;
  let settingsMap: Record<string, string> = {
    canteen_location: "Kantin Utama FEB Universitas Diponegoro (Tembalang, Semarang)",
    contact_whatsapp: "6281239982218",
    pickup_schedule: "Senin - Jumat: 08.30 - 16.00 WIB",
  };

  try {
    user = await getCurrentUser();
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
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

      if (productsRes.data && productsRes.data.length > 0) {
        products = productsRes.data as any[];
      }
      if (settingsRes.data && settingsRes.data.length > 0) {
        for (const row of settingsRes.data) {
          settingsMap[row.key] = row.value ?? "";
        }
      }
      if (feedbackRes.data && feedbackRes.data.length > 0) {
        feedbackList = feedbackRes.data.map((f: any) => ({
          id: f.id,
          comment: f.comment,
          rating: f.rating,
          customer_name: f.profiles?.full_name || "Pelanggan Bites Numi",
        }));
      }
    }
  } catch (err) {
    console.error("Home data fetch error:", err);
  }

  // Use fallback if database returns empty
  if (products.length === 0) {
    products = FALLBACK_PRODUCTS;
  }

  const waNumber = settingsMap.contact_whatsapp?.replace(/[^0-9]/g, "") || "6281234567890";
  const waOrderUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    "Halo Bites Numi! Saya ingin memesan Fudgy Brownies / Cookies fresh untuk hari ini."
  )}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFBF7] text-[#2C1810]">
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
        <section className="relative overflow-hidden bg-gradient-to-b from-[#F5EFEB] via-[#FDFBF7] to-[#F5EFEB]/50 py-16 sm:py-24 border-b border-[#C58B52]/20">
          <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 rounded-full bg-[#C58B52]/10 blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-96 h-96 rounded-full bg-[#3E2723]/5 blur-3xl pointer-events-none" />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
              {/* Text Column */}
              <div className="lg:col-span-7 space-y-6 text-left">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#C58B52]/40 bg-white/90 px-4 py-1.5 shadow-sm">
                  <Sparkles className="h-4 w-4 text-[#C58B52]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#2C1810]">
                    Authentic Homemade Fudgy Brownies
                  </span>
                </div>

                <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#2C1810] sm:text-5xl lg:text-6xl leading-[1.12]">
                  Sensasi Cokelat Legit, <br />
                  <span className="italic font-normal text-[#C58B52]">Dipanggang Penuh Cinta.</span>
                </h1>

                <p className="text-base text-[#6B5E55] sm:text-lg max-w-xl leading-relaxed">
                  Selamat datang di <strong>Nomibites (Bites Numi)</strong> — surga dessert bagi pecinta
                  fudge brownies legit bertekstur shiny crust dan cookies artisan renyah di Semarang.
                  Diproduksi fresh dalam batch kecil untuk cita rasa cokelat terbaik.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link href="/catalog">
                    <Button size="lg" className="bg-[#2C1810] hover:bg-[#3E2723] text-[#FDFBF7] gap-2 shadow-lg px-6">
                      <ShoppingBag className="h-5 w-5" /> Pesan Sekarang
                    </Button>
                  </Link>
                  <a href={waOrderUrl} target="_blank" rel="noopener noreferrer">
                    <Button variant="secondary" size="lg" className="border border-[#C58B52]/40 bg-white hover:bg-[#F5EFEB] text-[#2C1810] gap-2 shadow-sm">
                      <MessageCircle className="h-4 w-4 text-emerald-600" /> Chat WhatsApp
                    </Button>
                  </a>
                  <a href="#canteen-info">
                    <Button variant="outline" size="lg" className="border-[#C58B52]/40 text-[#2C1810] gap-2">
                      <Store className="h-4 w-4 text-[#C58B52]" /> Booth Kantin FEB
                    </Button>
                  </a>
                </div>

                {/* Highlights Pill */}
                <div className="pt-6 grid grid-cols-3 gap-4 border-t border-[#C58B52]/20 text-xs">
                  <div className="rounded-xl bg-white/80 border border-[#C58B52]/20 p-3 shadow-xs">
                    <p className="font-bold text-[#2C1810] text-sm">2 Loyang</p>
                    <p className="text-[#6B5E55] mt-0.5">Fresh batch per oven</p>
                  </div>
                  <div className="rounded-xl bg-white/80 border border-[#C58B52]/20 p-3 shadow-xs">
                    <p className="font-bold text-[#2C1810] text-sm">Real Chocolate</p>
                    <p className="text-[#6B5E55] mt-0.5">Bahan baku Sri Rejeki</p>
                  </div>
                  <div className="rounded-xl bg-white/80 border border-[#C58B52]/20 p-3 shadow-xs">
                    <p className="font-bold text-[#2C1810] text-sm">Kantin FEB UNDIP</p>
                    <p className="text-[#6B5E55] mt-0.5">Konsinyasi setiap hari</p>
                  </div>
                </div>
              </div>

              {/* Visual Showcase Card */}
              <div className="lg:col-span-5 flex justify-center">
                <div className="relative w-full max-w-md rounded-3xl border-2 border-[#C58B52]/30 bg-white p-6 shadow-2xl">
                  {/* Decorative badge */}
                  <div className="absolute -top-3.5 right-6 rounded-full bg-[#C58B52] px-4 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-md flex items-center gap-1.5">
                    <Flame className="h-3.5 w-3.5 text-amber-200 fill-amber-200" /> Most Wanted
                  </div>

                  {/* Chocolate Visual Hero Box */}
                  <div className="aspect-[4/3] w-full rounded-2xl bg-gradient-to-tr from-[#2C1810] via-[#3E2723] to-[#4A2E1B] flex flex-col items-center justify-center p-6 text-[#FDFBF7] text-center shadow-inner relative overflow-hidden">
                    <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#C58B52_1.5px,transparent_1.5px)] [background-size:16px_16px]" />
                    <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 mb-3 shadow-lg">
                      <CakeSlice className="h-10 w-10 text-[#C58B52]" />
                    </div>
                    <p className="relative z-10 font-display text-2xl font-bold tracking-wide">
                      Bites Numi Bakery
                    </p>
                    <p className="relative z-10 text-xs text-[#FDFBF7]/80 mt-1">
                      Fudgy Brownies • Artisan Cookies
                    </p>
                    <div className="relative z-10 mt-4 rounded-full bg-[#C58B52]/30 border border-[#C58B52]/60 px-3.5 py-1 text-[11px] font-semibold text-amber-100">
                      Shiny Crust & Deep Chocolate Melting
                    </div>
                  </div>

                  {/* Menu Highlights List */}
                  <div className="mt-5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#6B5E55]">
                      <span>Varian Bestseller:</span>
                      <span className="text-[#C58B52]">Tembalang Favorite</span>
                    </div>

                    <div className="rounded-xl bg-[#F5EFEB]/60 p-3 border border-[#C58B52]/20 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-[#C58B52] shrink-0" />
                        <div>
                          <p className="text-xs font-bold text-[#2C1810]">Fudge Choco Chip</p>
                          <p className="text-[11px] text-[#6B5E55]">Melted dark chocolate & topping melimpah</p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-[#C58B52]">Rp 35.000</span>
                    </div>

                    <div className="rounded-xl bg-[#F5EFEB]/60 p-3 border border-[#C58B52]/20 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-[#C58B52] shrink-0" />
                        <div>
                          <p className="text-xs font-bold text-[#2C1810]">Fudge Brownies Oreo</p>
                          <p className="text-[11px] text-[#6B5E55]">Crunchy Oreo bits dengan tekstur fudgy pekat</p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-[#C58B52]">Rp 38.000</span>
                    </div>

                    <div className="rounded-xl bg-[#F5EFEB]/60 p-3 border border-[#C58B52]/20 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-[#C58B52] shrink-0" />
                        <div>
                          <p className="text-xs font-bold text-[#2C1810]">Artisan Cookies</p>
                          <p className="text-[11px] text-[#6B5E55]">Crispy edge & soft chewy melted center</p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-[#C58B52]">Rp 25.000</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CANTEEN HIGHLIGHT BANNER (FEB UNDIP) */}
        <section id="canteen-info" className="border-b border-[#C58B52]/20 bg-[#F5EFEB] py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6 rounded-3xl border border-[#C58B52]/30 bg-white p-6 sm:p-8 shadow-md">
              <div className="flex items-start gap-4">
                <div className="rounded-2xl bg-[#2C1810] p-4 text-[#FDFBF7] shrink-0 shadow-sm">
                  <Store className="h-8 w-8 text-[#C58B52]" />
                </div>
                <div className="space-y-1">
                  <span className="inline-block rounded-full bg-[#C58B52]/20 px-3 py-0.5 text-xs font-bold text-[#2C1810]">
                    Sistem Konsinyasi Resmi
                  </span>
                  <h3 className="font-display text-xl font-bold text-[#2C1810] sm:text-2xl">
                    Tersedia Setiap Hari di Kantin FEB UNDIP
                  </h3>
                  <p className="text-sm text-[#6B5E55] max-w-2xl leading-relaxed">
                    Khusus mahasiswa Fakultas Ekonomika & Bisnis UNDIP dan sekitarnya, nikmati brownies
                    fresh Bites Numi langsung di etalase kantin tanpa antre pengiriman. Pasokan diperbarui
                    setiap pagi agar kualitas selalu prima!
                  </p>
                  <p className="text-xs text-[#C58B52] font-semibold pt-1">
                    📍 Lokasi: Kantin Utama FEB UNDIP Tembalang • Buka: Senin - Jumat (08.30 - 16.00 WIB)
                  </p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
                <Link href="/catalog">
                  <Button className="bg-[#2C1810] hover:bg-[#3E2723] text-white gap-2">
                    Katalog Lengkap <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURED PRODUCTS SHOWCASE */}
        <section className="py-20 bg-[#FDFBF7]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <span className="inline-block rounded-full border border-[#C58B52]/40 bg-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#C58B52]">
                Our Signature Menu
              </span>
              <h2 className="font-display text-3xl font-extrabold text-[#2C1810] sm:text-4xl">
                Koleksi Spesial Bites Numi
              </h2>
              <p className="text-sm text-[#6B5E55] leading-relaxed">
                Dipanggang menggunakan racikan cocoa premium dan bahan segar dari Toko Sri Rejeki Banyumanik,
                menghadirkan tekstur *fudgy* legit dan wangi butter yang tak tertandingi.
              </p>
            </div>

            <div className="mt-14 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((p) => (
                <Card
                  key={p.id}
                  className="flex flex-col justify-between overflow-hidden rounded-3xl border border-[#C58B52]/25 bg-white transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl"
                >
                  <div className="relative aspect-[4/3] bg-gradient-to-br from-[#F5EFEB] via-white to-[#F5EFEB] flex items-center justify-center p-6 border-b border-[#C58B52]/20">
                    <div className="absolute top-3 left-3">
                      <span className="rounded-full bg-[#2C1810] px-3 py-1 text-[11px] font-bold text-white shadow-xs">
                        {p.product_categories?.name || "Dessert"}
                      </span>
                    </div>

                    <div className="text-center">
                      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-[#2C1810] text-[#C58B52] shadow-md">
                        <CakeSlice className="h-10 w-10" />
                      </div>
                      <span className="mt-3 inline-block rounded-full bg-[#C58B52]/15 border border-[#C58B52]/30 px-3 py-0.5 text-xs font-bold text-[#2C1810]">
                        {p.variant || "Homemade Specialty"}
                      </span>
                    </div>
                  </div>

                  <CardContent className="p-6 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <h3 className="font-display text-xl font-bold text-[#2C1810]">
                        {p.name}
                      </h3>
                      <p className="text-xs text-[#6B5E55] line-clamp-3 leading-relaxed">
                        {p.description || "Fudgy brownies homemade freshly baked by Bites Numi."}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-[#F5EFEB] pt-4">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B5E55]">
                          Harga Satuan
                        </span>
                        <p className="font-display text-xl font-extrabold text-[#2C1810]">
                          {p.selling_price > 0 ? formatIDR(p.selling_price) : "Harga dihitung"}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link href={`/products/${p.id}`}>
                          <Button size="sm" className="bg-[#2C1810] hover:bg-[#3E2723] text-white">
                            Pesan
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="mt-14 text-center">
              <Link href="/catalog">
                <Button size="lg" className="bg-[#C58B52] hover:bg-[#B37941] text-white font-bold gap-2 px-8 shadow-md">
                  Lihat Semua Menu & Pesan Online <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* WHY CHOOSE BITES NUMI */}
        <section className="bg-white py-16 border-y border-[#C58B52]/20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#C58B52]">
                Kelebihan Kami
              </span>
              <h2 className="font-display text-3xl font-extrabold text-[#2C1810]">
                Mengapa Harus Nomibites?
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
              <div className="rounded-2xl border border-[#C58B52]/20 bg-[#FDFBF7] p-6 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2C1810] text-[#C58B52]">
                  <Award className="h-7 w-7" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#2C1810]">
                  Tekstur Fudgy Otentik
                </h3>
                <p className="text-xs text-[#6B5E55] leading-relaxed">
                  Bukan tipe sponge cake biasa. Kami menggunakan rasio cocoa dan butter premium untuk
                  menghasilkan tekstur padat, legit, dan lumer di mulut.
                </p>
              </div>

              <div className="rounded-2xl border border-[#C58B52]/20 bg-[#FDFBF7] p-6 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2C1810] text-[#C58B52]">
                  <Clock className="h-7 w-7" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#2C1810]">
                  Small Batch & Always Fresh
                </h3>
                <p className="text-xs text-[#6B5E55] leading-relaxed">
                  Setiap proses baking diproduksi mandiri dalam kuota 2 loyang per batch untuk menjaga
                  kematangan sempurna dan kesegaran terbaik sampai ke tangan Anda.
                </p>
              </div>

              <div className="rounded-2xl border border-[#C58B52]/20 bg-[#FDFBF7] p-6 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2C1810] text-[#C58B52]">
                  <Heart className="h-7 w-7" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#2C1810]">
                  Bahan Pilihan Sri Rejeki
                </h3>
                <p className="text-xs text-[#6B5E55] leading-relaxed">
                  Bahan baku berkualitas pilihan dari Toko Sri Rejeki Banyumanik, tanpa pemanis buatan
                  berlebih dan tanpa bahan pengawet.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CUSTOMER REVIEWS */}
        <section className="py-20 bg-[#FDFBF7]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#C58B52]">
                Testimoni
              </span>
              <h2 className="font-display text-3xl font-extrabold text-[#2C1810]">
                Kata Teman-Teman Mahasiswa & Pelanggan
              </h2>
              <p className="text-xs text-[#6B5E55]">
                Cerita manis dari penikmat brownies Bites Numi di Tembalang dan sekitarnya.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-3">
              {feedbackList.map((f, idx) => (
                <div
                  key={f.id || idx}
                  className="rounded-3xl border border-[#C58B52]/25 bg-white p-6 shadow-sm flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex text-amber-400">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${
                            i < (f.rating || 5) ? "fill-amber-400 text-amber-400" : "text-gray-200"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-sm text-[#2C1810] italic leading-relaxed">
                      &quot;{f.comment}&quot;
                    </p>
                  </div>
                  <p className="mt-6 border-t border-[#F5EFEB] pt-3 text-xs font-bold text-[#C58B52]">
                    — {f.customer_name}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA SECTION */}
        <section className="bg-gradient-to-tr from-[#2C1810] via-[#3E2723] to-[#2C1810] text-[#FDFBF7] py-16">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#C58B52]/20 border border-[#C58B52]/40 px-4 py-1 text-xs font-bold text-amber-200">
              <Coffee className="h-4 w-4 text-[#C58B52]" /> Siap Menemani Waktu Ngopi & Nugas
            </div>
            <h2 className="font-display text-3xl font-extrabold sm:text-4xl text-white">
              Mau Pesan Khusus Acara atau Titip Konsinyasi?
            </h2>
            <p className="text-sm text-[#FDFBF7]/80 max-w-xl mx-auto leading-relaxed">
              Hubungi tim Bites Numi melalui WhatsApp untuk pesanan kustom, hampers, atau langsung
              kunjungi booth kami di Kantin FEB Universitas Diponegoro.
            </p>
            <div className="flex flex-wrap justify-center gap-4 pt-2">
              <a href={waOrderUrl} target="_blank" rel="noopener noreferrer">
                <Button size="lg" className="bg-[#C58B52] hover:bg-[#B37941] text-white font-bold gap-2 px-8 shadow-lg">
                  <MessageCircle className="h-5 w-5" /> Chat Langsung Pemilik
                </Button>
              </a>
              <Link href="/catalog">
                <Button size="lg" variant="secondary" className="bg-white/10 hover:bg-white/20 border border-white/20 text-white gap-2">
                  <ShoppingBag className="h-5 w-5" /> Pesan via Website
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <StoreFooter settings={settingsMap} />
    </div>
  );
}
