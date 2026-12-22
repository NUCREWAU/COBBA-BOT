import type { NextConfig } from "next";

function contentSecurityPolicy(frameAncestors: "'none'" | "'self'") {
  // The browser talks to the Sydney project for login. The host is public.
  // Env is not always loaded when this file is evaluated, so the allow-list is explicit.
  const connect = "'self' https://*.supabase.co wss://*.supabase.co";
  return [
    "default-src 'self'",
    "img-src 'self' data: blob:",
    "style-src 'self' 'unsafe-inline'",
    "script-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    `connect-src ${connect}`,
    `frame-ancestors ${frameAncestors}`,
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

function securityHeaders(frame: "deny" | "sameorigin") {
  const headers = [
    { key: "X-Frame-Options", value: frame === "deny" ? "DENY" : "SAMEORIGIN" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    { key: "X-DNS-Prefetch-Control", value: "off" },
    { key: "Content-Security-Policy", value: contentSecurityPolicy(frame === "deny" ? "'none'" : "'self'") },
  ];
  if (process.env.NODE_ENV === "production") {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains; preload",
    });
  }
  return headers;
}

const nextConfig: NextConfig = {
  serverExternalPackages: ["sharp", "mupdf", "tesseract.js"],
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return [
      { source: "/login", destination: "/sign-in", permanent: false },
      { source: "/signup", destination: "/waitlist", permanent: false },
      { source: "/sign-up", destination: "/waitlist", permanent: false },
      { source: "/start-trial", destination: "/waitlist", permanent: false },
      { source: "/forgot-password", destination: "/sign-in?reset=1", permanent: false },
      { source: "/portal/pay/invoices", destination: "/portal/pay", permanent: false },
    ];
  },
  async headers() {
    return [
      { source: "/((?!api/portal/setup/credit-pdf$|api/portal/hire/cv$|api/portal/onboard/cv$|api/pay/sign/.+/pdf$).*)", headers: securityHeaders("deny") },
      { source: "/api/portal/setup/credit-pdf", headers: securityHeaders("sameorigin") },
      { source: "/api/portal/hire/cv", headers: securityHeaders("sameorigin") },
      { source: "/api/portal/onboard/cv", headers: securityHeaders("sameorigin") },
      { source: "/api/pay/sign/:token/pdf", headers: securityHeaders("sameorigin") },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
