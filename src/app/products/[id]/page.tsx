import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { StoreNavbar } from "@/components/store/navbar";
import { StoreFooter } from "@/components/store/footer";
import { ProductDetailClient } from "@/components/store/product-detail-client";
import type { Product } from "@/types/database";

export const dynamic = "force-dynamic";

const FALLBACK_PRODUCTS: Record<string, Product & { product_categories?: { name: string } | null }> = {
  "prod-fudge-choco-chip": {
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
  "prod-fudge-oreo": {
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
  "prod-artisan-cookies": {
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
};

export async function generateMetadata({ params }: { params: { id: string } }) {
  try {
    if (FALLBACK_PRODUCTS[params.id]) {
      return {
        title: `${FALLBACK_PRODUCTS[params.id].name} - Nomibites`,
        description: FALLBACK_PRODUCTS[params.id].description,
      };
    }
    const supabase = createClient();
    const { data: product } = await supabase
      .from("products")
      .select("name, description")
      .eq("id", params.id)
      .single();

    if (!product) return { title: "Produk Tidak Ditemukan - Nomibites" };
    return {
      title: `${product.name} - Nomibites`,
      description: product.description || "Freshly baked by Bites Numi",
    };
  } catch {
    return { title: "Detail Produk - Nomibites" };
  }
}

export default async function ProductDetailPage({
  params,
}: {
  params: { id: string };
}) {
  let user = null;
  let product: any = FALLBACK_PRODUCTS[params.id] || null;
  let reviews: any[] = [];
  const settingsMap: Record<string, string> = {
    canteen_location: "Kantin Utama FEB Universitas Diponegoro (Tembalang, Semarang)",
    contact_whatsapp: "6281234567890",
  };

  try {
    user = await getCurrentUser();
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      const supabase = createClient();
      const [productRes, reviewsRes, settingsRes] = await Promise.all([
        supabase
          .from("products")
          .select("*, product_categories(name)")
          .eq("id", params.id)
          .single(),
        supabase
          .from("feedback")
          .select("*, profiles(full_name)")
          .eq("product_id", params.id)
          .order("created_at", { ascending: false }),
        supabase.from("site_settings").select("*"),
      ]);

      if (productRes.data) {
        product = productRes.data;
      }
      if (reviewsRes.data) {
        reviews = reviewsRes.data;
      }
      if (settingsRes.data) {
        for (const row of settingsRes.data) {
          settingsMap[row.key] = row.value ?? "";
        }
      }
    }
  } catch (err) {
    console.error("ProductDetailPage fetch error:", err);
  }

  if (!product) {
    notFound();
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
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <ProductDetailClient
            product={product}
            reviews={reviews}
          />
        </div>
      </main>

      <StoreFooter settings={settingsMap} />
    </div>
  );
}
