import "server-only";

const DEFAULT_SEND = "Cobba Bot here. Your mobilisation checklist is open. Tap the link and send what it asks for.";
const DEFAULT_NUDGE = "Cobba Bot here. Still waiting on your checklist. The same link is below.";

function cleanLine(value: unknown, fallback: string) {
  if (typeof value !== "string") return fallback;
  const line = value.replace(/https?:\/\/\S+/gi, "").replace(/[\r\n]+/g, " ").trim().slice(0, 140);
  return line.length > 8 ? line : fallback;
}

export async function nateLines(items: { title: string; kind: string; step: string }[]) {
  const key = process.env.XAI_API_KEY;
  if (!key || items.length === 0) return { send: DEFAULT_SEND, nudge: DEFAULT_NUDGE, usedNate: false };
  try {
    const response = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.XAI_MODEL || process.env.XAI_DOCUMENT_MODEL || "grok-4",
        temperature: 0,
        messages: [
          {
            role: "system",
            content:
              "You are Nate, the Cobba Bot mobilisation agent. Reply with JSON only: {\"send\":\"...\",\"nudge\":\"...\"}. Each line is one SMS under 120 characters. No links, no phone numbers, no email addresses, no document contents.",
          },
          {
            role: "user",
            content: JSON.stringify(items.map((item) => ({ title: item.title.slice(0, 80), kind: item.kind, step: item.step }))),
          },
        ],
      }),
    });
    if (!response.ok) return { send: DEFAULT_SEND, nudge: DEFAULT_NUDGE, usedNate: false };
    const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const raw = payload.choices?.[0]?.message?.content ?? "";
    const match = raw.match(/\{[\s\S]*\}/);
    const parsed = match ? (JSON.parse(match[0]) as { send?: unknown; nudge?: unknown }) : {};
    return {
      send: cleanLine(parsed.send, DEFAULT_SEND),
      nudge: cleanLine(parsed.nudge, DEFAULT_NUDGE),
      usedNate: true,
    };
  } catch {
    return { send: DEFAULT_SEND, nudge: DEFAULT_NUDGE, usedNate: false };
  }
}
