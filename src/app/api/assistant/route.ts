import { requireApiUser } from "@/lib/auth/guard";
import { resolveAssistantActor, readChatTurns } from "@/lib/assistant/actor";
import { escalateToCobbaBot } from "@/lib/assistant/escalate";
import { loadAssistantHistory, saveAssistantTurn } from "@/lib/assistant/history";
import { phraseAssistantReply } from "@/lib/assistant/model";
import { wantsEscalation } from "@/lib/assistant/sections";
import { maskSensitive } from "@/lib/assistant/mask";
import { answerAssistant, confirmDraft, factsForModel } from "@/lib/assistant/tools";

export async function GET() {
  const gate = await requireApiUser();
  if (gate.response) return gate.response;
  if (!gate.session) return Response.json({ ok: false, message: "Sign in first." }, { status: 401 });
  if (gate.session.profile.role === "candidate") {
    return Response.json({ ok: false, message: "This page is for the team." }, { status: 403 });
  }
  const messages = await loadAssistantHistory(gate.session.supabase, gate.session.profile);
  return Response.json({ ok: true, messages });
}

export async function POST(request: Request) {
  const gate = await requireApiUser();
  if (gate.response) return gate.response;
  if (!gate.session) return Response.json({ ok: false, message: "Sign in first." }, { status: 401 });
  const session = { supabase: gate.session.supabase, profile: gate.session.profile };
  if (session.profile.role === "candidate") {
    return Response.json({ ok: false, message: "This page is for the team." }, { status: 403 });
  }
  let payload: { text?: string; draftId?: string; action?: string; body?: string; pathname?: string; messages?: unknown };
  try {
    payload = (await request.json()) as { text?: string; draftId?: string; action?: string; body?: string; pathname?: string; messages?: unknown };
  } catch {
    return Response.json({ ok: false, message: "Ask Cobba Bot a question." }, { status: 400 });
  }

  if (payload.draftId && (payload.action === "send" || payload.action === "edit")) {
    const reply = await confirmDraft(session, payload.draftId, payload.action === "edit" ? String(payload.body ?? "") : undefined);
    await saveAssistantTurn(session.supabase, session.profile, { role: "assistant", body: reply.body, cards: reply.cards });
    return Response.json({ ok: true, reply });
  }

  const pathname = String(payload.pathname ?? "/app").trim() || "/app";
  if (payload.action === "escalate") {
    const resolved = await resolveAssistantActor(pathname.startsWith("/app") ? pathname : "/app");
    if (resolved.response) return resolved.response;
    const history = readChatTurns(payload.messages);
    const question = String(payload.text ?? "").trim().slice(0, 1000) || history.filter((turn) => turn.role === "user").at(-1)?.body || "Please contact me about this Onboard question.";
    const routed = await escalateToCobbaBot({
      section: "onboard",
      pathname,
      actor: resolved.actor,
      question,
      messages: history,
    });
    const reply = { body: routed.message, cards: [] };
    await saveAssistantTurn(session.supabase, session.profile, { role: "assistant", body: reply.body, cards: reply.cards });
    return Response.json({ ok: true, routed: true, reply });
  }

  const text = String(payload.text ?? "").trim().slice(0, 1000);
  if (!text) return Response.json({ ok: false, message: "Ask Cobba Bot a question." }, { status: 400 });
  await saveAssistantTurn(session.supabase, session.profile, { role: "user", body: text });
  const structured = await answerAssistant(session, text);
  const readOnly = structured.cards.every((card) => card.kind === "result") || structured.cards.length === 0;
  const stored = (await loadAssistantHistory(session.supabase, session.profile)).map((turn) => ({ role: turn.role, body: turn.body }));
  const posted = readChatTurns(payload.messages);
  const history = posted.length >= stored.length ? posted : stored;
  const greeting = /^(hey|hi|hello|g'day|gday|howdy|yo|morning|good morning|afternoon|good afternoon|evening|good evening)\b/i.test(text.trim());
  const facts = await factsForModel(session);
  const liveQuestion = /(vacanc|mobilis|missing|expir|quote|pending|plan|sms|set-?up|status|where are we|subscription)/i.test(text);
  const fallback = liveQuestion && facts ? `Happy to help. ${facts}` : structured.body;
  const body = greeting
    ? "Thanks for the message — what can I help you with?"
    : readOnly
    ? await phraseAssistantReply({
        question: text,
        facts,
        fallback,
        history,
      })
    : structured.body;
  let replyBody = body;
  if (wantsEscalation(text)) {
    const resolved = await resolveAssistantActor(pathname.startsWith("/app") ? pathname : "/app");
    if (!resolved.response) {
      const routed = await escalateToCobbaBot({
        section: "onboard",
        pathname,
        actor: resolved.actor,
        question: text,
        messages: [...readChatTurns(payload.messages), { role: "user", body: text }, { role: "assistant", body }],
      });
      replyBody = `${body} ${routed.message}`.trim();
    }
  }
  const reply = { body: maskSensitive(replyBody), cards: structured.cards };
  await saveAssistantTurn(session.supabase, session.profile, { role: "assistant", body: reply.body, cards: reply.cards });
  return Response.json({ ok: true, reply });
}
