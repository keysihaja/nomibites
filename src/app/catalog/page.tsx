import { getCurrentUser } from "@/lib/auth";
import { getStorefrontData } from "@/lib/menu/store";
import { StoreNavbar } from "@/components/store/navbar";
import { StoreFooter } from "@/components/store/footer";
import { CatalogClient } from "@/components/store/catalog-client";
import { Cookie, Sparkles, Wallet } from "lucide-react";

export const metadata = {
  title: "Menu Satuan - Nomibites",
  description:
    "Menu satuan Nomibites: fudge brownies choco chip, oreo, dan cookies homemade untuk camilan setelah kelas.",
};
export const dynamic = "force-dynamic";

export default async function CatalogPage() {
  const [user, data] = await Promise.all([getCurrentUser(), getStorefrontData()]);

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
        <section className="border-b border-caramel/20 bg-gradient-to-b from-cream-dark/60 to-cream py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl space-y-3 text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-caramel/40 bg-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-caramel">
                <Sparkles className="h-3.5 w-3.5" /> Menu Satuan
              </span>
              <h1 className="font-display text-3xl font-extrabold text-chocolate sm:text-4xl">
                Camilan Manis, Dijual per Pcs
              </h1>
              <p className="text-sm leading-relaxed text-cocoa">
                Pilih brownies atau cookies favoritmu. Semua dipanggang fresh
                dalam batch kecil — pas untuk camilan setelah kelas atau teman
                nugas.
              </p>
            </div>

            <div className="mx-auto mt-8 grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex items-center gap-2 rounded-xl border border-caramel/20 bg-white p-3 text-xs text-cocoa">
                <Wallet className="h-4 w-4 shrink-0 text-caramel" />
                Harga satuan transparan
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-caramel/20 bg-white p-3 text-xs text-cocoa">
                <Cookie className="h-4 w-4 shrink-0 text-caramel" />
                Cookies: harga segera diumumkan
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-caramel/20 bg-white p-3 text-xs text-cocoa">
                <Sparkles className="h-4 w-4 shrink-0 text-caramel" />
                Fresh homemade setiap batch
              </div>
            </div>
          </div>
        </section>

        <section className="py-10 sm:py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <CatalogClient
              products={data.products}
              categories={data.categories}
              whatsapp={data.settings.contact_whatsapp}
            />
          </div>
        </section>
      </main>

      <StoreFooter settings={data.settings} />
    </div>
  );
}
