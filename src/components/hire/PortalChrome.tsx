'use client';

import { useState, type ReactNode } from 'react';
import { AskCobbaButton, AskCobbaDrawer } from './SectionAssistant';

export function PortalChrome({ sidebar, children, title = 'COBBA BOT' }: { sidebar: ReactNode; children: ReactNode; title?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="shell">
      <div className="mobile-bar">
        <button type="button" className="menu-btn" aria-expanded={open} aria-label="Open menu" onClick={() => setOpen(true)}>☰</button>
        <b>{title}</b>
        <AskCobbaButton compact />
      </div>
      {open && <button type="button" className="menu-scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <div className={open ? 'side-wrap open' : 'side-wrap'} onClick={() => setOpen(false)}>
        {sidebar}
      </div>
      {children}
      <AskCobbaDrawer />
    </div>
  );
}
