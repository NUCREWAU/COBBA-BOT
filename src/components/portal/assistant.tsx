"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { BotFace } from "@/components/brand/bot-face";
import { personaForPath } from "@/lib/assistant/sections";
import type { AssistantCard } from "@/lib/assistant/types";

type Message = {
  id: string;
  role: "user" | "assistant";
  body: string;
  cards: AssistantCard[];
};

export function AssistantDock({ staff }: { staff: boolean }) {
  const pathname = usePathname() || "/app";
  const persona = personaForPath(pathname);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [editing, setEditing] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!staff) return;
    void fetch("/api/assistant")
      .then((response) => response.json())
      .then((payload: { messages?: Message[] }) => {
        if (Array.isArray(payload.messages)) setMessages(payload.messages);
      })
      .catch(() => undefined);
  }, [staff]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages, open]);

  if (!staff || !persona) return null;
  const section = persona.section;

  async function ask(question: string) {
    const value = question.trim();
    if (!value || busy) return;
    setBusy(true);
    setText("");
    setMessages((list) => [...list, { id: `local-${Date.now()}`, role: "user", body: value, cards: [] }]);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: value, pathname, section }),
      });
      const payload = (await response.json()) as { reply?: { body: string; cards: AssistantCard[] }; message?: string };
      const reply = payload.reply ?? { body: payload.message || "Cobba Bot could not answer just then.", cards: [] };
      setMessages((list) => [...list, { id: `bot-${Date.now()}`, role: "assistant", body: reply.body, cards: reply.cards ?? [] }]);
    } catch {
      setMessages((list) => [...list, { id: `bot-${Date.now()}`, role: "assistant", body: "Cobba Bot could not answer just then.", cards: [] }]);
    }
    setBusy(false);
  }

  async function escalate() {
    if (busy) return;
    setBusy(true);
    const response = await fetch("/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "escalate",
        text: text.trim() || messages.filter((message) => message.role === "user").at(-1)?.body || "",
        pathname,
        messages: messages.map(({ role, body }) => ({ role, body })),
      }),
    });
    const payload = (await response.json()) as { reply?: { body: string; cards: AssistantCard[] }; message?: string };
    const reply = payload.reply ?? { body: payload.message || "Your question is logged for the COBBA BOT team at hello@cobbabot.com.au.", cards: [] };
    setMessages((list) => [...list, { id: `bot-${Date.now()}`, role: "assistant", body: reply.body, cards: reply.cards ?? [] }]);
    setText("");
    setBusy(false);
  }

  async function act(card: AssistantCard, action: "send" | "edit") {
    if (!card.draftId || busy) return;
    if (action === "edit") {
      setEditing(card.draftId);
      setText(card.body ?? "");
      return;
    }
    setBusy(true);
    const response = await fetch("/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draftId: card.draftId, action: "send" }),
    });
    const payload = (await response.json()) as { reply?: { body: string; cards: AssistantCard[] } };
    const reply = payload.reply ?? { body: "Nothing was sent.", cards: [] };
    setMessages((list) => [...list, { id: `bot-${Date.now()}`, role: "assistant", body: reply.body, cards: reply.cards ?? [] }]);
    setBusy(false);
  }

  async function saveEdit() {
    if (!editing || busy) return;
    setBusy(true);
    const response = await fetch("/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draftId: editing, action: "edit", body: text }),
    });
    const payload = (await response.json()) as { reply?: { body: string; cards: AssistantCard[] } };
    const reply = payload.reply ?? { body: "The draft is unchanged.", cards: [] };
    setMessages((list) => [...list, { id: `bot-${Date.now()}`, role: "assistant", body: reply.body, cards: reply.cards ?? [] }]);
    setEditing("");
    setText("");
    setBusy(false);
  }

  function listen() {
    const Speech = (window as Window & { webkitSpeechRecognition?: new () => { lang: string; start: () => void; onresult: ((event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null } }).webkitSpeechRecognition
      ?? (window as Window & { SpeechRecognition?: new () => { lang: string; start: () => void; onresult: ((event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null } }).SpeechRecognition;
    if (!Speech) {
      setText((value) => value || "Voice input is not available in this browser.");
      return;
    }
    const recognition = new Speech();
    recognition.lang = "en-AU";
    recognition.onresult = (event) => {
      const spoken = event.results[0]?.[0]?.transcript ?? "";
      if (spoken) setText(spoken);
    };
    recognition.start();
  }

  return (
    <>
      {!open ? (
        <button className="assist-fab is-collapsed" type="button" aria-label={persona.pill} onClick={() => setOpen(true)}>
          <BotFace size={22} />
          <span>{persona.pill}</span>
        </button>
      ) : null}
      {open ? (
        <aside className="assist phone-open" aria-label={persona.title}>
          <header className="assist-head">
            <BotFace size={26} />
            <div>
              <strong>{persona.title}</strong>
              <span><i className="assist-live" /> {persona.badge}</span>
            </div>
            <button type="button" aria-label="Close assistant" onClick={() => setOpen(false)}>×</button>
          </header>
          <div className="assist-thread">
            {messages.length === 0 ? <p className="assist-empty">{persona.greeting}</p> : null}
            {messages.map((message) => (
              <div key={message.id} className={`assist-msg ${message.role}`}>
                <p>{message.body}</p>
                {message.cards.map((card, index) => (
                  <article key={`${message.id}-${index}`} className="assist-card">
                    <p className="assist-card-title">{card.title}</p>
                    <ul>
                      {card.lines.map((line) => (
                        <li key={`${line.label}-${line.state ?? ""}`}>
                          <span>{line.label}</span>
                          {line.state ? <em>{line.state}</em> : null}
                        </li>
                      ))}
                    </ul>
                    {card.body ? <p className="assist-draft">{card.body}</p> : null}
                    {card.kind === "draft" || card.kind === "confirm" ? (
                      <div className="assist-card-actions">
                        <button type="button" className="btn" onClick={() => void act(card, "send")}>{card.kind === "confirm" ? `Confirm ${card.count ?? ""}` : "Send"}</button>
                        {card.kind === "draft" ? <button type="button" className="btn-ghost" onClick={() => void act(card, "edit")}>Edit</button> : null}
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            ))}
            <div ref={end} />
          </div>
          <div className="assist-compose">
            <div className="assist-actions">
              {persona.actions.map((action) =>
                action.href ? <Link key={action.label} href={action.href}>{action.label}</Link> : null,
              )}
              <button type="button" onClick={() => void escalate()} disabled={busy}>Ask COBBA BOT team</button>
            </div>
            <div className="assist-chips">
              {persona.chips.map((chip) => (
                <button key={chip} type="button" onClick={() => void ask(chip)}>{chip}</button>
              ))}
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (editing) void saveEdit();
                else void ask(text);
              }}
            >
              <button type="button" aria-label="Attach file" onClick={() => file.current?.click()}>＋</button>
              <input
                ref={file}
                type="file"
                hidden
                onChange={(event) => {
                  const name = event.target.files?.[0]?.name;
                  if (name) setText((value) => `${value} Attached file: ${name}`.trim());
                }}
              />
              <input
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder={editing ? "Edit the draft" : `Ask ${persona.title}`}
                aria-label={`Ask ${persona.title}`}
              />
              <button type="button" aria-label="Voice input" onClick={listen}>♩</button>
              <button className="assist-send" type="submit" aria-label="Send" disabled={busy}>↑</button>
            </form>
            <p className="assist-foot">ASKS BEFORE IT SENDS ANYTHING · EVERY ACTION LOGGED</p>
          </div>
        </aside>
      ) : null}
    </>
  );
}
