"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BotMark } from "@/components/hire/BotMark";
import { personaForPath } from "@/lib/assistant/sections";

type Message = { id: string; role: "user" | "assistant"; body: string };

function ReplyBody({ body }: { body: string }) {
  const parts = body.split(/(\[[^\]]+\]\([^)]+\))/g);
  return (
    <p>
      {parts.map((part, index) => {
        const match = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
        if (!match) return <span key={index}>{part}</span>;
        return <Link key={index} href={match[2]}>{match[1]}</Link>;
      })}
    </p>
  );
}

export function SectionAssistant({ customerName }: { customerName: string }) {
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
  }, [persona?.section, pathname]);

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

  return (
    <>
      <button className="section-assist-fab" type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <BotMark size={22} />
        <span>{open ? "Close ✕" : "Ask COBBA"}</span>
        {!open && <i className="section-assist-online" aria-hidden="true" />}
      </button>
      {open ? (
        <aside className="section-assist" aria-label="Ask COBBA">
          <header className="section-assist-head">
            <div>
              <strong>Ask COBBA · About your account · {customerName}</strong>
            </div>
          </header>
          <div className="section-assist-thread">
            {messages.map((message) => (
              <div key={message.id} className={`section-assist-msg ${message.role}`}>
                {message.role === "assistant" ? <ReplyBody body={message.body} /> : <p>{message.body}</p>}
              </div>
            ))}
            {busy ? <p className="section-assist-empty">One moment…</p> : null}
            <div ref={end} />
          </div>
          <div className="section-assist-compose">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void ask(text);
              }}
            >
              <input value={text} onChange={(event) => setText(event.target.value)} placeholder="Ask about your account" aria-label="Ask about your account" />
              <button type="submit" disabled={busy}>Send</button>
            </form>
            <p className="section-assist-foot">Cobba can get things wrong. Check anything important in the portal.</p>
          </div>
        </aside>
      ) : null}
    </>
  );
}
