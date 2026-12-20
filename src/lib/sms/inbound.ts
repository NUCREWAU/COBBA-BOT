import { createHash, timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { mailConfigured, sendMail } from "@/lib/integrations/mail";

const NUCREW_NUMBER = "61426308950";
const DEFAULT_CC = "hello@cobbabot.com.au";

export type InboundSms = {
  providerKey: string;
  mobile: string;
  destination: string;
  body: string;
  receivedAt: string;
  customRef: string;
};

type Mailer = typeof sendMail;

function text(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return typeof value === "string" ? value.trim() : "";
}

function first(fields: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = text(fields[key]);
    if (value) return value;
  }
  return "";
}

export function normaliseAuMobile(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("0011")) digits = digits.slice(4);
  if (digits.startsWith("610") && digits.length === 12) digits = `61${digits.slice(3)}`;
  if (digits.startsWith("0") && digits.length === 10) digits = `61${digits.slice(1)}`;
  if (digits.startsWith("4") && digits.length === 9) digits = `61${digits}`;
  return digits;
}

export function formatAwstStamp(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const day = new Intl.DateTimeFormat("en-AU", {
    timeZone: "Australia/Perth",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
  const time = new Intl.DateTimeFormat("en-AU", {
    timeZone: "Australia/Perth",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
  return `${day}, ${time} AWST`;
}

function parseReceivedAt(value: string) {
  if (!value) return new Date().toISOString();
  const trimmed = value.trim();
  const utc = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(trimmed)
    ? `${trimmed.replace(" ", "T")}Z`
    : trimmed;
  const date = new Date(utc);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function flatten(input: Record<string, unknown>) {
  const fields: Record<string, unknown> = { ...input };
  const nested = input.mo;
  if (nested && typeof nested === "object" && !Array.isArray(nested)) {
    Object.assign(fields, nested as Record<string, unknown>);
  }
  return fields;
}

export function parseInboundSms(input: Record<string, unknown>): InboundSms | null {
  const fields = flatten(input);
  const mobile = normaliseAuMobile(first(fields, ["mobile", "from", "sender"]));
  const body = first(fields, ["response", "message", "body"]).slice(0, 1600);
  if (mobile.length < 8 || !body) return null;
  const destination = normaliseAuMobile(first(fields, ["longcode", "to", "recipient"]));
  const receivedAt = parseReceivedAt(first(fields, ["datetime_entry", "datetime", "received_at", "timestamp"]));
  const customRef = first(fields, ["custom_string", "ref", "message_ref"]).slice(0, 120);
  const replyId = first(fields, ["response_id", "id"]);
  const outboundId = first(fields, ["message_id"]);
  const providerKey = (
    replyId ||
    (outboundId ? `${outboundId}:${createHash("sha256").update(body).digest("hex").slice(0, 16)}` : "") ||
    createHash("sha256").update(`${mobile}|${body}|${receivedAt}`).digest("hex")
  ).slice(0, 180);
  return { providerKey, mobile, destination, body, receivedAt, customRef };
}

export function inboundCcEmail() {
  const override = (process.env.COBBA_INBOUND_SMS_CC_EMAIL ?? "").trim();
  return override || DEFAULT_CC;
}

export function webhookSecretOk(request: Request) {
  const expected = (process.env.KUDOSITY_WEBHOOK_SECRET ?? "").trim();
  if (!expected) return true;
  const url = new URL(request.url);
  const header = request.headers.get("authorization") ?? "";
  const bearer = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
  const offered = (
    url.searchParams.get("token") ||
    request.headers.get("x-kudosity-token") ||
    request.headers.get("x-webhook-secret") ||
    bearer
  ).trim();
  const left = Buffer.from(offered);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

function rank(state: string) {
  if (state === "running") return 0;
  if (state === "paused") return 1;
  if (state === "complete") return 2;
  if (state === "draft") return 3;
  return 4;
}

function touched(row: { last_tick_at: string | null; deployed_at: string | null; created_at: string }) {
  return row.last_tick_at || row.deployed_at || row.created_at;
}

export async function receiveInboundSms(
  admin: SupabaseClient,
  inbound: InboundSms,
  mail: Mailer = sendMail,
) {
  if (inbound.destination === NUCREW_NUMBER) {
    console.info("inbound sms ignored for the other Kudosity number");
    return { ok: true as const, duplicate: false, matched: false, ignored: true };
  }

  const existing = await admin.from("inbound_sms").select("id").eq("provider_key", inbound.providerKey).maybeSingle();
  if (existing.data?.id) return { ok: true as const, duplicate: true, matched: false, ignored: false };

  const candidates = await admin.from("candidates").select("id, tenant_id, full_name, phone").not("phone", "is", null);
  if (candidates.error) {
    console.error("inbound sms could not match a candidate");
    return { ok: false as const, duplicate: false, matched: false, ignored: false };
  }
  const matches = ((candidates.data ?? []) as { id: string; tenant_id: string; full_name: string; phone: string | null }[])
    .filter((row) => normaliseAuMobile(row.phone ?? "") === inbound.mobile);

  type MobRow = {
    id: string;
    candidate_id: string;
    role_name: string;
    client_name: string;
    site_name: string;
    run_state: string;
    last_tick_at: string | null;
    deployed_at: string | null;
    created_at: string;
  };
  let chosen: {
    candidate: { id: string; tenant_id: string; full_name: string };
    mobilisation: MobRow;
  } | null = null;

  if (matches.length > 0) {
    const mobs = await admin
      .from("mobilisations")
      .select("id, candidate_id, role_name, client_name, site_name, run_state, last_tick_at, deployed_at, created_at")
      .in("candidate_id", matches.map((row) => row.id));
    if (mobs.error) {
      console.error("inbound sms could not match a mobilisation");
      return { ok: false as const, duplicate: false, matched: false, ignored: false };
    }
    const open = ((mobs.data ?? []) as MobRow[])
      .filter((row) => row.run_state !== "archived")
      .sort((a, b) => rank(a.run_state) - rank(b.run_state) || touched(b).localeCompare(touched(a)));
    const mobilisation = open[0];
    const candidate = mobilisation ? matches.find((row) => row.id === mobilisation.candidate_id) : undefined;
    if (mobilisation && candidate) chosen = { candidate, mobilisation };
  }

  const saved = await admin.from("inbound_sms").insert({
    provider_key: inbound.providerKey,
    mobile: inbound.mobile,
    destination: inbound.destination || null,
    body: inbound.body,
    received_at: inbound.receivedAt,
    tenant_id: chosen?.candidate.tenant_id ?? null,
    candidate_id: chosen?.candidate.id ?? null,
    mobilisation_id: chosen?.mobilisation.id ?? null,
    matched: Boolean(chosen),
  }).select("id");
  if (saved.error) {
    const again = await admin.from("inbound_sms").select("id").eq("provider_key", inbound.providerKey).maybeSingle();
    if (again.data?.id) return { ok: true as const, duplicate: true, matched: false, ignored: false };
    console.error("inbound sms could not be stored");
    return { ok: false as const, duplicate: false, matched: false, ignored: false };
  }

  if (!chosen) {
    console.info("inbound sms stored with no matching candidate");
    await copyReply(mail, {
      name: "",
      mobile: inbound.mobile,
      job: "",
      body: inbound.body,
      stamp: formatAwstStamp(inbound.receivedAt),
      mobilisationId: "",
    });
    return { ok: true as const, duplicate: false, matched: false, ignored: false };
  }

  const stamp = formatAwstStamp(inbound.receivedAt);
  const detail = `Inbound SMS reply from the candidate · ${stamp}: ${inbound.body}`.slice(0, 3800);
  await admin.from("mobilisation_events").insert({
    tenant_id: chosen.candidate.tenant_id,
    mobilisation_id: chosen.mobilisation.id,
    kind: "sms",
    detail,
  });
  await admin.from("contacts").insert({
    tenant_id: chosen.candidate.tenant_id,
    mobilisation_id: chosen.mobilisation.id,
    at: inbound.receivedAt,
    by_name: chosen.candidate.full_name || "Candidate",
    channel: "sms",
    note: detail.slice(0, 1000),
  });

  await copyReply(mail, {
    name: chosen.candidate.full_name,
    mobile: inbound.mobile,
    job: [chosen.mobilisation.client_name, chosen.mobilisation.site_name, chosen.mobilisation.role_name].filter(Boolean).join(" · "),
    body: inbound.body,
    stamp,
    mobilisationId: chosen.mobilisation.id,
  });

  return { ok: true as const, duplicate: false, matched: true, ignored: false };
}

async function copyReply(
  mail: Mailer,
  input: { name: string; mobile: string; job: string; body: string; stamp: string; mobilisationId: string },
) {
  if (!mailConfigured()) return;
  const origin = (process.env.NEXT_PUBLIC_SITE_URL || "https://cobbabot.com.au").replace(/\/$/, "");
  const who = input.name || "A candidate";
  try {
    await mail({
      to: inboundCcEmail(),
      subject: input.mobilisationId ? `Inbound SMS reply from ${who}` : "Inbound SMS reply with no matching candidate",
      fromName: "Cobba Bot",
      text: [
        input.mobilisationId ? `${who} replied by SMS.` : "An SMS reply arrived and no candidate matched that mobile.",
        `Mobile: ${input.mobile}`,
        input.job ? `Mobilisation: ${input.job}` : "",
        `Received: ${input.stamp}`,
        "",
        input.body,
        "",
        input.mobilisationId ? `Open the mobilisation: ${origin}/app?c=${input.mobilisationId}` : `Open the desk: ${origin}/app`,
      ].filter((line, index, lines) => line || lines[index - 1]).join("\n"),
    });
  } catch {
    // The reply is already stored. Mail must not fail the webhook.
  }
}
