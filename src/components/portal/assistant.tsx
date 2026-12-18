"use client";

import { useEffect, useRef, useState } from "react";
import { BotFace } from "@/components/brand/bot-face";
import type { AssistantCard } from "@/lib/assistant/types";

type Message = {
  id: string;
  role: "user" | "assistant";
  body: string;
  cards: AssistantCard[];
};

const CHIPS = ["Who needs me today?", "Chase all overdue items", "Summarise this week"];

export function AssistantDock({ staff }: { staff: boolean }) {
  const [collapsed, setCollapsed] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [full, setFull] = useState(false);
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
    const portal = document.querySelector(".portal");
    if (!portal) return;
    const sync = () => {
      const wide = window.innerWidth >= 1024;
      portal.classList.toggle("assist-docked", staff && wide && !collapsed && !full);
      portal.classList.toggle("assist-full", staff && full);
    };
    sync();
    window.addEventListener("resize", sync);
    return () => {
      window.removeEventListener("resize", sync);
      portal.classList.remove("assist-docked", "assist-full");
    };
  }, [staff, collapsed, full, phoneOpen]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages, phoneOpen, collapsed]);

  if (!staff) return null;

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
        body: JSON.stringify({ text: value }),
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
      <button
        className={`assist-fab ${phoneOpen ? "is-open" : ""} ${collapsed ? "is-collapsed" : ""}`}
        type="button"
        aria-label="Open Cobba Bot"
        onClick={() => {
          setPhoneOpen(true);
          setCollapsed(false);
        }}
      >
        <BotFace size={28} />
      </button>
      <aside className={`assist ${phoneOpen ? "phone-open" : ""} ${collapsed ? "is-collapsed" : ""} ${full ? "is-full" : ""}`} aria-label="Cobba Bot assistant">
        <header className="assist-head">
          <BotFace size={28} />
          <div>
            <strong>Cobba Bot</strong>
            <span><i className="assist-live" /> Your assistant · knows your mobes</span>
          </div>
          <button type="button" aria-label={full ? "Exit full screen" : "Expand"} onClick={() => setFull((value) => !value)}>⤢</button>
          <button
            type="button"
            aria-label="Collapse"
            onClick={() => {
              setFull(false);
              setPhoneOpen(false);
              setCollapsed(true);
            }}
          >
            –
          </button>
        </header>
        <div className="assist-thread">
          {messages.length === 0 ? <p className="assist-empty">Ask who needs you, who starts when, or what is still missing.</p> : null}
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
          <div className="assist-chips">
            {CHIPS.map((chip) => (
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
              placeholder={editing ? "Edit the draft" : "Ask Cobba Bot"}
              aria-label="Ask Cobba Bot"
            />
            <button type="button" aria-label="Voice input" onClick={listen}>♩</button>
            <button className="assist-send" type="submit" aria-label="Send" disabled={busy}>↑</button>
          </form>
          <p className="assist-foot">ASKS BEFORE IT SENDS ANYTHING · EVERY ACTION LOGGED</p>
        </div>
      </aside>
    </>
  );
}
