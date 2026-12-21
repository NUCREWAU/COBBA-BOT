"use client";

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
    const nextMessages = [...messages, { id: `local-${Date.now()}`, role: "user" as const, body: value, cards: [] }];
    setMessages(nextMessages);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: value,
          pathname,
          section,
          messages: nextMessages.map(({ role, body }) => ({ role, body })),
        }),
      });
      const payload = (await response.json()) as { reply?: { body: string; cards: AssistantCard[] }; message?: string };
      const reply = payload.reply ?? { body: payload.message || "Cobba Bot could not answer just then.", cards: [] };
      setMessages((list) => [...list, { id: `bot-${Date.now()}`, role: "assistant", body: reply.body, cards: reply.cards ?? [] }]);
    } catch {
      setMessages((list) => [...list, { id: `bot-${Date.now()}`, role: "assistant", body: "Cobba Bot could not answer just then.", cards: [] }]);
    }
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
        <button className="assist-fab is-collapsed" type="button" aria-label="Ask COBBA" onClick={() => setOpen(true)}>
          <BotFace size={34} />
        </button>
      ) : null}
      {open ? (
        <aside className="assist phone-open" aria-label="Ask COBBA">
          <header className="assist-head">
            <BotFace size={22} />
            <div>
              <strong>Ask COBBA</strong>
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
                placeholder={editing ? "Edit the draft" : "Message Ask COBBA"}
                aria-label="Message Ask COBBA"
              />
              <button type="button" aria-label="Voice input" onClick={listen}>♩</button>
              <button className="assist-send" type="submit" aria-label="Send" disabled={busy}>↑</button>
            </form>
          </div>
        </aside>
      ) : null}
    </>
  );
}
