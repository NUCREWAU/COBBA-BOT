import { resolveAssistantActor, readChatTurns } from "@/lib/assistant/actor";
import { escalateToCobbaBot } from "@/lib/assistant/escalate";
import { answerSectionQuestion, shouldEscalateQuestion } from "@/lib/assistant/section-reply";
import { sectionFromPathname } from "@/lib/assistant/sections";
import { plainStatusText } from "@/lib/hire/plain-status";

export async function POST(request: Request) {
  let payload: { text?: string; pathname?: string; section?: string; messages?: unknown };
  try {
    payload = (await request.json()) as { text?: string; pathname?: string; section?: string; messages?: unknown };
  } catch {
    return Response.json({ ok: false, message: "Ask a question." }, { status: 400 });
  }
  const pathname = String(payload.pathname ?? "").trim() || "/portal/hire";
  const resolved = await resolveAssistantActor(pathname);
  if (resolved.response) return resolved.response;
  if (resolved.actor.role === "candidate") {
    return Response.json({ ok: false, message: "This page is for the team." }, { status: 403 });
  }
  const section = sectionFromPathname(pathname) ?? resolved.section;
  const text = String(payload.text ?? "").trim().slice(0, 1000);
  if (!text) return Response.json({ ok: false, message: "Ask a question." }, { status: 400 });
  const history = readChatTurns(payload.messages);
  const body = await answerSectionQuestion({
    section,
    question: text,
    accountFacts: resolved.actor.accountFacts,
    customerId: resolved.actor.customerId,
    history,
  });
  const plain = plainStatusText(body);
  if (!shouldEscalateQuestion(text, plain)) {
    return Response.json({ ok: true, section, pathname, reply: { body: plain, cards: [] } });
  }
  const routed = await escalateToCobbaBot({
    section,
    pathname,
    actor: resolved.actor,
    question: text,
    messages: [...history, { role: "user", body: text }, { role: "assistant", body: plain }],
  });
  return Response.json({
    ok: true,
    section,
    pathname,
    routed: true,
    reply: { body: plainStatusText(`${plain} ${routed.message}`.trim()), cards: [] },
  });
}
