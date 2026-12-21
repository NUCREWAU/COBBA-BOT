const LIVE_ORIGIN = "https://cobbabot.com.au";
export const DNS_CNAME_VALUE = "cname.vercel-dns.com";

export type TenantDomain = {
  custom_domain?: string | null;
  domain_verified_at?: string | null;
};

export function platformHost(hostHeader: string) {
  const hostname = hostHeader.split(",")[0]?.trim().split(":")[0]?.toLowerCase() ?? "";
  if (!hostname) return true;
  if (hostname === "localhost" || hostname === "127.0.0.1") return true;
  if (hostname === "cobbabot.com.au" || hostname.endsWith(".cobbabot.com.au")) return true;
  if (hostname.endsWith(".vercel.app")) return true;
  return false;
}

export function normaliseHost(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/\.$/, "")
    .split(":")[0] ?? "";
}

export function normaliseRootDomain(value: string) {
  let host = normaliseHost(value);
  if (host.startsWith("www.")) host = host.slice(4);
  if (host.startsWith("onboarding.")) host = host.slice("onboarding.".length);
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(host)) return "";
  if (host === "cobbabot.com.au" || host.endsWith(".cobbabot.com.au") || host.endsWith(".vercel.app")) return "";
  return host;
}

export function onboardingHost(rootDomain: string) {
  const root = normaliseRootDomain(rootDomain);
  return root ? `onboarding.${root}` : "";
}

export function tenantOrigin(tenant: TenantDomain) {
  const host = normaliseHost(String(tenant.custom_domain ?? ""));
  if (host && tenant.domain_verified_at && !host.endsWith(".vercel.app") && host !== "vercel.app") {
    return `https://${host}`;
  }
  return LIVE_ORIGIN;
}

export function candidatePathAllowed(pathname: string) {
  return (
    pathname === "/" ||
    pathname.startsWith("/onboarding/") ||
    pathname.startsWith("/pay/sign/") ||
    pathname.startsWith("/track/") ||
    pathname.startsWith("/reference/") ||
    pathname.startsWith("/api/pay/sign/") ||
    pathname.startsWith("/api/track/") ||
    pathname.startsWith("/api/reference/") ||
    pathname === "/api/brand/host-logo" ||
    pathname.startsWith("/_next/") ||
    pathname === "/favicon.ico" ||
    pathname === "/icon.svg" ||
    pathname === "/icon.png" ||
    pathname === "/apple-icon.png" ||
    pathname === "/window.svg"
  );
}

export function candidateSurface(pathname: string) {
  return (
    pathname === "/onboarding" ||
    pathname.startsWith("/onboarding/") ||
    pathname === "/track" ||
    pathname.startsWith("/track/") ||
    pathname === "/reference" ||
    pathname.startsWith("/reference/")
  );
}

export function cnameMatches(records: string[]) {
  return records.some((record) => {
    const host = record.replace(/\.$/, "").toLowerCase();
    return host === DNS_CNAME_VALUE || host.endsWith(".vercel-dns.com");
  });
}
