import "server-only";

import { GROK_API_URL, GROK_MODEL, grokOutputText, grokRequest } from "./grok";

const DEFAULT_SEND = "Cobba Bot here. Your mobilisation checklist is open. Tap the link and send what it asks for.";
const DEFAULT_NUDGE = "Cobba Bot here. Still waiting on your checklist. The same link is below.";

export function grokConfigured() {
  return Boolean(process.env.XAI_API_KEY?.trim());
}

function cleanLine(value: unknown, fallback: string) {
  if (typeof value !== "string") return fallback;
  const line = value.replace(/https?:\/\/\S+/gi, "").replace(/[\r\n]+/g, " ").trim().slice(0, 140);
  return line.length > 8 ? line : fallback;
}

export async function nateLines(items: { title: string; kind: string; step: string }[]) {
  const key = process.env.XAI_API_KEY?.trim();
  if (!key || items.length === 0) return { send: DEFAULT_SEND, nudge: DEFAULT_NUDGE, usedNate: false };
  try {
    const response = await fetch(GROK_API_URL, {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(grokRequest(items, process.env.XAI_MODEL?.trim() || GROK_MODEL)),
    });
    if (!response.ok) return { send: DEFAULT_SEND, nudge: DEFAULT_NUDGE, usedNate: false };
    const payload = (await response.json()) as Parameters<typeof grokOutputText>[0];
    const parsed = JSON.parse(grokOutputText(payload)) as { send?: unknown; nudge?: unknown };
    return {
      send: cleanLine(parsed.send, DEFAULT_SEND),
      nudge: cleanLine(parsed.nudge, DEFAULT_NUDGE),
      usedNate: true,
    };
  } catch {
    return { send: DEFAULT_SEND, nudge: DEFAULT_NUDGE, usedNate: false };
  }
}
