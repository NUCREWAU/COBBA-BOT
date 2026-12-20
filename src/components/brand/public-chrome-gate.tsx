import { headers } from "next/headers";
import { PublicChrome } from "@/components/brand/public-chrome";
import { platformHost } from "@/lib/brand/domain";

export async function PublicChromeGate() {
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "";
  if (!platformHost(host)) return null;
  return <PublicChrome />;
}
