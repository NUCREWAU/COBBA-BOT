import type { NextConfig } from "next";

function contentSecurityPolicy() {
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
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  { key: "Content-Security-Policy", value: contentSecurityPolicy() },
];

if (process.env.NODE_ENV === "production") {
  securityHeaders.push({
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  });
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
      { source: "/portal/pay/timesheets", destination: "/portal/pay", permanent: false },
      { source: "/portal/pay/invoices", destination: "/portal/pay", permanent: false },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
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
