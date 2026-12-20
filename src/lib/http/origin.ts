import { headers } from "next/headers";
import { outboundOrigin } from "./public-origin";

export async function safeOrigin() {
  let headerList: Awaited<ReturnType<typeof headers>>;
  try {
    headerList = await headers();
  } catch {
    return outboundOrigin("");
  }
  return outboundOrigin(headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "");
}
