import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { StoreNavbar } from "@/components/store/navbar";
import { StoreFooter } from "@/components/store/footer";
import { CatalogClient } from "@/components/store/catalog-client";
import type { Product, ProductCategory } from "@/types/database";

export const metadata = {
  title: "Menu & Katalog Produk",
  description: "Daftar lengkap Fudge Brownies dan Cookies Bites Numi.",
};
export const dynamic = "force-dynamic";

export default async function CatalogPage() {
  const user = await getCurrentUser();
  const supabase = createClient();

  const [productsRes, categoriesRes, settingsRes] = await Promise.all([
    supabase
      .from("products")
      .select("*, product_categories(name)")
      .eq("is_active", true)
      .order("created_at", { ascending: true }),
    supabase.from("product_categories").select("*").order("name"),
    supabase.from("site_settings").select("*"),
  ]);

  const products = (productsRes.data as any[]) ?? [];
  const categories = (categoriesRes.data as ProductCategory[]) ?? [];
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
              Menu & Katalog Bites Numi
            </h1>
            <p className="mt-1 text-sm text-mutedbrown">
              Pilih brownies dan cookies favoritmu. Dipanggang fresh langsung untuk pesananmu.
            </p>
          </div>

          <CatalogClient products={products} categories={categories} />
        </div>
      </main>

      <StoreFooter settings={settingsMap} />
    </div>
  );
}
