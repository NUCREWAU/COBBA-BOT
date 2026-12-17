import { headers } from "next/headers";

export async function safeOrigin() {
  let headerList: Awaited<ReturnType<typeof headers>>;
  try {
    headerList = await headers();
  } catch {
    return "https://cobbabot.com.au";
  }
  const host = (headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "").split(",")[0]?.trim() ?? "";
  const hostname = host.split(":")[0]?.toLowerCase() ?? "";
  const local = hostname === "localhost" || hostname === "127.0.0.1";
  const allowed =
    local ||
    hostname === "cobbabot.com.au" ||
    hostname.endsWith(".cobbabot.com.au") ||
    hostname.endsWith(".vercel.app");
  if (!allowed || !host) return "https://cobbabot.com.au";
  return `${local ? "http" : "https"}://${host}`;
}
