import { requireApiUser } from "@/lib/auth/guard";
import { loadAssistantHistory, saveAssistantTurn } from "@/lib/assistant/history";
import { phraseAssistantReply } from "@/lib/assistant/model";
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
  let payload: { text?: string; draftId?: string; action?: string; body?: string };
  try {
    payload = (await request.json()) as { text?: string; draftId?: string; action?: string; body?: string };
  } catch {
    return Response.json({ ok: false, message: "Ask Cobba Bot a question." }, { status: 400 });
  }

  if (payload.draftId && (payload.action === "send" || payload.action === "edit")) {
    const reply = await confirmDraft(session, payload.draftId, payload.action === "edit" ? String(payload.body ?? "") : undefined);
    await saveAssistantTurn(session.supabase, session.profile, { role: "assistant", body: reply.body, cards: reply.cards });
    return Response.json({ ok: true, reply });
  }

  const text = String(payload.text ?? "").trim().slice(0, 1000);
  if (!text) return Response.json({ ok: false, message: "Ask Cobba Bot a question." }, { status: 400 });
  await saveAssistantTurn(session.supabase, session.profile, { role: "user", body: text });
  const structured = await answerAssistant(session, text);
  const readOnly = structured.cards.every((card) => card.kind === "result") || structured.cards.length === 0;
  const body = readOnly
    ? await phraseAssistantReply({
        question: text,
        facts: await factsForModel(session),
        fallback: structured.body,
      })
    : structured.body;
  const reply = { body, cards: structured.cards };
  await saveAssistantTurn(session.supabase, session.profile, { role: "assistant", body: reply.body, cards: reply.cards });
  return Response.json({ ok: true, reply });
}
