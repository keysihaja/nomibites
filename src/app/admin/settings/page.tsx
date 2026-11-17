import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { SettingsClient } from "@/components/admin/settings-client";

export const metadata = { title: "Business Settings" };
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireAdmin();
  const supabase = createClient();

  const { data: settingsRows } = await supabase.from("site_settings").select("*");

  const settingsMap: Record<string, string> = {};
  for (const row of settingsRows ?? []) {
    settingsMap[row.key] = row.value ?? "";
  }

  return <SettingsClient initialSettings={settingsMap} />;
}
