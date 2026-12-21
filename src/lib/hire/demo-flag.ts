/** Client A demo for preview and local review. Production stays on real sign-in and data. */
export function hireDemoEnabled() {
  const flag = (process.env.COBBA_HIRE_DEMO ?? "").trim();
  if (flag === "0") return false;
  if (flag === "1") return true;
  return process.env.VERCEL_ENV !== "production";
}

export function safePortalNext(value: string | null | undefined) {
  if (!value) return "/app";
  if (value === "/portal" || value.startsWith("/portal/")) return value;
  return "/app";
}
