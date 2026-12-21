import { resolveAssistantActor, readChatTurns } from "@/lib/assistant/actor";
import { escalateToCobbaBot } from "@/lib/assistant/escalate";
import { sectionFromPathname } from "@/lib/assistant/sections";

export async function POST(request: Request) {
  let payload: { text?: string; pathname?: string; messages?: unknown };
  try {
    payload = (await request.json()) as { text?: string; pathname?: string; messages?: unknown };
  } catch {
    return Response.json({ ok: false, message: "Send the question to the COBBA BOT team." }, { status: 400 });
  }
  const pathname = String(payload.pathname ?? "").trim() || "/portal/hire";
  const resolved = await resolveAssistantActor(pathname);
  if (resolved.response) return resolved.response;
  const section = sectionFromPathname(pathname) ?? resolved.section;
  const history = readChatTurns(payload.messages);
  const question = String(payload.text ?? "").trim().slice(0, 1000) || history.filter((turn) => turn.role === "user").at(-1)?.body || "Please contact me about this portal question.";
  const routed = await escalateToCobbaBot({
    section,
    pathname,
    actor: resolved.actor,
    question,
    messages: history,
  });
  return Response.json({
    ok: true,
    section,
    pathname,
    routed: true,
    emailed: routed.emailed,
    subject: routed.subject,
    reply: { body: routed.message, cards: [] },
  });
}
