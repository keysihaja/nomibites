import { requireAdmin } from "@/lib/auth";
import { ProductsClient } from "@/components/admin/products-client";
import { getAdminMenuData } from "@/lib/menu/store";

export const metadata = { title: "Menu & Produk" };
export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  await requireAdmin();
  const { products, categories, source } = await getAdminMenuData();

  return (
    <ProductsClient
      initialProducts={products}
      categories={categories}
      source={source}
    />
  );
}
