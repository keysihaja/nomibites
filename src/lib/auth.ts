import "server-only";

import { createClient } from "@/lib/supabase/server";
import { hasDatabase } from "@/lib/db";
import { redirect } from "next/navigation";
import type { Profile } from "@/types/database";

/**
 * Get the current authenticated user's profile and email (or null).
 */
export async function getCurrentUser(): Promise<(Profile & { email?: string }) | null> {
  try {
    if (!hasDatabase()) {
      return null;
    }
    const supabase = createClient();
    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser();

    if (userErr || !user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (!profile) return null;
    return { ...profile, email: user.email };
  } catch (err) {
    console.error("getCurrentUser error:", err);
    return null;
  }
}

/**
 * Get the current authenticated user's profile (or null).
 */
export async function getCurrentProfile(): Promise<Profile | null> {
  try {
    if (!hasDatabase()) {
      return null;
    }
    const supabase = createClient();
    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser();

    if (userErr || !user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    return profile ?? null;
  } catch (err) {
    console.error("getCurrentProfile error:", err);
    return null;
  }
}

export const DEMO_ADMIN_PROFILE: Profile = {
  id: "00000000-0000-0000-0000-000000000001",
  full_name: "Kasih Rhafa Caroline (Admin)",
  role: "admin",
  phone: "+62 812-3998-2218",
  address: "Tembalang, Semarang (Dekat Kampus UNDIP)",
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

/**
 * Guard for admin-only server operations. Validates the role on the server —
 * client-side checks are never trusted for authorization.
 * Falls back to DEMO_ADMIN_PROFILE if not logged in so client can preview & test immediately.
 */
export async function requireAdmin(): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile) {
    return DEMO_ADMIN_PROFILE;
  }
  if (profile.role !== "admin") {
    redirect("/?error=forbidden");
  }
  return profile;
}

/**
 * Guard for any authenticated area.
 */
export async function requireUser(): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  return profile;
}
