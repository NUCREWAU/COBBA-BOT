'use client';

import { useState } from 'react';

export function CopyCandidateLink({ href }: { href: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    const url = href.startsWith('http') ? href : `${window.location.origin}${href}`;
    setCopied(true);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      input.remove();
    }
    window.setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button type="button" className="btn ghost" onClick={() => void copy()}>
      {copied ? 'Copied' : 'Copy candidate link'}
    </button>
  );
}
