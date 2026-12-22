import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { clearSessionClock } from "@/lib/auth/session-cookies";
import { hireDemoEnabled } from "./demo-flag";
import { DEMO_MEMBER } from "./demo";

export type Member = {
  userId: string;
  customerId: string;
  customerName: string;
  timezone: string;
  fullName: string;
  email: string;
  mobile: string | null;
  role: "admin" | "manager" | "viewer";
};

async function loadMember(): Promise<Member | null> {
  if (hireDemoEnabled()) return DEMO_MEMBER;
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from("customer_members")
    .select("customer_id, full_name, email, mobile, role, customers(name, timezone)")
    .eq("user_id", user.id)
    .limit(1)
    .single();
  if (!data) return null;
  const customer = (Array.isArray(data.customers) ? data.customers[0] : data.customers) as { name: string; timezone: string } | null;
  return {
    userId: user.id,
    customerId: data.customer_id,
    customerName: customer?.name ?? "",
    timezone: customer?.timezone ?? "Australia/Perth",
    fullName: data.full_name,
    email: data.email,
    mobile: data.mobile,
    role: data.role,
  };
}

/** The signed-in portal member, or null when the API should answer instead of redirecting. */
export async function getMemberOrNull(): Promise<Member | null> {
  return loadMember();
}

/** The signed-in user and their customer. Preview uses the Client A demo. */
export async function requireMember(): Promise<Member> {
  if (hireDemoEnabled()) return DEMO_MEMBER;
  if (!isSupabaseConfigured()) redirect("/sign-in");
  const member = await loadMember();
  const path = (await headers()).get("x-request-path") || "/portal/hire";
  if (!member) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect(`/sign-in?next=${encodeURIComponent(path)}`);
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role === "candidate") {
      await supabase.auth.signOut();
      await clearSessionClock();
      redirect("/sign-in?error=candidate");
    }
    redirect("/sign-in?error=no-customer");
  }
  return member;
}
