import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { gatewayToken, grokCallConfigured } from "@/lib/engine/gateway-auth";
import { GATEWAY_URL, GROK_MODEL } from "@/lib/engine/grok";

const XAI_CHAT_URL = "https://api.x.ai/v1/chat/completions";
const CHECK_PROMPT = "Reply with exactly ACCEPTED or FLAGGED. Flag a blank or unreadable onboarding image. Do not describe it.";

export function documentChecksEnabled() {
  return process.env.XAI_DOCUMENT_CHECKS === "on" && grokCallConfigured();
}

function checkModel(direct: boolean) {
  if (direct) return process.env.XAI_DOCUMENT_MODEL?.trim() || "grok-4";
  const configured = process.env.XAI_DOCUMENT_MODEL?.trim() || process.env.AI_GATEWAY_MODEL?.trim();
  if (configured?.includes("/")) return configured;
  return `spacexai/${process.env.XAI_MODEL?.trim() || GROK_MODEL}`;
}

function checkBody(model: string, file: { bytes: Uint8Array; mime: string }) {
  return {
    model,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: CHECK_PROMPT },
          {
            type: "image_url",
            image_url: { url: `data:${file.mime};base64,${Buffer.from(file.bytes).toString("base64")}` },
          },
        ],
      },
    ],
  };
}

async function readCheck(url: string, token: string, body: unknown) {
  const response = await fetch(url, {
    method: "POST",
    signal: AbortSignal.timeout(20000),
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) return { ran: true as const, status: "pending" as const };
  const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const answer = payload.choices?.[0]?.message?.content ?? "";
  if (answer.includes("FLAGGED")) return { ran: true as const, status: "flagged" as const };
  if (answer.includes("ACCEPTED")) return { ran: true as const, status: "accepted" as const };
  return { ran: true as const, status: "pending" as const };
}

export async function checkDocument(file: { bytes: Uint8Array; mime: string }) {
  if (!documentChecksEnabled()) return { ran: false as const, status: "pending" as const };
  if (!file.mime.startsWith("image/")) return { ran: true as const, status: "pending" as const };
  try {
    const direct = process.env.XAI_API_KEY?.trim() ?? "";
    if (direct) return readCheck(XAI_CHAT_URL, direct, checkBody(checkModel(true), file));
    const gateway = await gatewayToken();
    if (!gateway) return { ran: true as const, status: "pending" as const };
    return readCheck(GATEWAY_URL, gateway, checkBody(checkModel(false), file));
  } catch {
    return { ran: true as const, status: "pending" as const };
  }
}

export async function applyDocumentCheck(
  admin: SupabaseClient,
  input: { documentId: string; itemId: string; tenantId: string; preview: Uint8Array },
) {
  if (!documentChecksEnabled()) return;
  try {
    const result = await checkDocument({ bytes: input.preview, mime: "image/jpeg" });
    if (!result.ran) return;
    await admin.from("documents").update({ check_status: result.status }).eq("id", input.documentId).eq("tenant_id", input.tenantId);
    if (result.status === "flagged") {
      await admin.from("mobilisation_items").update({ status: "needs_you" }).eq("id", input.itemId).eq("tenant_id", input.tenantId);
    }
  } catch {
    // The file stays stored if the check cannot finish.
  }
}
