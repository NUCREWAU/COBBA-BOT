import "server-only";

import { GATEWAY_MODEL, GATEWAY_URL, GROK_API_URL, GROK_MODEL, gatewayChat, grokOutputText, grokRequest, linesFrom, type LineItem } from "./grok";

export function grokConfigured() {
  return Boolean(process.env.XAI_API_KEY?.trim() || process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL);
}

async function gatewayToken() {
  const key = process.env.AI_GATEWAY_API_KEY?.trim();
  if (key) return key;
  if (!process.env.VERCEL) return "";
  try {
    const { getVercelOidcToken } = await import("@vercel/oidc");
    return (await getVercelOidcToken()) || "";
  } catch {
    return "";
  }
}

async function postGrok(url: string, token: string, body: unknown) {
  const response = await fetch(url, {
    method: "POST",
    signal: AbortSignal.timeout(20000),
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) return "";
  const payload = (await response.json()) as Parameters<typeof grokOutputText>[0];
  return grokOutputText(payload);
}

async function askGrok(items: LineItem[]) {
  const gateway = await gatewayToken();
  const direct = process.env.XAI_API_KEY?.trim() ?? "";
  if (gateway) {
    const text = await postGrok(GATEWAY_URL, gateway, gatewayChat(items, process.env.AI_GATEWAY_MODEL?.trim() || GATEWAY_MODEL));
    if (text) return text;
  }
  if (direct) return postGrok(GROK_API_URL, direct, grokRequest(items, process.env.XAI_MODEL?.trim() || GROK_MODEL));
  return "";
}

export async function natePass(items: LineItem[]) {
  if (items.length === 0) return { send: "", nudge: "", audit: "", usedNate: false };
  try {
    const lines = linesFrom(await askGrok(items));
    if (!lines) return { send: "", nudge: "", audit: "", usedNate: false };
    return { ...lines, usedNate: true };
  } catch {
    return { send: "", nudge: "", audit: "", usedNate: false };
  }
}

export async function nateLines(items: LineItem[]) {
  const pass = await natePass(items);
  return { send: pass.send, nudge: pass.nudge, usedNate: pass.usedNate };
}

export async function natePackLine() {
  try {
    const lines = linesFrom(await askGrok([{ title: "Mobilisation pack", kind: "pack", step: "complete" }]));
    return lines?.send ?? "";
  } catch {
    return "";
  }
}
