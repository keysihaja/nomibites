import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { ProductsClient } from "@/components/admin/products-client";
import type { Product, ProductCategory } from "@/types/database";

export const metadata = { title: "Products" };
export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  await requireAdmin();
  const supabase = createClient();

  const [productsRes, categoriesRes] = await Promise.all([
    supabase
      .from("products")
      .select("*, product_categories(name)")
      .order("name"),
    supabase.from("product_categories").select("*").order("name"),
  ]);

  return (
    <ProductsClient
      initialProducts={(productsRes.data as Product[]) ?? []}
      categories={(categoriesRes.data as ProductCategory[]) ?? []}
    />
  );
}
