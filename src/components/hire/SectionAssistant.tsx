"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { BotFace } from "@/components/brand/bot-face";
import { personaForPath } from "@/lib/assistant/sections";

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

  return (
    <>
      {!open ? (
        <button className="section-assist-fab" type="button" aria-label="Ask COBBA" onClick={() => setOpen(true)}>
          <BotFace size={34} />
        </button>
      ) : null}
      {open ? (
        <aside className="section-assist" aria-label="Ask COBBA">
          <header className="section-assist-head">
            <BotFace size={22} />
            <div>
              <strong>Ask COBBA</strong>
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
              <input value={text} onChange={(event) => setText(event.target.value)} placeholder="Message Ask COBBA" aria-label="Message Ask COBBA" />
              <button type="submit" disabled={busy} aria-label="Send">↑</button>
            </form>
          </div>
        </aside>
      ) : null}
    </>
  );
}
