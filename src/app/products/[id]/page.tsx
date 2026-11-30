import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import {
  getProductDetail,
  getStoreSettings,
} from "@/lib/menu/store";
import { StoreNavbar } from "@/components/store/navbar";
import { StoreFooter } from "@/components/store/footer";
import { ProductDetailClient } from "@/components/store/product-detail-client";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: { id: string };
}) {
  try {
    const data = await getProductDetail(params.id);
    if (!data) return { title: "Menu Tidak Ditemukan - Nomibites" };
    return {
      title: `${data.product.name} - Nomibites`,
      description:
        data.product.description ||
        "Camilan manis homemade dari Nomibites.",
    };
  } catch {
    return { title: "Detail Menu - Nomibites" };
  }
}

export default async function ProductDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const [user, detail, settings] = await Promise.all([
    getCurrentUser(),
    getProductDetail(params.id),
    getStoreSettings(),
  ]);

  if (!detail) {
    notFound();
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

      <main className="flex-1 py-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <ProductDetailClient
            product={detail.product}
            reviews={[]}
            whatsapp={settings.contact_whatsapp}
          />
        </div>
      </main>

      <StoreFooter settings={settings} />
    </div>
  );
}
