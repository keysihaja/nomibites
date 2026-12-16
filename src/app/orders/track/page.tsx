import { getCurrentUser } from "@/lib/auth";
import { getStoreSettings } from "@/lib/menu/store";
import { StoreNavbar } from "@/components/store/navbar";
import { StoreFooter } from "@/components/store/footer";
import { TrackOrderClient } from "@/components/store/track-order-client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Lacak Pesanan | Nomi Bites",
  description: "Cek status pesanan Anda dengan kode lacak.",
};

export default async function TrackOrderPage() {
  const [user, settings] = await Promise.all([getCurrentUser(), getStoreSettings()]);
  return (
    <div className="min-h-screen flex flex-col bg-cream text-charcoal">
      <StoreNavbar
        user={user ? { id: user.id, role: user.role, fullName: user.full_name, email: user.email } : null}
      />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-6 py-10 lg:px-8 lg:py-14">
          <h1 className="font-display text-3xl font-bold text-chocolate">Lacak Pesanan</h1>
          <p className="mt-2 text-sm text-mutedbrown">
            Masukkan kode lacak yang kamu terima saat checkout untuk melihat status pesanan.
          </p>
          <div className="mt-8">
            <TrackOrderClient />
          </div>
        </div>
      </main>
      <StoreFooter settings={settings} />
    </div>
  );
}
