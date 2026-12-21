import Image from 'next/image';

export function Footer() {
  return (
    <footer className="foot">
      <span>© {new Date().getFullYear()} Cobba Bot · ABN 77 681 284 211 · Data stored in Australia</span>
      <a className="nucrew" href="https://nucrew.com.au" target="_blank" rel="noopener">
        <small>POWERED BY</small><Image src="/brand/nucrew-icon-white.png" alt="" width={15} height={15} style={{ height: 15, width: 'auto' }} /><b>NUCREW</b>
      </a>
      <nav aria-label="Legal"><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="mailto:hello@cobbabot.com.au">hello@cobbabot.com.au</a></nav>
    </footer>
  );
}
