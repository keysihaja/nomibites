import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { StoreNavbar } from "@/components/store/navbar";
import { StoreFooter } from "@/components/store/footer";
import { ProductDetailClient } from "@/components/store/product-detail-client";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data: product } = await supabase
    .from("products")
    .select("name, description")
    .eq("id", params.id)
    .single();

  if (!product) return { title: "Produk Tidak Ditemukan" };
  return {
    title: product.name,
    description: product.description || "Freshly baked by Bites Numi",
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const user = await getCurrentUser();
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

  if (!productRes.data) {
    notFound();
  }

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
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <ProductDetailClient
            product={productRes.data as any}
            reviews={(reviewsRes.data as any[]) ?? []}
          />
        </div>
      </main>

      <StoreFooter settings={settingsMap} />
    </div>
  );
}
