'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { personaForPath } from '@/lib/assistant/sections';

type Message = { id: string; role: 'user' | 'assistant'; body: string };

type AskState = {
  open: boolean;
  setOpen: (open: boolean) => void;
  firstName: string;
  plan: string;
  text: string;
  setText: (value: string) => void;
  busy: boolean;
  messages: Message[];
  ask: (question: string) => Promise<void>;
};

const AskContext = createContext<AskState | null>(null);

function useAsk() {
  return useContext(AskContext);
}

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

export function AskCobbaProvider({ firstName, plan, children }: { firstName: string; plan: string; children: ReactNode }) {
  const pathname = usePathname() || '/portal/hire';
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);

  async function ask(question: string) {
    const value = question.trim();
    if (!value || busy) return;
    const persona = personaForPath(pathname);
    setBusy(true);
    setText('');
    const nextMessages = [...messages, { id: `local-${Date.now()}`, role: 'user' as const, body: value }];
    setMessages(nextMessages);
    try {
      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: value,
          pathname,
          section: persona?.section ?? 'pay',
          messages: nextMessages.map(({ role, body }) => ({ role, body })),
        }),
      });
      const payload = (await response.json()) as { reply?: { body?: string }; message?: string };
      const body = payload.reply?.body || payload.message || 'The assistant could not answer just then.';
      setMessages((list) => [...list, { id: `bot-${Date.now()}`, role: 'assistant', body }]);
    } catch {
      setMessages((list) => [...list, { id: `bot-${Date.now()}`, role: 'assistant', body: 'The assistant could not answer just then.' }]);
    }
    setBusy(false);
  }

  return (
    <AskContext.Provider value={{ open, setOpen, firstName, plan, text, setText, busy, messages, ask }}>
      {children}
    </AskContext.Provider>
  );
}

export function AskCobbaButton({ compact = false }: { compact?: boolean }) {
  const ask = useAsk();
  if (!ask) return null;
  return (
    <button
      type="button"
      className={compact ? 'ask-cobba ask-cobba-mobile' : 'ask-cobba ask-cobba-desktop'}
      aria-expanded={ask.open}
      onClick={() => ask.setOpen(!ask.open)}
    >
      <img src="/brand/cobba-bot.svg" alt="" width={22} height={22} />
      <span>Ask COBBA</span>
    </button>
  );
}

export function AskCobbaDrawer() {
  const ask = useAsk();
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ask?.open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') ask?.setOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ask]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [ask?.messages, ask?.open]);
  if (!ask?.open) return null;

  return (
    <aside className="ceba-drawer" aria-label="Ask COBBA">
      <header className="ceba-top">
        <button type="button" className="ceba-back" aria-label="Back" onClick={() => ask.setOpen(false)}>&lt;</button>
        <img src="/brand/cobba-bot.svg" alt="" width={28} height={28} />
        <b>Ask COBBA</b>
        <button type="button" className="ceba-x" aria-label="Close" onClick={() => ask.setOpen(false)}>✕</button>
      </header>
      <div className="ceba-body">
        {ask.messages.length === 0 ? (
          <div className="ceba-welcome">
            <div className="ceba-hi">
              <h2>Hi, {ask.firstName}</h2>
              <span className="ceba-plan">{ask.plan}</span>
            </div>
            <div className="ceba-intro">
              <img src="/brand/cobba-bot.svg" alt="" width={36} height={36} />
              <div>
                <b>COBBA</b>
                <p>I'm COBBA. Ask me a question, I'm here to help you. If you need human help I'll point you in the right direction.</p>
              </div>
            </div>
            <button type="button" className="ceba-chip" onClick={() => void ask.ask('What can you do?')}>What can you do?</button>
          </div>
        ) : (
          <div className="ceba-thread">
            {ask.messages.map((message) => (
              <div key={message.id} className={`section-assist-msg ${message.role}`}>
                {message.role === 'assistant' ? <ReplyBody body={message.body} /> : <p>{message.body}</p>}
              </div>
            ))}
            {ask.busy ? <p className="section-assist-empty">One moment…</p> : null}
            <div ref={end} />
          </div>
        )}
      </div>
      <form
        className="ceba-compose"
        onSubmit={(event) => {
          event.preventDefault();
          void ask.ask(ask.text);
        }}
      >
        <input value={ask.text} onChange={(event) => ask.setText(event.target.value)} placeholder="Ask a question" aria-label="Ask a question" />
        <button type="submit" className="ceba-send" aria-label="Send" disabled={ask.busy}>↑</button>
      </form>
    </aside>
  );
}
