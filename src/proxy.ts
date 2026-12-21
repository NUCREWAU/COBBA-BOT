import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { candidatePathAllowed, normaliseHost, platformHost } from "@/lib/brand/domain";
import { verifiedTenantForHost } from "@/lib/brand/host-tenant";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { hireDemoEnabled } from "@/lib/hire/demo-flag";
import { isPortalUnlocked, portalPathIsGated, type SetupCustomer } from "@/lib/hire/setup";

const IDLE_MS = 30 * 60 * 1000;
const MAX_MS = 12 * 60 * 60 * 1000;

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  };
}

function plain(message: string, status: number) {
  return new NextResponse(message, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}

const NEUTRAL_ICON = Uint8Array.from(
  atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="),
  (char) => char.charCodeAt(0),
);

function candidateAsset(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path !== "/favicon.ico" && path !== "/icon.svg" && path !== "/icon.png" && path !== "/apple-icon.png") return false;
  const host = normaliseHost(request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "");
  if (!platformHost(host)) return true;
  const referer = request.headers.get("referer") ?? "";
  return /\/(onboarding|track|reference)\//.test(referer);
}

async function customHostResponse(request: NextRequest) {
  const host = normaliseHost(request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "");
  if (platformHost(host)) return null;
  const tenant = await verifiedTenantForHost(host);
  if (!tenant) return plain("This onboarding site is not ready.", 404);
  if (!candidatePathAllowed(request.nextUrl.pathname)) return plain("This page is not available.", 404);
  const headers = new Headers(request.headers);
  headers.set("x-tenant-host", host);
  headers.set("x-tenant-name", tenant.name);
  return NextResponse.next({ request: { headers } });
}

export async function proxy(request: NextRequest) {
  if (candidateAsset(request)) {
    return new NextResponse(NEUTRAL_ICON, {
      headers: { "content-type": "image/png", "cache-control": "no-store" },
    });
  }
  const hosted = await customHostResponse(request);
  if (hosted) return hosted;
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-request-path", request.nextUrl.pathname);
  requestHeaders.set("x-request-search", request.nextUrl.search);
  const path = request.nextUrl.pathname;
  const portal = path === "/portal" || path.startsWith("/portal/");
  const teamArea = /^\/app\/team\/(review|searches|approvals|payroll|rates|esign|admins)(\/|$)/.test(path);
  if ((portal || teamArea) && hireDemoEnabled()) {
    const pendingPreview = request.nextUrl.searchParams.get("preview") === "pending" || request.nextUrl.searchParams.get("previewLocked") === "1";
    const gated = path.startsWith("/portal/hire") || path.startsWith("/portal/onboard") || path.startsWith("/portal/pay") || path === "/portal/settings";
    if (pendingPreview && gated) {
      const url = request.nextUrl.clone();
      url.pathname = "/portal/setup";
      url.search = "preview=pending";
      return NextResponse.redirect(url);
    }
    return NextResponse.next({ request: { headers: requestHeaders } });
  }
  if (!path.startsWith("/app") && !portal) return NextResponse.next({ request: { headers: requestHeaders } });
  if (!isSupabaseConfigured()) return NextResponse.next();

  requestHeaders.set("x-cobba-path", request.nextUrl.pathname);
  requestHeaders.set("x-cobba-candidate", request.nextUrl.searchParams.get("c") ?? "");
  let response = NextResponse.next({ request: { headers: requestHeaders } });
  let pending: { name: string; value: string; options?: Parameters<typeof response.cookies.set>[2] }[] = [];

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          pending = cookiesToSet;
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request: { headers: requestHeaders } });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    const url = request.nextUrl.clone();
    url.pathname = "/sign-in";
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  if (portal || path.startsWith("/app")) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
    if (profile?.role === "candidate") {
      await supabase.auth.signOut();
      const url = request.nextUrl.clone();
      url.pathname = "/sign-in";
      url.search = "";
      url.searchParams.set("error", "candidate");
      const blocked = NextResponse.redirect(url);
      pending.forEach(({ name, value, options }) => blocked.cookies.set(name, value, options));
      return blocked;
    }
  }

  const now = Date.now();
  const seen = Number(request.cookies.get("cb_seen")?.value ?? "0");
  const start = Number(request.cookies.get("cb_start")?.value ?? "0");
  if ((seen > 0 && now - seen > IDLE_MS) || (start > 0 && now - start > MAX_MS)) {
    await supabase.auth.signOut();
    const url = request.nextUrl.clone();
    url.pathname = "/sign-in";
    url.search = "";
    url.searchParams.set("notice", "ended");
    const redirect = NextResponse.redirect(url);
    pending.forEach(({ name, value, options }) => redirect.cookies.set(name, value, options));
    redirect.cookies.set("cb_seen", "", { ...cookieOptions(), maxAge: 0 });
    redirect.cookies.set("cb_start", "", { ...cookieOptions(), maxAge: 0 });
    return redirect;
  }

  response.cookies.set("cb_seen", String(now), cookieOptions());
  response.cookies.set("cb_start", String(start || now), cookieOptions());

  if (portal && portalPathIsGated(path) && data.user) {
    const { data: member } = await supabase.from("customer_members").select("customer_id").eq("user_id", data.user.id).limit(1).maybeSingle();
    if (member?.customer_id) {
      const [{ data: customer }, sites] = await Promise.all([
        supabase.from("customers").select("name, abn, business_address, billing_email, hiring_manager_name, hiring_manager_email, hiring_manager_mobile, mobilisation_contact_name, mobilisation_contact_email, mobilisation_contact_mobile, billing_on_file, subscription_status, plan_tier, terms_signed_on, brand_logo_url, brand_colour, setup_credit_application_done, approval_status, account_approved_at").eq("id", member.customer_id).maybeSingle(),
        supabase.from("hire_sites").select("id").eq("customer_id", member.customer_id),
      ]);
      if (customer && !isPortalUnlocked(customer as SetupCustomer, sites.data ?? [])) {
        const url = request.nextUrl.clone();
        url.pathname = "/portal/setup";
        url.search = "gate=1";
        const locked = NextResponse.redirect(url);
        pending.forEach(({ name, value, options }) => locked.cookies.set(name, value, options));
        locked.cookies.set("cb_seen", String(now), cookieOptions());
        locked.cookies.set("cb_start", String(start || now), cookieOptions());
        return locked;
      }
    }
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
