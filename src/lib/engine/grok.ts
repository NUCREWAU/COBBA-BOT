export const GROK_API_URL = "https://api.x.ai/v1/responses";
export const GROK_MODEL = "grok-4.7";

const LINE_SCHEMA = {
  type: "object",
  properties: {
    send: { type: "string" },
    nudge: { type: "string" },
  },
  required: ["send", "nudge"],
  additionalProperties: false,
} as const;

export function grokRequest(items: { title: string; kind: string; step: string }[], model: string) {
  return {
    model,
    store: false,
    input: [
      "You are Nate, the Cobba Bot mobilisation agent.",
      'Reply as JSON with "send" and "nudge".',
      "Each value is one SMS under 120 characters.",
      "No links, no phone numbers, no email addresses, and no document contents.",
      `Checklist: ${JSON.stringify(items.map((item) => ({ title: item.title.slice(0, 80), kind: item.kind, step: item.step })))}`,
    ].join(" "),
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

type GrokPayload = {
  output_text?: unknown;
  output?: { content?: { type?: string; text?: unknown }[] }[];
};

export function grokOutputText(payload: GrokPayload) {
  if (typeof payload.output_text === "string" && payload.output_text.trim()) return payload.output_text;
  for (const item of payload.output ?? []) {
    for (const part of item.content ?? []) {
      if (part.type === "output_text" && typeof part.text === "string") return part.text;
    }
  }
  return "";
}
