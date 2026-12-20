import { createAdminClient } from "@/lib/supabase/admin";
import { parseInboundSms, receiveInboundSms, webhookSecretOk } from "@/lib/sms/inbound";

async function fieldsFrom(request: Request) {
  const url = new URL(request.url);
  const fields: Record<string, unknown> = {};
  url.searchParams.forEach((value, key) => {
    fields[key] = value;
  });
  if (request.method === "GET" || request.method === "HEAD") return fields;
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("application/json")) {
    const payload = await request.json().catch(() => null);
    if (payload && typeof payload === "object" && !Array.isArray(payload)) Object.assign(fields, payload as Record<string, unknown>);
    return fields;
  }
  const raw = await request.text();
  if (!raw) return fields;
  if (type.includes("application/x-www-form-urlencoded") || raw.includes("=")) {
    new URLSearchParams(raw).forEach((value, key) => {
      fields[key] = value;
    });
    return fields;
  }
  try {
    const payload = JSON.parse(raw) as unknown;
    if (payload && typeof payload === "object" && !Array.isArray(payload)) Object.assign(fields, payload as Record<string, unknown>);
  } catch {
    // A callback with no readable body is acknowledged and ignored.
  }
  return fields;
}

async function handle(request: Request) {
  if (!webhookSecretOk(request)) return new Response("Unauthorised", { status: 401 });
  const inbound = parseInboundSms(await fieldsFrom(request));
  if (!inbound) return new Response("OK", { status: 200 });
  const admin = createAdminClient();
  if (!admin) return new Response("Storage is not connected.", { status: 503 });
  const result = await receiveInboundSms(admin, inbound);
  if (!result.ok) return new Response("The reply could not be stored.", { status: 500 });
  return new Response("OK", { status: 200 });
}

export function GET(request: Request) {
  return handle(request);
}

export function POST(request: Request) {
  return handle(request);
}
