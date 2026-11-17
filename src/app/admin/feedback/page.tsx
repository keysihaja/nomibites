import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { FeedbackClient } from "@/components/admin/feedback-client";

export const metadata = { title: "Feedback & Complaints" };
export const dynamic = "force-dynamic";

export default async function AdminFeedbackPage() {
  await requireAdmin();
  const supabase = createClient();

  const [feedbackRes, complaintsRes] = await Promise.all([
    supabase
      .from("feedback")
      .select("*, profiles(full_name), products(name)")
      .order("created_at", { ascending: false }),
    supabase
      .from("complaints")
      .select("*, profiles(full_name, phone), orders(order_number)")
      .order("created_at", { ascending: false }),
  ]);

  return (
    <FeedbackClient
      initialFeedback={(feedbackRes.data as any) ?? []}
      initialComplaints={(complaintsRes.data as any) ?? []}
    />
  );
}
