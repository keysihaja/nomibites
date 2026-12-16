import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getStorefrontData } from "@/lib/menu/store";
import { StoreNavbar } from "@/components/store/navbar";
import { StoreFooter } from "@/components/store/footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatIDR } from "@/lib/utils";
import {
  ArrowRight,
  BookOpen,
  CakeSlice,
  CheckCircle2,
  Clock,
  Cookie,
  Flame,
  GraduationCap,
  Heart,
  MapPin,
  MessageCircle,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Truck,
  Wallet,
} from "lucide-react";
import type { MenuProduct } from "@/lib/menu/defaults";

export const dynamic = "force-dynamic";

function priceLabel(product: MenuProduct) {
  return product.selling_price > 0
    ? formatIDR(product.selling_price)
    : "Harga menyusul";
}

export default async function HomePage() {
  const [user, data] = await Promise.all([getCurrentUser(), getStorefrontData()]);
  const { products, settings, feedback } = data;

  const waNumber =
    settings.contact_whatsapp?.replace(/[^0-9]/g, "") || "6281239982218";
  const waOrderUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    "Halo Nomibites! Saya mau pesan camilan manis untuk hari ini."
  )}`;
  const waAskUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    "Halo Nomibites! Saya mau tanya harga menu cookies."
  )}`;

  const featured = products.filter((p) => p.is_active).slice(0, 3);
  const brownies = products.filter(
    (p) => p.product_categories?.name?.toLowerCase() === "brownies"
  );
  const cookies = products.filter(
    (p) => p.product_categories?.name?.toLowerCase() === "cookies"
  );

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
        {/* HERO */}
        <section className="relative overflow-hidden border-b border-caramel/20 bg-gradient-to-b from-cream-dark/60 via-cream to-cream">
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-caramel/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-80 w-80 rounded-full bg-chocolate/10 blur-3xl" />

          <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
              <div className="space-y-6 lg:col-span-7 animate-fade-in-up">
                <div className="inline-flex items-center gap-2 rounded-full border border-caramel/40 bg-white/90 px-4 py-1.5 shadow-sm">
                  <Sparkles className="h-4 w-4 text-caramel" />
                  <span className="text-xs font-bold uppercase tracking-wider text-chocolate">
                    Sweet treats • Fresh from the oven
                  </span>
                </div>

                <h1 className="font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-chocolate sm:text-5xl lg:text-6xl">
                  Camilan Manis untuk
                  <br />
                  <span className="italic font-normal text-caramel">
                    Teman Setelah Kelas.
                  </span>
                </h1>

                <p className="max-w-xl text-base leading-relaxed text-cocoa sm:text-lg">
                  <strong>Nomibites</strong> menghadirkan fudge brownies legit dan
                  cookies homemade dalam porsi satuan. Dibuat fresh dalam batch
                  kecil, pas untuk kamu yang butuh camilan manis setelah jam
                  kuliah atau teman nugas di kosan.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link href="/catalog">
                    <Button
                      size="lg"
                      className="gap-2 bg-chocolate px-6 text-cream shadow-lg hover:bg-cocoa-dark"
                    >
                      <ShoppingBag className="h-5 w-5" /> Lihat Menu Satuan
                    </Button>
                  </Link>
                  <a href={waOrderUrl} target="_blank" rel="noopener noreferrer">
                    <Button
                      variant="secondary"
                      size="lg"
                      className="gap-2 border border-caramel/40 bg-white text-chocolate shadow-sm hover:bg-cream-dark"
                    >
                      <MessageCircle className="h-4 w-4 text-emerald-600" />
                      Pesan via WhatsApp
                    </Button>
                  </a>
                </div>

                <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs text-cocoa">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-caramel" /> Dijual per
                    pcs (satuan)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-caramel" /> Fresh
                    homemade
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-caramel" /> Pickup &
                    antar area kampus
                  </span>
                </div>
              </div>

              {/* Showcase card */}
              <div className="flex justify-center lg:col-span-5">
                <div className="relative w-full max-w-md rounded-3xl border-2 border-caramel/30 bg-white p-6 shadow-2xl">
                  <div className="absolute -top-3.5 right-6 flex items-center gap-1.5 rounded-full bg-caramel px-4 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-md">
                    <Flame className="h-3.5 w-3.5 fill-amber-200 text-amber-200" />
                    Best seller
                  </div>

                  <div className="relative flex aspect-[4/3] w-full flex-col items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-tr from-chocolate via-cocoa-dark to-[#4A2E1B] p-6 text-center text-cream shadow-inner">
                    <div className="absolute inset-0 bg-[radial-gradient(#C58B52_1.5px,transparent_1.5px)] opacity-20 [background-size:16px_16px]" />
                    <div className="relative z-10 mb-3 flex h-20 w-20 items-center justify-center rounded-2xl border border-white/20 bg-white/10 shadow-lg backdrop-blur">
                      <CakeSlice className="h-10 w-10 text-caramel" />
                    </div>
                    <p className="relative z-10 font-display text-2xl font-bold tracking-wide">
                      Nomibites
                    </p>
                    <p className="relative z-10 mt-1 text-xs text-cream/80">
                      Fudgy Brownies • Homemade Cookies
                    </p>
                    <div className="relative z-10 mt-4 rounded-full border border-caramel/60 bg-caramel/30 px-3.5 py-1 text-[11px] font-semibold text-amber-100">
                      Shiny crust • Deep chocolate
                    </div>
                  </div>

                  <div className="mt-5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-cocoa">
                      <span>Menu satuan favorit</span>
                      <span className="text-caramel">Per pcs</span>
                    </div>

                    {featured.map((product) => (
                      <Link
                        key={product.id}
                        href={`/products/${product.id}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-caramel/20 bg-cream/60 p-3 transition hover:border-caramel/50 hover:bg-cream-dark/50"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-caramel" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-chocolate">
                              {product.name}
                            </p>
                            <p className="truncate text-[11px] text-cocoa">
                              {product.variant || "Homemade specialty"}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-xs font-bold text-caramel">
                          {priceLabel(product)}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* VALUE STRIP */}
        <section className="border-b border-caramel/20 bg-white py-8">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
            {[
              {
                icon: Clock,
                title: "Dipanggang fresh",
                text: "Batch kecil supaya tekstur dan aromanya tetap prima.",
              },
              {
                icon: Wallet,
                title: "Harga satuan jelas",
                text: "Beli sesuai kebutuhan, tidak harus satu loyang.",
              },
              {
                icon: Truck,
                title: "Mudah dijangkau",
                text: "Pickup di Tembalang atau antar sekitar kampus.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-2xl border border-caramel/20 bg-cream/50 p-4"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-chocolate text-caramel">
                  <item.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-chocolate">{item.title}</p>
                  <p className="text-xs leading-relaxed text-cocoa">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* MENU SATUAN */}
        <section className="bg-cream py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl space-y-3 text-center">
              <span className="inline-block rounded-full border border-caramel/40 bg-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-caramel">
                Menu Satuan
              </span>
              <h2 className="font-display text-3xl font-extrabold text-chocolate sm:text-4xl">
                Pilih Camilanmu, Satu per Satu
              </h2>
              <p className="text-sm leading-relaxed text-cocoa">
                Brownies dengan varian choco chip dan oreo, plus cookies yang
                harganya segera diumumkan. Semua dibuat dengan cokelat dan butter
                pilihan.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {products.slice(0, 6).map((product) => {
                const isCookies =
                  product.product_categories?.name?.toLowerCase() === "cookies";
                const hasPrice = product.selling_price > 0;
                const outOfStock =
                  !product.is_available || product.stock_qty <= 0;

                return (
                  <Card
                    key={product.id}
                    className="flex flex-col justify-between overflow-hidden rounded-3xl border border-caramel/25 bg-white transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl"
                  >
                    <div className="relative flex aspect-[4/3] items-center justify-center border-b border-caramel/20 bg-gradient-to-br from-cream-dark via-white to-cream p-6">
                      <div className="absolute left-3 top-3">
                        <span className="rounded-full bg-chocolate px-3 py-1 text-[11px] font-bold text-white shadow-sm">
                          {product.product_categories?.name || "Menu"}
                        </span>
                      </div>
                      <div className="absolute right-3 top-3">
                        {outOfStock ? (
                          <span className="rounded-full border border-rose-200 bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-800">
                            Stok habis
                          </span>
                        ) : (
                          <span className="rounded-full border border-emerald-200 bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                            Sisa {product.stock_qty} pcs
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
                          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-chocolate text-caramel shadow-md">
                            {isCookies ? (
                              <Cookie className="h-10 w-10" />
                            ) : (
                              <CakeSlice className="h-10 w-10" />
                            )}
                          </div>
                          <span className="mt-3 inline-block rounded-full border border-caramel/30 bg-caramel/15 px-3 py-0.5 text-xs font-bold text-chocolate">
                            {product.variant || "Homemade specialty"}
                          </span>
                        </div>
                      )}
                    </div>

                    <CardContent className="flex flex-1 flex-col justify-between p-6">
                      <div className="space-y-2">
                        <h3 className="font-display text-xl font-bold text-chocolate">
                          {product.name}
                        </h3>
                        <p className="line-clamp-3 text-xs leading-relaxed text-cocoa">
                          {product.description ||
                            "Camilan manis homemade dari Nomibites."}
                        </p>
                      </div>

                      <div className="mt-6 border-t border-cream-dark pt-4">
                        <div className="mb-3 flex items-end justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-cocoa">
                              Harga satuan
                            </span>
                            <p className="font-display text-xl font-extrabold text-chocolate">
                              {priceLabel(product)}
                            </p>
                          </div>
                          <span className="pb-1 text-[11px] text-mutedbrown">
                            per pcs
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <Link href={`/products/${product.id}`} className="w-full">
                            <Button variant="secondary" size="sm" className="w-full">
                              Detail
                            </Button>
                          </Link>
                          {hasPrice ? (
                            <Link href={`/products/${product.id}`} className="w-full">
                              <Button
                                size="sm"
                                className="w-full gap-1.5"
                                disabled={outOfStock}
                              >
                                <ShoppingBag className="h-3.5 w-3.5" />
                                {outOfStock ? "Habis" : "Pesan"}
                              </Button>
                            </Link>
                          ) : (
                            <a
                              href={waAskUrl}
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

            <div className="mt-12 text-center">
              <Link href="/catalog">
                <Button
                  size="lg"
                  className="gap-2 bg-caramel px-8 font-bold text-white shadow-md hover:bg-caramel-dark"
                >
                  Lihat Semua Menu & Pesan <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* FOR STUDENTS */}
        <section className="border-y border-caramel/20 bg-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl space-y-2 text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-caramel">
                Dibuat untuk mahasiswa
              </span>
              <h2 className="font-display text-3xl font-extrabold text-chocolate">
                Teman Manis di Antara Jadwal Kuliah
              </h2>
              <p className="text-sm leading-relaxed text-cocoa">
                Nomibites hadir untuk momen-momen kecil: selesai kelas, jeda
                nugas, atau sekadar pengin sesuatu yang manis.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {[
                {
                  icon: GraduationCap,
                  title: "Setelah jam kuliah",
                  text: "Porsi satuan yang pas untuk camilan sore tanpa harus memesan banyak.",
                },
                {
                  icon: BookOpen,
                  title: "Teman nugas & diskusi",
                  text: "Brownies dan cookies yang gampang dibagi bareng teman satu kelompok.",
                },
                {
                  icon: Wallet,
                  title: "Harga transparan",
                  text: "Harga satuan ditampilkan jelas. Cookies sedang dihitung, kabari lewat WhatsApp.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-caramel/20 bg-cream p-6 text-center"
                >
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-chocolate text-caramel">
                    <item.icon className="h-7 w-7" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-chocolate">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-cocoa">
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PICKUP INFO */}
        <section id="canteen-info" className="bg-cream-dark/40 py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-center justify-between gap-6 rounded-3xl border border-caramel/30 bg-white p-6 shadow-md sm:p-8 md:flex-row">
              <div className="flex items-start gap-4">
                <div className="shrink-0 rounded-2xl bg-chocolate p-4 text-cream shadow-sm">
                  <Store className="h-8 w-8 text-caramel" />
                </div>
                <div className="space-y-1">
                  <span className="inline-block rounded-full bg-caramel/20 px-3 py-0.5 text-xs font-bold text-chocolate">
                    Pickup & antar area kampus
                  </span>
                  <h3 className="font-display text-xl font-bold text-chocolate sm:text-2xl">
                    Ambil di Tembalang atau Minta Diantar
                  </h3>
                  <p className="max-w-2xl text-sm leading-relaxed text-cocoa">
                    {settings.store_note ||
                      "Camilan manis untuk teman setelah kelas."}{" "}
                    Pesan lewat website atau WhatsApp, lalu pilih pickup atau
                    pengantaran di sekitar kampus.
                  </p>
                  <p className="flex items-center gap-1.5 pt-1 text-xs font-semibold text-caramel">
                    <MapPin className="h-3.5 w-3.5" />
                    {settings.canteen_location ||
                      "Tembalang, Semarang (dekat kampus UNDIP)"}
                  </p>
                </div>
              </div>
              <Link href="/catalog" className="shrink-0">
                <Button className="gap-2 bg-chocolate text-white hover:bg-cocoa-dark">
                  Pesan Sekarang <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* HIGHLIGHT PER CATEGORY */}
        <section className="bg-cream py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {[
                {
                  title: "Brownies",
                  items: brownies,
                  icon: CakeSlice,
                  note: "Varian choco chip, oreo, dan classic fudge.",
                },
                {
                  title: "Cookies",
                  items: cookies,
                  icon: Cookie,
                  note: "Harga satuan masih dalam perhitungan — sekitar belasan ribu rupiah.",
                },
              ].map((group) => (
                <div
                  key={group.title}
                  className="rounded-3xl border border-caramel/25 bg-white p-6 shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-chocolate text-caramel">
                      <group.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-bold text-chocolate">
                        {group.title}
                      </h3>
                      <p className="text-xs text-cocoa">{group.note}</p>
                    </div>
                  </div>

                  <div className="mt-5 space-y-2">
                    {group.items.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-caramel/30 p-4 text-center text-xs text-mutedbrown">
                        Menu segera hadir.
                      </p>
                    ) : (
                      group.items.map((product) => (
                        <Link
                          key={product.id}
                          href={`/products/${product.id}`}
                          className="flex items-center justify-between gap-3 rounded-xl border border-cream-dark bg-cream/50 p-3 transition hover:border-caramel/40"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-chocolate">
                              {product.name}
                            </p>
                            <p className="truncate text-[11px] text-cocoa">
                              {product.variant || "Satuan"} • stok{" "}
                              {product.stock_qty} pcs
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-bold text-caramel">
                            {priceLabel(product)}
                          </span>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* REVIEWS */}
        <section className="border-y border-caramel/20 bg-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-xl space-y-2 text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-caramel">
                Testimoni
              </span>
              <h2 className="font-display text-3xl font-extrabold text-chocolate">
                Kata Teman-Teman Mahasiswa
              </h2>
              <p className="text-xs text-cocoa">
                Cerita manis dari penikmat camilan Nomibites di sekitar kampus.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-3">
              {feedback.map((item, index) => (
                <div
                  key={item.id || index}
                  className="flex flex-col justify-between rounded-3xl border border-caramel/25 bg-cream p-6 shadow-sm"
                >
                  <div className="space-y-3">
                    <div className="flex text-amber-400">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${
                            i < (item.rating || 5)
                              ? "fill-amber-400 text-amber-400"
                              : "text-gray-200"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-sm italic leading-relaxed text-chocolate">
                      &quot;{item.comment}&quot;
                    </p>
                  </div>
                  <p className="mt-6 border-t border-cream-dark pt-3 text-xs font-bold text-caramel">
                    — {item.customer_name}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-gradient-to-tr from-chocolate via-cocoa-dark to-chocolate py-16 text-cream">
          <div className="mx-auto max-w-5xl space-y-6 px-4 text-center sm:px-6 lg:px-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-caramel/40 bg-caramel/20 px-4 py-1 text-xs font-bold text-amber-200">
              <Heart className="h-4 w-4 text-caramel" /> Sweet treats, made
              simple
            </div>
            <h2 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
              Sudah Selesai Kelas? Saatnya Camilan Manis.
            </h2>
            <p className="mx-auto max-w-xl text-sm leading-relaxed text-cream/80">
              Pesan brownies atau tanyakan harga cookies langsung ke admin
              Nomibites. Bisa pickup di Tembalang atau diantar sekitar kampus.
            </p>
            <div className="flex flex-wrap justify-center gap-4 pt-2">
              <a href={waOrderUrl} target="_blank" rel="noopener noreferrer">
                <Button
                  size="lg"
                  className="gap-2 bg-caramel px-8 font-bold text-white shadow-lg hover:bg-caramel-dark"
                >
                  <MessageCircle className="h-5 w-5" /> Chat Admin
                </Button>
              </a>
              <Link href="/catalog">
                <Button
                  size="lg"
                  variant="secondary"
                  className="gap-2 border border-white/20 bg-white/10 text-white hover:bg-white/20"
                >
                  <ShoppingBag className="h-5 w-5" /> Pesan via Website
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <StoreFooter settings={settings} />
    </div>
  );
}
