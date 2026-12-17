export const GROK_API_URL = "https://api.x.ai/v1/responses";
export const GATEWAY_URL = "https://ai-gateway.vercel.sh/v1/chat/completions";
export const GROK_MODEL = "grok-4.7";
export const GATEWAY_MODEL = "spacexai/grok-4.20-non-reasoning";

const LINE_SCHEMA = {
  type: "object",
  properties: {
    send: { type: "string" },
    nudge: { type: "string" },
  },
  required: ["send", "nudge"],
  additionalProperties: false,
} as const;

const INSTRUCTIONS =
  "You are Nate, the Cobba Bot mobilisation agent. Reply as JSON with send and nudge. Each value is one SMS under 120 characters. No links, no phone numbers, no email addresses, and no document contents.";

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

function cleanLine(value: unknown) {
  if (typeof value !== "string") return "";
  const line = value.replace(/https?:\/\/\S+/gi, "").replace(/[\r\n]+/g, " ").trim().slice(0, 140);
  return line.length > 8 ? line : "";
}

export function linesFrom(raw: string) {
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[0]) as { send?: unknown; nudge?: unknown };
    const send = cleanLine(parsed.send);
    const nudge = cleanLine(parsed.nudge);
    if (!send || !nudge) return null;
    return { send, nudge };
  } catch {
    return null;
  }
}
