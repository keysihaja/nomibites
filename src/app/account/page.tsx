import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { StoreNavbar } from "@/components/store/navbar";
import { StoreFooter } from "@/components/store/footer";
import { AccountClient } from "@/components/store/account-client";
import type { Profile, Order, Product, Feedback, Complaint } from "@/types/database";

export const metadata = { title: "Akun Pelanggan" };
export const dynamic = "force-dynamic";

interface AccountPageProps {
  searchParams?: { registered?: string };
}

export default async function AccountPage({ searchParams }: AccountPageProps) {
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

  // Surface database problems through the route error boundary instead of
  // rendering a broken account page with null data.
  const queryError =
    profileRes.error ||
    ordersRes.error ||
    feedbackRes.error ||
    complaintsRes.error ||
    productsRes.error ||
    settingsRes.error;
  if (queryError) {
    throw new Error(`Gagal memuat data akun: ${queryError.message}`);
  }

  // getCurrentUser() already resolves the profile; use it as a safe fallback
  // when the direct profile lookup returns no row for an older account.
  const profile: Profile = (profileRes.data as Profile | null) ?? user;
  const orders = (((ordersRes.data as any[]) ?? []) as Order[]).map((order) => ({
    ...order,
    order_items: (order as any).order_items ?? [],
  }));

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

          {searchParams?.registered === "1" && (
            <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              <strong>Akun pelanggan berhasil dibuat.</strong> Selamat datang di Nomibites!
              Profil dan riwayat pesanan Anda kini tersimpan di akun ini.
            </div>
          )}

          <AccountClient
            profile={profile}
            orders={orders}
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
