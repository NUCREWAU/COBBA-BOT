export const GROK_API_URL = "https://api.x.ai/v1/responses";
export const GATEWAY_URL = "https://ai-gateway.vercel.sh/v1/chat/completions";
export const GROK_MODEL = "grok-4.7";
export const GATEWAY_MODEL = "spacexai/grok-4.20-non-reasoning";

const LINE_SCHEMA = {
  type: "object",
  properties: {
    send: { type: "string" },
    nudge: { type: "string" },
    audit: { type: "string" },
  },
  required: ["send", "nudge", "audit"],
  additionalProperties: false,
} as const;

const INSTRUCTIONS =
  "Write candidate SMS for the hiring company. Never mention Cobba Bot, Cobba, or any software product. Reply as JSON with send, nudge, and audit. send and nudge are one SMS each, under 120 characters. audit is one sentence under 160 characters describing this pass: working through the checklist, tracking it, chasing a quiet item, or checking it. No names, links, phone numbers, email addresses, or document contents.";

export type LineItem = { title: string; kind: string; step: string };

function checklist(items: LineItem[]) {
  return JSON.stringify(items.map((item) => ({ title: item.title.slice(0, 80), kind: item.kind, step: item.step })));
}

export function grokRequest(items: LineItem[], model: string) {
  return {
    model,
    store: false,
    input: `${INSTRUCTIONS} Checklist: ${checklist(items)}`,
    text: {
      format: {
        type: "json_schema",
        name: "mobilisation_lines",
        strict: true,
        schema: LINE_SCHEMA,
      },
    },
  };
}

export function gatewayChat(items: LineItem[], model: string) {
  return {
    model,
    temperature: 0,
    messages: [
      { role: "system", content: INSTRUCTIONS },
      { role: "user", content: checklist(items) },
    ],
    response_format: { type: "json_object" },
  };
}

type GrokPayload = {
  output_text?: unknown;
  choices?: { message?: { content?: unknown } }[];
  output?: { content?: { type?: string; text?: unknown }[] }[];
};

export function grokOutputText(payload: GrokPayload) {
  if (typeof payload.output_text === "string" && payload.output_text.trim()) return payload.output_text;
  const choice = payload.choices?.[0]?.message?.content;
  if (typeof choice === "string" && choice.trim()) return choice;
  for (const item of payload.output ?? []) {
    for (const part of item.content ?? []) {
      if (part.type === "output_text" && typeof part.text === "string") return part.text;
    }
  }
  return "";
}

function cleanLine(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  const line = value.replace(/https?:\/\/\S+/gi, "").replace(/[\r\n]+/g, " ").trim().slice(0, max);
  return line.length > 8 ? line : "";
}

export function linesFrom(raw: string) {
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[0]) as { send?: unknown; nudge?: unknown; audit?: unknown };
    const send = cleanLine(parsed.send, 140);
    const nudge = cleanLine(parsed.nudge, 140);
    if (!send || !nudge) return null;
    return { send, nudge, audit: cleanLine(parsed.audit, 180) };
  } catch {
    return null;
  }
}
