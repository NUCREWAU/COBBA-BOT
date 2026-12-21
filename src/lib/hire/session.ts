import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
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

/** The signed-in user and their customer. Preview uses the Client A demo. */
export async function requireMember(): Promise<Member> {
  if (hireDemoEnabled()) return DEMO_MEMBER;
  if (!isSupabaseConfigured()) redirect("/sign-in");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const path = (await headers()).get("x-request-path") || "/portal/hire";
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(path)}`);
  const { data } = await supabase
    .from("customer_members")
    .select("customer_id, full_name, email, mobile, role, customers(name, timezone)")
    .eq("user_id", user.id)
    .limit(1)
    .single();
  if (!data) redirect("/sign-in?error=no-customer");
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
