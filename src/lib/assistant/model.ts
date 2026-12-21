import "server-only";

import { maskSensitive } from "./mask";

const MODEL_URL = "https://api.x.ai/v1/chat/completions";

function cleanReply(value: string) {
  return value
    .replace(/\b(grok|xai|x\.ai)\b/gi, "Cobba Bot")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1200);
}

export async function phraseAssistantReply(input: { question: string; facts: string; fallback: string }) {
  const key = process.env.XAI_API_KEY?.trim();
  if (!key) return input.fallback;
  const question = maskSensitive(input.question).slice(0, 800);
  const facts = maskSensitive(input.facts).slice(0, 2500);
  try {
    const response = await fetch(MODEL_URL, {
      method: "POST",
      signal: AbortSignal.timeout(12000),
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.XAI_MODEL?.trim() || "grok-4.7",
        temperature: 0.2,
        messages: [
          {
            role: "system",
            content:
              "You are the Cobba Onboard Assistant. Reply in Australian English. Use AWST and AUD $. Contact people by SMS and email only, never by phone call. Do not describe the service as labour hire. Use only the facts given. Never mention model or provider names. Never invent people, dates, or sends. Keep the reply under 80 words. Dates are DD/MM/YYYY.",
          },
          {
            role: "user",
            content: `Question: ${question}\nFacts:\n${facts}\nDraft reply already prepared: ${maskSensitive(input.fallback)}`,
          },
        ],
      }),
    });
    if (!response.ok) return input.fallback;
    const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const text = cleanReply(payload.choices?.[0]?.message?.content ?? "");
    return text || input.fallback;
  } catch {
    return input.fallback;
  }
}
