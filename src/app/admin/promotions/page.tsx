import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { PromotionsClient } from "@/components/admin/promotions-client";
import type { Promotion } from "@/types/database";

export const metadata = { title: "Promotions & Vouchers" };
export const dynamic = "force-dynamic";

export default async function AdminPromotionsPage() {
  await requireAdmin();
  const supabase = createClient();

  const { data: promotions } = await supabase
    .from("promotions")
    .select("*")
    .order("created_at", { ascending: false });

  return <PromotionsClient initialPromotions={(promotions as Promotion[]) ?? []} />;
}
