import { timingSafeEqual } from "node:crypto";
import { advanceRunning } from "@/lib/engine/run";
import { STORAGE_MESSAGE, createAdminClient } from "@/lib/supabase/admin";

function allowed(request: Request) {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization") ?? "";
  if (!secret || header.length !== `Bearer ${secret}`.length) return false;
  return timingSafeEqual(Buffer.from(header), Buffer.from(`Bearer ${secret}`));
}

async function tick(request: Request) {
  if (!allowed(request)) return Response.json({ ok: false }, { status: 401 });
  const admin = createAdminClient();
  if (!admin) return Response.json({ ok: false, message: STORAGE_MESSAGE }, { status: 503 });
  await advanceRunning(admin);
  return Response.json({ ok: true });
}

export function GET(request: Request) {
  return tick(request);
}

export function POST(request: Request) {
  return tick(request);
}
