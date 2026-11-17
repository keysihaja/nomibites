import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { StoreNavbar } from "@/components/store/navbar";
import { StoreFooter } from "@/components/store/footer";
import { CheckoutClient } from "@/components/store/checkout-client";

export const metadata = { title: "Checkout Pesanan" };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const user = await getCurrentUser();
  const supabase = createClient();
  const { data: settingsRows } = await supabase.from("site_settings").select("*");

  const settingsMap: Record<string, string> = {};
  for (const row of settingsRows ?? []) {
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
              Checkout Pesanan
            </h1>
            <p className="mt-1 text-sm text-mutedbrown">
              Lengkapi data pemesanan dan konfirmasi pembayaran manual Anda.
            </p>
          </div>

          <CheckoutClient
            user={
              user
                ? {
                    id: user.id,
                    email: user.email,
                    fullName: user.full_name,
                    phone: user.phone,
                    address: user.address,
                  }
                : null
            }
            settings={settingsMap}
          />
        </div>
      </main>

      <StoreFooter settings={settingsMap} />
    </div>
  );
}
