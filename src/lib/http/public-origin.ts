const LIVE_ORIGIN = "https://cobbabot.com.au";

export function outboundOrigin(hostHeader: string) {
  const host = hostHeader.split(",")[0]?.trim() ?? "";
  const hostname = host.split(":")[0]?.toLowerCase() ?? "";
  if (!host || !hostname) return LIVE_ORIGIN;
  if (hostname === "localhost" || hostname === "127.0.0.1") return `http://${host}`;
  if (hostname === "cobbabot.com.au" || hostname.endsWith(".cobbabot.com.au")) return `https://${host}`;
  return LIVE_ORIGIN;
}
