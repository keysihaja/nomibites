import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { StoreNavbar } from "@/components/store/navbar";
import { StoreFooter } from "@/components/store/footer";
import { CatalogClient } from "@/components/store/catalog-client";
import type { Product, ProductCategory } from "@/types/database";

export const metadata = {
  title: "Menu & Katalog Produk - Nomibites",
  description: "Daftar lengkap Fudge Brownies dan Cookies Bites Numi.",
};
export const dynamic = "force-dynamic";

const FALLBACK_CATEGORIES: ProductCategory[] = [
  {
    id: "cat-brownies",
    name: "Fudge Brownies",
    slug: "fudge-brownies",
    description: "Fudge Brownies legit khas Bites Numi",
    created_at: new Date().toISOString(),
  },
  {
    id: "cat-cookies",
    name: "Artisan Cookies",
    slug: "artisan-cookies",
    description: "Artisan Cookies renyah dan lembut",
    created_at: new Date().toISOString(),
  },
];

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

export default async function CatalogPage() {
  let user = null;
  let products = FALLBACK_PRODUCTS;
  let categories = FALLBACK_CATEGORIES;
  const settingsMap: Record<string, string> = {
    canteen_location: "Kantin Utama FEB Universitas Diponegoro (Tembalang, Semarang)",
    contact_whatsapp: "6281239982218",
  };

  try {
    user = await getCurrentUser();
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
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

      if (productsRes.data && productsRes.data.length > 0) {
        products = productsRes.data as any[];
      }
      if (categoriesRes.data && categoriesRes.data.length > 0) {
        categories = categoriesRes.data as ProductCategory[];
      }
      if (settingsRes.data && settingsRes.data.length > 0) {
        for (const row of settingsRes.data) {
          settingsMap[row.key] = row.value ?? "";
        }
      }
    }
  } catch (err) {
    console.error("Catalog data fetch error:", err);
  }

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

      <main className="flex-1 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center max-w-2xl mx-auto space-y-2">
            <span className="inline-block rounded-full border border-[#C58B52]/40 bg-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#C58B52]">
              Freshly Baked Homemade
            </span>
            <h1 className="font-display text-3xl font-extrabold text-[#2C1810] sm:text-4xl">
              Menu & Katalog Bites Numi
            </h1>
            <p className="text-sm text-[#6B5E55]">
              Pilih brownies fudgy dan cookies artisan favoritmu. Dipanggang fresh dalam batch kecil
              untuk rasa dan aroma terbaik.
            </p>
          </div>

          <CatalogClient products={products} categories={categories} />
        </div>
      </main>

      <StoreFooter settings={settingsMap} />
    </div>
  );
}
