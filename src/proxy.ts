import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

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

export async function proxy(request: NextRequest) {
  if (!request.nextUrl.pathname.startsWith("/app")) return NextResponse.next();
  if (!isSupabaseConfigured()) return NextResponse.next();

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-cobba-path", request.nextUrl.pathname);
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

  const factors = await supabase.auth.mfa.listFactors();
  const aal = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const verified = (factors.data?.totp ?? []).some((factor) => factor.status === "verified");
  const onMfa = request.nextUrl.pathname.startsWith("/app/mfa");
  if (verified && aal.data?.currentLevel !== "aal2" && !onMfa) {
    const url = request.nextUrl.clone();
    url.pathname = "/app/mfa";
    url.search = "";
    const redirect = NextResponse.redirect(url);
    pending.forEach(({ name, value, options }) => redirect.cookies.set(name, value, options));
    return redirect;
  }

  response.cookies.set("cb_seen", String(now), cookieOptions());
  response.cookies.set("cb_start", String(start || now), cookieOptions());
  return response;
}

export const config = {
  matcher: ["/app/:path*"],
};
