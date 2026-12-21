import "server-only";

import { sendEmail } from "@/lib/hire/integrations/graph";
import { maskSensitive } from "./mask";
import { ASSISTANT_PERSONAS, type AssistantSection } from "./sections";
import type { ChatTurn } from "./section-reply";

export type EscalationActor = {
  customerName: string;
  userName: string;
  userEmail: string;
  userId: string;
  customerId: string;
  role: string;
};

export type EscalationResult = {
  routed: true;
  emailed: boolean;
  webhook: boolean;
  subject: string;
  message: string;
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
}

function awstStamp(date = new Date()) {
  return new Intl.DateTimeFormat("en-AU", {
    timeZone: "Australia/Perth",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function escalationSubject(section: AssistantSection, customerName: string) {
  const customer = customerName.trim() || "a customer";
  return `${ASSISTANT_PERSONAS[section].subjectTag} Question from ${customer}`;
}

export function escalationConfirmation(emailed: boolean) {
  return emailed
    ? "Your question has been routed to the COBBA BOT team at hello@cobbabot.com.au."
    : "Your question is logged for the COBBA BOT team at hello@cobbabot.com.au.";
}

export async function escalateToCobbaBot(input: {
  section: AssistantSection;
  pathname: string;
  actor: EscalationActor;
  question: string;
  messages: ChatTurn[];
}): Promise<EscalationResult> {
  const subject = escalationSubject(input.section, input.actor.customerName);
  const recent = input.messages.slice(-12).map((turn) => ({
    role: turn.role,
    body: maskSensitive(turn.body).slice(0, 800),
  }));
  const record = {
    section: input.section,
    pathname: input.pathname,
    customerId: input.actor.customerId,
    customerName: input.actor.customerName,
    userId: input.actor.userId,
    userName: input.actor.userName,
    userEmail: input.actor.userEmail,
    role: input.actor.role,
    question: maskSensitive(input.question).slice(0, 1000),
    messages: recent,
    at: new Date().toISOString(),
  };
  console.info("[assistant-escalation]", JSON.stringify(record));

  const rows = recent
    .map((turn) => `<p><b>${turn.role === "user" ? "Customer" : "Assistant"}:</b> ${escapeHtml(turn.body)}</p>`)
    .join("");
  const html = `
    <p>A portal question was routed to the COBBA BOT team.</p>
    <p><b>Section:</b> ${escapeHtml(ASSISTANT_PERSONAS[input.section].badge)} (${escapeHtml(input.section)})<br>
    <b>Customer:</b> ${escapeHtml(input.actor.customerName || "Unknown")}<br>
    <b>User:</b> ${escapeHtml(input.actor.userName || "Unknown")} · ${escapeHtml(input.actor.userEmail || "no email")}<br>
    <b>Role:</b> ${escapeHtml(input.actor.role)}<br>
    <b>Page:</b> ${escapeHtml(input.pathname)}<br>
    <b>Time:</b> ${escapeHtml(awstStamp())} AWST</p>
    <p><b>Question:</b> ${escapeHtml(record.question)}</p>
    ${rows}
  `;

  let emailed = false;
  try {
    await sendEmail({ name: "COBBA BOT", email: "hello@cobbabot.com.au" }, subject, html);
    emailed = true;
  } catch (error) {
    console.error("[assistant-escalation] email failed", error);
  }

  let webhook = false;
  const webhookUrl = process.env.COBBA_BOT_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    try {
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "assistant.escalation", subject, ...record }),
        signal: AbortSignal.timeout(8000),
      });
      webhook = response.ok;
      if (!response.ok) console.error("[assistant-escalation] webhook failed", response.status);
    } catch (error) {
      console.error("[assistant-escalation] webhook failed", error);
    }
  }

  return {
    routed: true,
    emailed,
    webhook,
    subject,
    message: escalationConfirmation(emailed),
  };
}
