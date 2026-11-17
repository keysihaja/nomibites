import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { StoreNavbar } from "@/components/store/navbar";
import { StoreFooter } from "@/components/store/footer";
import { ContactClient } from "@/components/store/contact-client";
import type { Product } from "@/types/database";

export const metadata = {
  title: "Kontak & Feedback",
  description: "Hubungi Bites Numi, lokasi pickup, dan formulir masukan pelanggan.",
};
export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const user = await getCurrentUser();
  const supabase = createClient();

  const [productsRes, settingsRes] = await Promise.all([
    supabase.from("products").select("*").eq("is_active", true).order("name"),
    supabase.from("site_settings").select("*"),
  ]);

  const products = (productsRes.data as Product[]) ?? [];
  const settingsRows = settingsRes.data ?? [];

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

      <main className="flex-1 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="font-display text-3xl font-bold text-chocolate sm:text-4xl">
              Kontak, Lokasi & Layanan Pelanggan
            </h1>
            <p className="mt-1 text-sm text-mutedbrown">
              Hubungi kami via WhatsApp, temukan kami di Kantin FEB UNDIP, atau kirimkan masukan berharga Anda.
            </p>
          </div>

          <ContactClient
            settings={settingsMap}
            products={products}
            isLoggedIn={!!user}
          />
        </div>
      </main>

      <StoreFooter settings={settingsMap} />
    </div>
  );
}
