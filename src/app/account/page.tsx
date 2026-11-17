import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { StoreNavbar } from "@/components/store/navbar";
import { StoreFooter } from "@/components/store/footer";
import { AccountClient } from "@/components/store/account-client";
import type { Profile, Order, Product, Feedback, Complaint } from "@/types/database";

export const metadata = { title: "Akun Pelanggan" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/account");
  }

  const supabase = createClient();

  const [profileRes, ordersRes, feedbackRes, complaintsRes, productsRes, settingsRes] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("customer_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("feedback")
        .select("*")
        .eq("customer_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("complaints")
        .select("*")
        .eq("customer_id", user.id)
        .order("created_at", { ascending: false }),
      supabase.from("products").select("*").eq("is_active", true).order("name"),
      supabase.from("site_settings").select("*"),
    ]);

  const settingsRows = settingsRes.data ?? [];
  const settingsMap: Record<string, string> = {};
  for (const row of settingsRows) {
    settingsMap[row.key] = row.value ?? "";
  }

  return (
    <div className="min-h-screen flex flex-col bg-cream text-charcoal">
      <StoreNavbar
        user={{
          id: user.id,
          role: user.role,
          fullName: user.full_name,
          email: user.email,
        }}
      />

      <main className="flex-1 py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="font-display text-3xl font-bold text-chocolate sm:text-4xl">
              Portal Pelanggan
            </h1>
            <p className="mt-1 text-sm text-mutedbrown">
              Kelola pesanan Anda, pantau status pengantaran, dan sampaikan ulasan produk.
            </p>
          </div>

          <AccountClient
            profile={profileRes.data as Profile}
            orders={(ordersRes.data as any[]) ?? []}
            feedbackList={(feedbackRes.data as Feedback[]) ?? []}
            complaints={(complaintsRes.data as Complaint[]) ?? []}
            products={(productsRes.data as Product[]) ?? []}
          />
        </div>
      </main>

      <StoreFooter settings={settingsMap} />
    </div>
  );
}
