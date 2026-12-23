import "server-only";

import { gatewayToken } from "@/lib/engine/gateway-auth";
import { GATEWAY_URL, GROK_MODEL } from "@/lib/engine/grok";
import { maskSensitive } from "./mask";

export type ChatTurn = { role: "user" | "assistant"; body: string };

const XAI_URL = "https://api.x.ai/v1/chat/completions";
const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const XAI_DEFAULT_MODEL = "grok-4.7";
const XAI_FALLBACK_MODEL = "grok-4.20-0309-non-reasoning";

export function cleanAssistantReply(value: string) {
  return value
    .replace(/\b(grok|xai|x\.ai|openai|chatgpt|gpt-4o(?:-mini)?|gpt-4|anthropic|claude(?:-[\w.]+)?)\b/gi, "Cobba Bot")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 1200);
}

export function priorChatTurns(history: ChatTurn[] | undefined, question: string) {
  const turns = (history ?? [])
    .filter((turn) => (turn.role === "user" || turn.role === "assistant") && turn.body.trim())
    .slice(-20)
    .map((turn) => ({ role: turn.role, body: maskSensitive(turn.body).slice(0, 800) }));
  const last = turns.at(-1);
  if (last?.role === "user" && last.body.trim() === maskSensitive(question).trim()) return turns.slice(0, -1);
  return turns;
}

function assistantModel() {
  const xai = process.env.XAI_API_KEY?.trim();
  if (xai) {
    return {
      provider: "xai" as const,
      key: xai,
      model: process.env.XAI_MODEL?.trim() || XAI_DEFAULT_MODEL,
    };
  }
  return fallbackAssistantModel();
}

function fallbackAssistantModel() {
  const openai = process.env.OPENAI_API_KEY?.trim();
  if (openai) {
    return {
      provider: "openai" as const,
      key: openai,
      model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
    };
  }
  const anthropic = process.env.ANTHROPIC_API_KEY?.trim();
  if (anthropic) {
    return {
      provider: "anthropic" as const,
      key: anthropic,
      model: process.env.ANTHROPIC_MODEL?.trim() || "claude-3-5-haiku-latest",
    };
  }
  return null;
}

function gatewayAssistantModel() {
  const configured = process.env.AI_GATEWAY_MODEL?.trim();
  if (configured?.includes("/")) return configured;
  return `spacexai/${process.env.XAI_MODEL?.trim() || GROK_MODEL}`;
}

async function readChatText(response: Response) {
  if (!response.ok) return "";
  const payload = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
    content?: { text?: string }[];
  };
  return cleanAssistantReply(payload.choices?.[0]?.message?.content ?? payload.content?.[0]?.text ?? "");
}

async function completeGatewayChat(input: { system: string; messages: { role: "user" | "assistant"; content: string }[] }) {
  const token = await gatewayToken();
  if (!token) return null;
  const models = [gatewayAssistantModel(), "spacexai/grok-4.20-non-reasoning"].filter((model, index, list) => list.indexOf(model) === index);
  for (const model of models) {
    try {
      const response = await fetch(GATEWAY_URL, {
        method: "POST",
        signal: AbortSignal.timeout(12000),
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          temperature: 0.6,
          messages: [{ role: "system", content: input.system }, ...input.messages],
        }),
      });
      const text = await readChatText(response);
      if (text) return text;
    } catch {
      // Try the next gateway model when the first one does not answer.
    }
  }
  return null;
}

export async function completeAssistantChat(input: { system: string; history?: ChatTurn[]; user: string }) {
  const history = (input.history ?? []).slice(-20);
  const messages = [
    ...history.map((turn) => ({ role: turn.role, content: turn.body })),
    { role: "user" as const, content: input.user },
  ];
  const chosen = assistantModel();
  if (chosen?.provider === "xai") {
    const direct = await completeProviderChat(chosen, input.system, messages);
    if (direct) return direct;
  }
  const gateway = await completeGatewayChat({ system: input.system, messages });
  if (gateway) return gateway;
  const fallback = chosen?.provider === "xai" ? fallbackAssistantModel() : chosen;
  if (!fallback) return null;
  return completeProviderChat(fallback, input.system, messages);
}

async function completeProviderChat(
  chosen: { provider: "xai" | "openai" | "anthropic"; key: string; model: string },
  system: string,
  messages: { role: "user" | "assistant"; content: string }[],
) {
  try {
    if (chosen.provider === "anthropic") {
      const anthropicMessages = messages[0]?.role === "assistant" ? messages.slice(1) : messages;
      const response = await fetch(ANTHROPIC_URL, {
        method: "POST",
        signal: AbortSignal.timeout(12000),
        headers: {
          "x-api-key": chosen.key,
          "anthropic-version": "2023-06-01",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: chosen.model,
          max_tokens: 400,
          temperature: 0.6,
          system,
          messages: anthropicMessages,
        }),
      });
      return (await readChatText(response)) || null;
    }
    const models = chosen.provider === "xai" && chosen.model === XAI_DEFAULT_MODEL
      ? [XAI_DEFAULT_MODEL, XAI_FALLBACK_MODEL]
      : [chosen.model];
    for (const model of models) {
      try {
        const response = await fetch(chosen.provider === "openai" ? OPENAI_URL : XAI_URL, {
          method: "POST",
          signal: AbortSignal.timeout(12000),
          headers: {
            Authorization: `Bearer ${chosen.key}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model,
            temperature: 0.6,
            messages: [{ role: "system", content: system }, ...messages],
          }),
        });
        const text = await readChatText(response);
        if (text) return text;
      } catch {
        // Try the next xAI model when grok-4.7 does not answer.
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function phraseAssistantReply(input: {
  question: string;
  facts: string;
  fallback: string;
  history?: ChatTurn[];
}) {
  const question = maskSensitive(input.question).slice(0, 800);
  const facts = maskSensitive(input.facts).slice(0, 4000);
  const reply = await completeAssistantChat({
    system: [
      "You are COBBA BOT, a warm, sharp Australian teammate.",
      "Reply in Australian English with natural contractions.",
      "If the person says hi or hello, reply: Thanks for the message — what can I help you with?",
      "Keep a genuine multi-turn conversation and use the earlier messages.",
      "On a work question, stay crisp and use only the live facts given.",
      "Use AWST and $ for money. Dates are DD/MM/YYYY.",
      "Contact people by SMS and email only, never by phone call.",
      "Describe payroll-managed services only.",
      "Never mention model or provider names.",
      "Never invent people, dates, or sends.",
      "The portal is for admins and clients only.",
      "Keep the reply under 80 words.",
    ].join(" "),
    history: priorChatTurns(input.history, input.question),
    user: `Question: ${question}\nFacts:\n${facts}\nDraft reply already prepared: ${maskSensitive(input.fallback)}`,
  });
  return reply || input.fallback;
}
