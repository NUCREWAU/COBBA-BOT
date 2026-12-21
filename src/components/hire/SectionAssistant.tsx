"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { BotFace } from "@/components/brand/bot-face";
import { personaForPath, type AssistantAction } from "@/lib/assistant/sections";

type Message = { id: string; role: "user" | "assistant"; body: string };

export function SectionAssistant() {
  const pathname = usePathname() || "/portal/hire";
  const persona = personaForPath(pathname);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages([]);
    setText("");
  }, [persona?.section]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages, open]);

  if (!persona) return null;

  async function ask(question: string) {
    const value = question.trim();
    if (!value || busy || !persona) return;
    setBusy(true);
    setText("");
    const nextMessages = [...messages, { id: `local-${Date.now()}`, role: "user" as const, body: value }];
    setMessages(nextMessages);
    try {
      const response = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: value,
          pathname,
          section: persona.section,
          messages: nextMessages.map(({ role, body }) => ({ role, body })),
        }),
      });
      const payload = (await response.json()) as { reply?: { body?: string }; message?: string };
      const body = payload.reply?.body || payload.message || "The assistant could not answer just then.";
      setMessages((list) => [...list, { id: `bot-${Date.now()}`, role: "assistant", body }]);
    } catch {
      setMessages((list) => [...list, { id: `bot-${Date.now()}`, role: "assistant", body: "The assistant could not answer just then." }]);
    }
    setBusy(false);
  }

  async function escalate() {
    if (busy || !persona) return;
    setBusy(true);
    try {
      const response = await fetch("/api/assistant/escalate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: text.trim() || messages.filter((message) => message.role === "user").at(-1)?.body || "",
          pathname,
          section: persona.section,
          messages: messages.map(({ role, body }) => ({ role, body })),
        }),
      });
      const payload = (await response.json()) as { reply?: { body?: string }; message?: string };
      const body = payload.reply?.body || payload.message || "Your question is logged for the COBBA BOT team at hello@cobbabot.com.au.";
      setMessages((list) => [...list, { id: `bot-${Date.now()}`, role: "assistant", body }]);
      setText("");
    } catch {
      setMessages((list) => [...list, { id: `bot-${Date.now()}`, role: "assistant", body: "The question could not be sent just then. Email hello@cobbabot.com.au." }]);
    }
    setBusy(false);
  }

  async function runAction(action: AssistantAction) {
    if (action.kind === "escalate") {
      await escalate();
      return;
    }
    if (action.kind === "billing") {
      setBusy(true);
      try {
        const response = await fetch("/api/billing/portal", { method: "POST" });
        const payload = (await response.json()) as { url?: string; message?: string; error?: string };
        if (payload.url) {
          window.location.href = payload.url;
          return;
        }
        setMessages((list) => [...list, { id: `bot-${Date.now()}`, role: "assistant", body: payload.message || payload.error || "The billing portal could not be opened." }]);
      } catch {
        setMessages((list) => [...list, { id: `bot-${Date.now()}`, role: "assistant", body: "The billing portal could not be opened." }]);
      }
      setBusy(false);
    }
  }

  return (
    <>
      {!open ? (
        <button className="section-assist-fab" type="button" aria-label={persona.pill} onClick={() => setOpen(true)}>
          <BotFace size={22} />
          <span>{persona.pill}</span>
        </button>
      ) : null}
      {open ? (
        <aside className="section-assist" aria-label={persona.title}>
          <header className="section-assist-head">
            <BotFace size={26} />
            <div>
              <strong>{persona.title}</strong>
              <span><i className="section-assist-live" /> {persona.badge}</span>
            </div>
            <button type="button" aria-label="Close assistant" onClick={() => setOpen(false)}>×</button>
          </header>
          <div className="section-assist-thread">
            {messages.length === 0 ? <p className="section-assist-empty">{persona.greeting}</p> : null}
            {messages.map((message) => (
              <div key={message.id} className={`section-assist-msg ${message.role}`}>
                <p>{message.body}</p>
              </div>
            ))}
            <div ref={end} />
          </div>
          <div className="section-assist-compose">
            <div className="section-assist-actions">
              {persona.actions.map((action) =>
                action.kind === "link" && action.href ? (
                  <Link key={action.label} href={action.href}>{action.label}</Link>
                ) : (
                  <button key={action.label} type="button" onClick={() => void runAction(action)} disabled={busy}>{action.label}</button>
                ),
              )}
              <button type="button" onClick={() => void escalate()} disabled={busy}>Ask COBBA BOT team</button>
            </div>
            <div className="section-assist-chips">
              {persona.chips.map((chip) => (
                <button key={chip} type="button" onClick={() => void ask(chip)}>{chip}</button>
              ))}
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void ask(text);
              }}
            >
              <input value={text} onChange={(event) => setText(event.target.value)} placeholder={`Ask ${persona.title}`} aria-label={`Ask ${persona.title}`} />
              <button type="submit" disabled={busy} aria-label="Send">↑</button>
            </form>
            <p className="section-assist-foot">SMS and email only · escalations go to hello@cobbabot.com.au</p>
          </div>
        </aside>
      ) : null}
    </>
  );
}
