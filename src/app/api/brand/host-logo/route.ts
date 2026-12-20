import { headers } from "next/headers";
import { logoContentType, readLogoBytes } from "@/lib/brand/logo";
import { verifiedTenantForHost } from "@/lib/brand/host-tenant";

export async function GET() {
  const headerList = await headers();
  const host = headerList.get("x-tenant-host") ?? headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "";
  const tenant = await verifiedTenantForHost(host);
  const path = tenant?.logo_path ?? "";
  if (!path) return new Response("Not found.", { status: 404 });
  const bytes = await readLogoBytes(path);
  if (!bytes) return new Response("Not found.", { status: 404 });
  return new Response(bytes, {
    headers: {
      "Content-Type": logoContentType(path),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
