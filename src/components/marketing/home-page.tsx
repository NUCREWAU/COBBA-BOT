import Link from "next/link";
import { LogoLockup } from "@/components/brand/logo";
import { HeroEmail } from "@/components/marketing/hero-email";
import { SiteHeader } from "@/components/marketing/site-chrome";
import { site } from "@/lib/site";

const STEPS = [
  ["01", "You", "Deploy", "Add the new hire, pick the template, press Deploy."],
  ["02", "Cobba Bot", "Chase and check", "Forms, medicals, checks and references, by SMS and email, until every item is done."],
  ["03", "Cobba Bot", "Mobe Pack ready", "Every document zipped and ready to send. Nothing goes out until you send it."],
];

const NUMS = [
  ["168", " hrs", "a week Cobba Bot works. An employee works 38."],
  ["$2.05", "/hr", "Bronze plan, spread across every hour of the year."],
  ["77", "%", "of the week falls outside a normal working week."],
];

const SECURITY = [
  ["Hosted in Sydney", "Your data stays in Australia."],
  ["Encrypted", "At rest and in transit."],
  ["Full audit trail", "Every view and change is logged."],
  ["2FA logins", "For every customer account."],
];

const TIERS = [
  ["Bronze", "$1,490", "1–15 active mobilisations", ["Live tracker and portal", "Chasing by SMS and email", "E-sign and expiry alerts"], false],
  ["Silver", "$2,990", "16–49 active mobilisations", ["Everything in Bronze", "24/7 triggers", "Full Mobe Pack builds"], true],
  ["Gold", "$4,990", "50+ active mobilisations", ["Everything in Silver", "Client portal", "Priority support"], false],
] as const;

const PARTNERS = ["DocuSign", "Twilio", "Kinatico CVCheck", "Checked", "Knight Health", "Redimed", "Sonic HealthPlus"];

export function HomePage() {
  return (
    <div className="m-site lean">
      <section className="lean-hero" id="top">
        <SiteHeader home />
        <div className="lean-hero-grid">
          <div>
            <p className="lean-kicker"><span className="pulse">●</span> AI mobilisation for labour hire and mining</p>
            <h1>Onboarding, end to end. <span>On autopilot.</span></h1>
            <p className="lean-sub">From offer through to mobilised. Cobba Bot chases, checks and files every document, then sends the Mobe Pack.</p>
            <HeroEmail />
            <p className="lean-fine">NO CHARGE FOR 7 DAYS · CANCEL ANYTIME · DATA STAYS IN AUSTRALIA</p>
          </div>
          <div className="lean-orbit" aria-hidden="true">
            <div className="lean-card live-card">
              <p><span className="pulse">●</span> LIVE · MOBILISING</p>
              <strong>New hire</strong>
              <span>The open item is named from the template.</span>
            </div>
            <div className="lean-card pack-card">
              <strong>Mobe Pack ready</strong>
              <span>Zipped. Nothing is emailed until you send it.</span>
            </div>
          </div>
        </div>
        <div className="lean-partners">
          <span>Official partners</span>
          {PARTNERS.map((name) => <b key={name}>{name}</b>)}
        </div>
      </section>

      <section className="lean-block" id="how">
        <p className="lean-kicker">01 // How it works</p>
        <h2>Three steps. <span>You do one.</span></h2>
        <div className="lean-steps">
          {STEPS.map(([num, who, title, body]) => (
            <article key={num}>
              <p>{num} · {who}</p>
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
          <h2>Your data stays <span>in Australia.</span></h2>
          <p className="lean-sub">Stored in Sydney. Encrypted. Every action logged.</p>
        </div>
        <div className="lean-sec">
          {SECURITY.map(([title, body]) => (
            <article key={title}><h3>{title}</h3><span>{body}</span></article>
          ))}
        </div>
      </section>

      <section className="lean-price" id="pricing">
        <p className="lean-kicker">03 // Pricing</p>
        <h2>About a sixth of <span>one employee.</span></h2>
        <div className="lean-tiers">
          {TIERS.map(([name, price, band, lines, hot]) => (
            <article key={name} className={hot ? "hot" : ""}>
              <p>{name}{hot ? <em>Most popular</em> : null}</p>
              <strong>{price}<span> /month</span></strong>
              <span>{band}</span>
              <ul>{lines.map((line) => <li key={line}>{line}</li>)}</ul>
              <Link href="/start-trial">Start 7-day trial</Link>
            </article>
          ))}
        </div>
        <p className="lean-more"><Link href="/pricing">Savings calculator and what it replaces →</Link></p>
      </section>

      <section className="lean-close">
        <h2>Put your next mobe <span>on autopilot.</span></h2>
        <div>
          <Link className="btn" href="/start-trial">Start 7-day trial →</Link>
          <Link className="btn-ghost" href="/book-demo">Book a demo</Link>
        </div>
      </section>
      <footer className="lean-foot">
        <LogoLockup size={32} />
        <span>© 2027 Cobba Bot · ABN {site.abn}</span>
        <nav aria-label="Company">
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <a href={site.phoneHref}>{site.phoneDisplay}</a>
        </nav>
      </footer>
    </div>
  );
}
