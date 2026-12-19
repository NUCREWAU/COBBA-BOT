import Link from "next/link";
import type { ReactNode } from "react";
import { LogoLockup } from "@/components/brand/logo";
import { NucrewSignature } from "@/components/marketing/nucrew-signature";
import { copyrightYear, site } from "@/lib/site";

export function SiteHeader({ home = false }: { home?: boolean }) {
  const href = (id: string) => (home ? `#${id}` : `/#${id}`);
  return (
    <header className="m-header">
      <div className="m-wrap m-header-bar">
        <Link href={home ? "#top" : "/"} className="m-lockup" aria-label="Cobba Bot, onboarding on autopilot" style={{ textDecoration: "none" }}>
          <LogoLockup />
        </Link>
        <nav className="m-nav" aria-label="Main">
          <a className="m-nav-links" href={href("how")}>How it works</a>
          <a className="m-nav-links" href={href("security")}>Security</a>
          <a className="m-nav-links" href={href("pricing")}>Pricing</a>
          <Link className="m-login" href="/sign-in">Log in</Link>
          <Link className="m-demo" href="/book-demo">Book a demo</Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter({ home = false }: { home?: boolean }) {
  const href = (id: string) => (home ? `#${id}` : `/#${id}`);
  return (
    <footer className="m-footer" itemScope itemType="https://schema.org/Organization">
      <meta itemProp="name" content="Cobba Bot" />
      <meta itemProp="taxID" content={`ABN ${site.abn}`} />
      <meta itemProp="url" content={site.url} />
      <div className="m-footer-grid">
        <div>
          <Link href={home ? "#top" : "/"} style={{ textDecoration: "none" }}>
            <LogoLockup size={38} />
          </Link>
          <p style={{ margin: "26px 0 0", fontFamily: "var(--font-space), Space Grotesk, sans-serif", fontSize: 30, lineHeight: 1.05, fontWeight: 400, letterSpacing: "-0.03em" }}>
            Onboarding on <span className="m-accent">autopilot</span>.
          </p>
          <p style={{ margin: "10px 0 0", fontSize: 16, color: "#F26B1D" }}>From offer through to mobilised</p>
          <p itemProp="description" style={{ margin: "14px 0 0", maxWidth: 340, fontSize: 15, lineHeight: 1.6, color: "rgba(255,255,255,.66)" }}>
            For businesses who want to run their onboarding on full autopilot. Cobba Bot chases, checks and files every document, 24/7, 365 days of the year. It never sleeps.
          </p>
          <p style={{ margin: "12px 0 0", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11, letterSpacing: "0.14em", color: "#F26B1D" }}>
            MADE IN PERTH · SERVER IN SYDNEY
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 24 }}>
            <Social label="Cobba Bot on LinkedIn" title="LinkedIn" path="M4 7h16v12H4zM9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M4 12h16" />
            <Social label="Cobba Bot on Instagram" title="Instagram" path="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.8l1.4-2h4.6l1.4 2h1.8A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z" extra={<circle cx="12" cy="12.5" r="3.5" />} />
            <Social label="Cobba Bot on Facebook" title="Facebook" path="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5M14.5 14.2c.6-.2 1.3-.3 2-.3 2.2 0 3.7 1.6 4 4.1" extra={<><circle cx="9" cy="8" r="3" /><circle cx="16.5" cy="9" r="2.5" /></>} />
            <Social label="Cobba Bot on TikTok" title="TikTok" path="M9 18V6l10-2v12" extra={<><circle cx="6.5" cy="18" r="2.5" /><circle cx="16.5" cy="16" r="2.5" /></>} />
            <Social label="Cobba Bot on Google reviews" title="Google reviews" path="M12 3.8l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z" />
          </div>
        </div>
        <nav aria-label="Product">
          <h3>Product</h3>
          <ul>
            <li><a href={href("how")}>How it works</a></li>
            <li><Link href="/pricing">Pricing</Link></li>
            <li><a href={href("security")}>Security</a></li>
            <li><Link href="/book-demo">Book a demo</Link></li>
          </ul>
        </nav>
        <nav aria-label="Company">
          <h3>Company</h3>
          <ul>
            <li><Link href="/about">About</Link></li>
            <li><Link href="/contact">Contact</Link></li>
            <li><Link href="/sign-in">Log in</Link></li>
          </ul>
        </nav>
        <div itemProp="address" itemScope itemType="https://schema.org/PostalAddress">
          <h3>Contact</h3>
          <a href={site.phoneHref} itemProp="telephone" style={{ display: "block", fontSize: 16, fontWeight: 600, color: "#FFFFFF", textDecoration: "none" }}>
            {site.phoneDisplay}
          </a>
          <a href={`mailto:${site.email}`} itemProp="email" style={{ display: "block", marginTop: 8, fontSize: 15, color: "rgba(255,255,255,.72)", textDecoration: "none" }}>
            {site.email}
          </a>
          <address style={{ marginTop: 8, fontStyle: "normal", fontSize: 15, lineHeight: 1.5, color: "rgba(255,255,255,.72)" }}>
            <span itemProp="streetAddress">{site.street}</span>, <span itemProp="addressLocality">{site.locality}</span>{" "}
            <span itemProp="addressRegion">{site.region}</span> <span itemProp="postalCode">{site.postcode}</span>
            <meta itemProp="addressCountry" content="AU" />
          </address>
        </div>
      </div>
      <div className="m-legal">
        <div>
          <span>© {copyrightYear} Cobba Bot · ABN {site.abn}<br />Your data is stored in Sydney, Australia.</span>
          <nav aria-label="Legal" style={{ display: "flex", gap: 18 }}>
            <Link className="m-fl" href="/privacy">Privacy</Link>
            <Link className="m-fl" href="/terms">Terms</Link>
            <a className="m-fl" href={href("security")}>Security</a>
          </nav>
          <NucrewSignature />
        </div>
      </div>
    </footer>
  );
}

export function MarketingShell({ children, home = false }: { children: ReactNode; home?: boolean }) {
  return (
    <div className="m-site">
      {home ? null : <SiteHeader />}
      {children}
      <SiteFooter home={home} />
    </div>
  );
}

function Social({ label, title, path, extra }: { label: string; title: string; path: string; extra?: ReactNode }) {
  return (
    <Link href="/" className="m-soc" aria-label={label} title={title}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {extra}
        <path d={path} />
      </svg>
    </Link>
  );
}
