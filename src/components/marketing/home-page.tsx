import Link from "next/link";
import { OrbitMark } from "@/components/brand/orbit-mark";
import { Logo } from "@/components/brand/logo";
import { DemoVideo } from "@/components/marketing/demo-video";
import { HeroEmail } from "@/components/marketing/hero-email";
import { MobePackDemo } from "@/components/marketing/mobe-pack-demo";
import { NucrewSignature } from "@/components/marketing/nucrew-signature";
import { SiteHeader } from "@/components/marketing/site-chrome";
import { copyrightYear, site } from "@/lib/site";

const STEPS = [
  ["01", "You", "Deploy", "Add the new hire, pick the template, press Deploy.", "plus"],
  ["02", "Cobba Bot", "Chase and check", "Forms, medicals, checks and references, by SMS and email, 24/7, until every item is done.", "radar"],
  ["03", "Cobba Bot", "Mobe Pack ready", "Every document zipped and ready to send. Nothing goes out until you send it.", "pack"],
] as const;

const NUMS = [
  ["24/7", "", "365 days of the year. It never sleeps."],
  ["$2.05", "/hr", "Bronze plan, spread across every hour of the year."],
  ["77", "%", "of the week falls outside a normal working week."],
];

const SECURITY = [
  ["Hosted in Sydney", "Your data is stored in Sydney, Australia.", "home"],
  ["AES-256 encryption", "At rest and in transit.", "lock"],
  ["Full audit trail", "Every view and change is logged.", "check"],
  ["2FA logins", "For every customer account.", "shield"],
] as const;

const TIERS = [
  ["Bronze", "$1,500", "1–15 active mobilisations", ["Live tracker and portal", "Chasing by SMS and email", "E-sign and expiry alerts", "Dedicated branded mobile number provided", "500 SMS/month included", "Dedicated AI agent for your business", "Native e-signing & full forms access (including AI-scanned site forms)", "Full access to the Powered by NUCREW team to support workforce management across your business", "Standard support", "Zero markup on labour hire and payroll-managed services", "No sign-over period"], false],
  ["Silver", "$3,000", "16–49 active mobilisations", ["Everything in Bronze", "24/7, 365 days of the year", "Full Mobe Pack builds", "Dedicated branded mobile number provided", "1,500 SMS/month included", "Dedicated AI agent for your business", "Native e-signing & full forms access (including AI-scanned site forms)", "Full access to the Powered by NUCREW team to support workforce management across your business", "Standard support with faster response times", "Zero markup on labour hire and payroll-managed services", "No sign-over period"], true],
  ["Gold", "$5,500", "50+ active mobilisations", ["Everything in Silver", "Client portal", "Dedicated branded mobile number provided", "Unlimited SMS included", "Multi-site brand workspaces", "Custom compliance templates", "Priority onboarding and dedicated rollout", "Enterprise support", "Dedicated AI agent for your business", "Native e-signing & full forms access (including AI-scanned site forms)", "Full access to the Powered by NUCREW team to support workforce management across your business", "Zero markup on labour hire and payroll-managed services", "No sign-over period"], false],
] as const;

function StepIcon({ name }: { name: "plus" | "radar" | "pack" }) {
  if (name === "plus") {
    return (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path d="M24 10v28M10 24h28" />
      </svg>
    );
  }
  if (name === "radar") {
    return (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="14" />
        <circle cx="24" cy="24" r="7" />
        <circle cx="24" cy="24" r="2.2" fill="currentColor" stroke="none" />
        <path d="M24 24 36 14" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M12 28v10h24V28" />
      <path d="M24 32V12" />
      <path d="M16 20 24 12l8 8" />
    </svg>
  );
}

function SecIcon({ name }: { name: "home" | "lock" | "check" | "shield" }) {
  if (name === "home") {
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M3.5 9.2 10 3.8l6.5 5.4V16a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1V9.2Z" />
        <path d="M8 17v-5h4v5" />
      </svg>
    );
  }
  if (name === "lock") {
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <rect x="4.5" y="9" width="11" height="8" rx="1.6" />
        <path d="M7 9V6.8a3 3 0 0 1 6 0V9" />
      </svg>
    );
  }
  if (name === "check") {
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M4.5 10.4 8.2 14l7.3-8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M10 2.8 16 5v4.4c0 3.6-2.4 6.2-6 7.8-3.6-1.6-6-4.2-6-7.8V5l6-2.2Z" />
      <path d="M7.4 10.1 9.2 12l3.6-4" />
    </svg>
  );
}

export function HomePage() {
  return (
    <div className="m-site lean">
      <section className="lean-hero" id="top">
        <SiteHeader home />
        <div className="lean-hero-grid">
          <div>
            <p className="lean-kicker"><span className="pulse">●</span> AI onboarding on autopilot</p>
            <h1>Onboarding, end to end. <span>On autopilot.</span></h1>
            <p className="lean-sub">From offer through to mobilised. Cobba Bot chases, checks and files every onboarding document, then sends the Mobe Pack — 24/7, 365 days of the year. It never sleeps.</p>
            <HeroEmail />
            <p className="lean-fine">JOIN THE WAITLIST · YOUR DATA IS STORED IN SYDNEY, AUSTRALIA</p>
          </div>
          <div className="lean-orbit">
            <div className="lean-stage" aria-hidden="true">
              <OrbitMark size={148} />
            </div>
            <MobePackDemo />
          </div>
        </div>
      </section>

      <DemoVideo />

      <section className="lean-block" id="how">
        <p className="lean-kicker">01 // How it works</p>
        <h2>Three steps. <span>You do one.</span></h2>
        <div className="lean-steps">
          {STEPS.map(([num, who, title, body, icon]) => (
            <article key={num} className={who === "You" ? "" : "bot"}>
              <div className="lean-step-top">
                <p>{num}</p>
                <em>{who}</em>
              </div>
              <div className="lean-step-icon"><StepIcon name={icon} /></div>
              <h3>{title}</h3>
              <span>{body}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="lean-nums" aria-label="Hours">
        {NUMS.map(([value, unit, body]) => (
          <article key={value}>
            <strong>{value}<em>{unit}</em></strong>
            <span>{body}</span>
          </article>
        ))}
      </section>

      <section className="lean-block lean-security" id="security">
        <div>
          <p className="lean-kicker">02 // Security</p>
          <h2>Your data is stored <span>in Sydney, Australia.</span></h2>
          <p className="lean-sub">Your data is stored in Sydney, Australia. Encrypted. Every action logged.</p>
        </div>
        <div className="lean-sec">
          {SECURITY.map(([title, body, icon]) => (
            <article key={title}>
              <i className="lean-sec-icon"><SecIcon name={icon} /></i>
              <h3>{title}</h3>
              <span>{body}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="lean-price" id="pricing">
        <p className="lean-kicker">03 // Pricing</p>
        <h2>About a sixth of <span>one employee.</span></h2>
        <div className="lean-tiers">
          {TIERS.map(([name, price, band, lines, hot]) => (
            <article key={name} className={hot ? "hot" : ""}>
              <div className="lean-tier-top">
                <p>{name}</p>
                {hot ? <em>Most popular</em> : null}
              </div>
              <strong>{price}<span> /month</span></strong>
              <span>{band}</span>
              <ul>{lines.map((line) => <li key={line}>{line}</li>)}</ul>
              <Link className="lean-tier-cta" href="/waitlist">Join the waitlist</Link>
            </article>
          ))}
        </div>
        <p className="lean-more"><Link href="/pricing">Savings calculator and what it replaces →</Link></p>
      </section>

      <section className="lean-close">
        <h2>Put your next mobe <span>on autopilot.</span></h2>
        <p className="lean-sub">24/7, 365 days of the year. It never sleeps.</p>
        <div>
          <Link className="btn" href="/waitlist">Join the waitlist →</Link>
          <Link className="btn-ghost" href="/book-demo">Book a demo</Link>
        </div>
      </section>
      <footer className="lean-foot">
        <div className="lean-foot-brand">
          <Logo size={28} />
          <span>© {copyrightYear} Cobba Bot · ABN {site.abn}<br />Your data is stored in Sydney, Australia.</span>
        </div>
        <nav aria-label="Company">
          <Link href="/about">About</Link>
          <span aria-hidden="true">·</span>
          <Link href="/contact">Contact</Link>
          <span aria-hidden="true">·</span>
          <Link href="/privacy">Privacy</Link>
          <span aria-hidden="true">·</span>
          <Link href="/terms">Terms</Link>
        </nav>
        <NucrewSignature />
      </footer>
    </div>
  );
}
