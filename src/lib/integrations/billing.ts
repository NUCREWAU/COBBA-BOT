import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

export function paymentsConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
}

export function priceFor(plan: "bronze" | "silver" | "gold") {
  if (plan === "bronze") return process.env.STRIPE_PRICE_BRONZE ?? "";
  if (plan === "silver") return process.env.STRIPE_PRICE_SILVER ?? "";
  return process.env.STRIPE_PRICE_GOLD ?? "";
}

export function readStripeEvent(raw: string, header: string | null) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET ?? "";
  if (!secret || !header) return null;
  const timestamp = header.split(",").find((part) => part.startsWith("t="))?.slice(2);
  const signatures = header
    .split(",")
    .filter((part) => part.startsWith("v1="))
    .map((part) => part.slice(3));
  if (!timestamp || signatures.length === 0) return null;
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return null;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${raw}`).digest("hex");
  const valid = signatures.some((signature) => {
    const left = Buffer.from(expected);
    const right = Buffer.from(signature);
    return left.length === right.length && timingSafeEqual(left, right);
  });
  if (!valid) return null;
  try {
    return JSON.parse(raw) as {
      type?: string;
      data?: { object?: { metadata?: { tenant_id?: string; plan?: string }; client_reference_id?: string; customer?: string; subscription?: string } };
    };
  } catch {
    return null;
  }
}
