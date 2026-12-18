import Link from "next/link";
import type { ReactNode } from "react";
import { Calculator } from "@/components/marketing/calculator";
import { HeroEmail } from "@/components/marketing/hero-email";
import { HeroVisual } from "@/components/marketing/hero-visual";
import { SiteFooter, SiteHeader } from "@/components/marketing/site-chrome";

const WHY = [
  ["01", "Never off the clock", "It runs 24/7/365, chasing, filing and updating while your team sleeps."],
  ["02", "Starts in seconds, not hours", "The moment a candidate is accepted, the onboarding is already moving."],
  ["03", "Onboarding packs out, fast", "Typically in the client's inbox within 24 hours of the candidate's documents arriving."],
  ["04", "Nothing slips through", "Every form, ticket, medical and check is tracked as YES or NO. No guesswork."],
  ["05", "One live view of every onboarding", "See what's done, what's red and who owns it at a glance."],
  ["06", "Compliance that warns you first", "Licences, police checks, medicals and expiries flagged before they cost you a start."],
  ["07", "Scale without hiring", "Fifteen onboardings or 150. No more desks, training or headcount."],
  ["08", "Audit-ready by default", "Every document filed and dated. Every action leaves a trail."],
];

const COMPARE = [
  ["Hours covered a week", "168", "38"],
  ["Chasing at night and on weekends", "Automatic", "Waits for Monday"],
  ["Document checks", "0.6 seconds each, every time", "Manual, when someone has time"],
  ["Deadlines and expiries", "Flagged before they cost a start", "Found in a spreadsheet, if at all"],
  ["Onboarding pack", "Zipped, named and sent automatically", "Built by hand, one file at a time"],
  ["Audit trail", "Every action logged", "Scattered across inboxes"],
  ["Cost a year (up to 15 onboardings)", "$17,880", "$107k to $129k per person"],
];

const RESEARCH = [
  ["60–70%", "of the time employees spend working could technically be automated with today's AI.", "https://www.mckinsey.com/capabilities/mckinsey-digital/our-insights/the-economic-potential-of-generative-ai-the-next-productivity-frontier", "MCKINSEY, 2023 ↗"],
  ["17.7 hrs", "of admin per vacancy. More than two working days per hire.", "https://www.peoplemanagement.co.uk/article/1929340/uk-recruiters-lose-two-days-per-hire-admin-report-finds", "PEOPLE MANAGEMENT, 2025 ↗"],
  ["26%", "faster time to place at recruitment firms that automate, with 22% more jobs filled.", "https://www.bullhorn.com/grid/2024-industry-trends-report/", "BULLHORN GRID 2024 · VENDOR DATA ↗"],
  ["75%", "less onboarding time at a staffing firm placing over 30,000 temps a month.", "https://www.firstwork.com/case-studies/staffing-firm-cuts-onboarding-time-by-75-percent", "FIRSTWORK CASE STUDY · VENDOR ↗"],
  ["69%", "of employees are more likely to stay three years after a good onboarding.", "https://www.deloitte.com/us/en/services/consulting/blogs/human-capital/new-hire-onboarding", "DELOITTE ↗"],
  ["75%+", "of Australian recruiters already use AI.", "https://www.techbusinessnews.com.au/news/artificial-intelligence-ai-already-in-widespread-use-in-australias-recruitment-sector/", "SMARTRECRUITERS AU, 2024 ↗"],
];

const STACK = [
  ["Native PDF E-Signing & Audit Trails", "DocuSign, Adobe Sign", "$180+/mo"],
  ["Custom Onboarding & Intake Forms", "Tally, Jotform, Typeform", "$120+/mo"],
  ["Automated Reference Checking", "Xref, Referoo", "$450+/mo"],
  ["Client & Onboarding Portal", "Softr, Custom Portals", "$250+/mo"],
  ["Live Compliance & Red-Item Tracker", "Airtable, Spreadsheets", "$200+/mo"],
  ["Workflow & Stage Automation", "Zapier, Make", "$180+/mo"],
  ["2-Way Candidate SMS & Email Chasing", "Separate SMS & Mail Tools", "$220+/mo"],
  ["Auto-Crop, Rename & Pack Bundling", "PDF Tools + Manual Admin", "$900+/mo"],
  ["100% Sydney, Australia Data Residency", "Offshore Multi-Vendor Stack", "Unique to Cobba Bot"],
];

const FUNNEL = [
  ["01", "Intake & e-sign", "Custom checklists, built-in 19-section form, auto-detected PDF contracts and in-app e-signing."],
  ["02", "Auto-chase & verify", "Automated email and SMS chasing, referee links, live red-item tracking and expiry alerts."],
  ["03", "Site-ready pack", "Auto-cropped named PDFs, Sydney Audit Certificates, 100% onboarding pack and client portal."],
];

export function HomePage() {
  return (
    <div className="m-site">
      <section className="m-hero" id="top">
        <div className="m-grid m-hero-gridlines" aria-hidden="true" />
        <div className="m-scan" aria-hidden="true" />
        <SiteHeader home />
        <div className="m-wrap m-hero-grid">
          <div>
            <h1>
              Onboarding on <span className="m-accent">autopilot</span>
              <span className="m-caret">_</span>
            </h1>
            <p className="m-hero-sub">From offer to mobilized</p>
            <p className="m-lead">
              An AI agent that chases, checks and files every onboarding document, then sends the pack. 24/7, 365 days a year. Our server is based in Sydney, Australia.
            </p>
            <HeroEmail />
            <p className="m-fine">CARD REQUIRED · NO CHARGE UNTIL DAY 8 · CANCEL ANYTIME</p>
          </div>
          <div className="m-hero-stage">
            <div className="m-hero-glow" aria-hidden="true" />
            <HeroVisual />
          </div>
        </div>
      </section>

      <section className="m-section" id="why">
        <div className="m-wrap">
          <p className="m-kicker">01 // Why Cobba Bot</p>
          <h2 className="m-h2">
            Built to never be <span className="m-accent">off</span> the clock
          </h2>
          <p className="m-intro">
            Unlike normal software, where people still do the work, Cobba Bot runs onboarding from offer to mobilized.
          </p>
          <div className="m-why-grid">
            {WHY.map(([num, title, body]) => (
              <article className="m-cell" key={num}>
                <span className="m-num">{num}</span>
                <h3>{title}</h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="m-section m-paper" id="how">
        <div className="m-wrap">
          <p className="m-kicker">02 // How it works</p>
          <h2 className="m-h2" style={{ color: "#0B0B0C" }}>
            From offer to <span className="m-accent">mobilized</span>
          </h2>
          <div style={{ marginTop: 56 }}>
            <Step n="01" title="It starts with a" accent="candidate" body="Name, mobile, role, start date, client checklist. That is the last thing you type.">
              <div className="m-card">
                <span className="m-card-label">NEW CANDIDATE</span>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 14 }}>
                  <Field label="First name" value="Jake" />
                  <Field label="Last name" value="Morrison" />
                  <Field label="Position" value="Loader operator" />
                  <Field label="Start date" value="Mon 4 Jan" />
                </div>
                <div style={{ marginTop: 10, border: "1px solid #F26B1D", borderRadius: 10, padding: "10px 12px", fontSize: 14, color: "#0B0B0C", boxShadow: "0 0 24px rgba(242,107,29,.25)" }}>
                  <span style={{ display: "block", fontSize: 11, color: "#F26B1D" }}>Client checklist · 27 items</span>
                  [CLIENT] · [SITE] · Loader operator ▾
                </div>
              </div>
            </Step>
            <Step n="02" title="It" accent="chases" after=", so you don't" body="By text and email, 7am to 7pm, until it has everything. Three nudges with no reply and it tells you.">
              <div className="m-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <span className="m-card-label">TEXT · 07:02</span>
                <div style={{ alignSelf: "flex-start", maxWidth: "84%", background: "#F3F2EE", borderRadius: "16px 16px 16px 4px", padding: "12px 14px", fontSize: 14, lineHeight: 1.5, color: "#0B0B0C" }}>
                  G&apos;day Jake, Cobba Bot here. Congrats on the loader role! Tap the link and snap your licence and tickets. Takes 4 minutes.
                </div>
                <div style={{ alignSelf: "flex-end", background: "#F26B1D", color: "#050505", borderRadius: "16px 16px 4px 16px", padding: "12px 14px", fontSize: 14, fontWeight: 600 }}>
                  Legend, doing it now 👍
                </div>
                <span className="m-card-label" style={{ alignSelf: "flex-end" }}>REPLIED IN 3 MIN</span>
              </div>
            </Step>
            <Step n="03" title="Every document" accent="checked" body="Class, expiry, name match, unit codes, front and back. Cropped, saved as a PDF and named.">
              <div className="m-card">
                <span className="m-card-label">DRIVER LICENCE · CHECKED IN 0.6s</span>
                <Check label="Class" value="HC ✓" />
                <Check label="Expiry" value="01/05/2027 ✓" />
                <Check label="Name matches profile" value="✓" />
                <Check label="Saved as" value="JMorrison_14_Drivers-Licence.pdf" mono />
              </div>
            </Step>
            <Step n="04" title="Booked, referenced," accent="pre-filled" body="Medicals and D&A with Knight Health, Redimed or Sonic. Always two references. Site forms filled from the profile.">
              <div className="m-card">
                <span className="m-card-label">BOOKED · REFERENCES · FORMS</span>
                <Check label="Medical + LAB D&A" value="Redimed · Fri 8:30" />
                <Check label="Reference 1" value="Returned · 4 min" />
                <Check label="Reference 2" value="Link opened" tone="#1D6FB8" />
                <Check label="Site access form" value="Pre-filled · signed" />
                <Check label="NPC consent" value="Wet sign · walked through" tone="#9A6200" />
              </div>
            </Step>
            <Step n="05" title="Deadlines" accent="watched" body="Medicals within 28 days, police checks within 3 months, DoT within 30 days, against the start date.">
              <div className="m-card">
                <span className="m-card-label">DEADLINES · AGAINST START MON 4 JAN</span>
                <div style={{ position: "relative", height: 110, marginTop: 18 }}>
                  <div style={{ position: "absolute", left: 0, right: 0, top: 40, height: 1, background: "#D4D1CA" }} />
                  <div style={{ position: "absolute", right: 0, top: 24, fontFamily: "ui-monospace, Menlo, monospace", fontSize: 10, color: "#0B0B0C" }}>START ▼</div>
                  <Dot left="8%" top={58} title="DoT check" note="valid 30 days" />
                  <Dot left="40%" top={58} title="Medical + D&A" note="within 28 days" />
                  <Dot left="72%" top={58} title="New NPC" note="last one over 3 months" hot />
                </div>
              </div>
            </Step>
            <Step n="06" title="The onboarding pack," accent="sent" body="At 100% Cobba Bot zips every file and emails the client. No one presses send.">
              <div className="m-card" style={{ display: "flex", gap: 16, alignItems: "center" }}>
                <div style={{ width: 58, height: 66, borderRadius: 10, background: "linear-gradient(160deg, #F26B1D, #FFB68A)", display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 8, boxSizing: "border-box", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 10, fontWeight: 700, color: "#050505", boxShadow: "0 0 40px rgba(242,107,29,.45)" }}>ZIP</div>
                <div>
                  <b style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 13, color: "#0B0B0C" }}>JMorrison_MobePack.zip</b>
                  <br />
                  <span style={{ fontSize: 13, color: "#4A4A4A" }}>21 files · named and in order · sent to the client&apos;s mob team · 11:12:57</span>
                </div>
              </div>
            </Step>
          </div>
        </div>
      </section>

      <section className="m-section" id="maths">
        <div className="m-wrap">
          <p className="m-kicker">03 // The maths</p>
          <h2 className="m-h2">
            An employee works 38 hours. Cobba Bot works <span className="m-accent">168</span>.
          </h2>
          <div className="m-stats">
            <Stat value="442" unit="%" body="Of a full-timer's hours. Cobba Bot covers all 168 hours in the week." />
            <Stat value="77" unit="%" body="Of the week has no human cover. That's 130 hours a full-timer doesn't work." />
            <Stat value="$2.05" unit="/hr" body="Per hour of cover on Bronze, against $54 to $65 an hour for a person." />
          </div>
          <p className="m-note">BASED ON A FULL-TIME PERTH EMPLOYEE AT ABOUT $107K–$129K A YEAR ALL IN (SALARY, SUPER, WORKERS COMP, PAYROLL TAX)</p>
          <Calculator />
          <div className="m-table">
            <div className="m-row">
              <span style={{ color: "rgba(255,255,255,.6)" }}>SIDE BY SIDE</span>
              <span style={{ color: "#F26B1D", fontWeight: 700 }}>WITH COBBA BOT</span>
              <span style={{ color: "rgba(255,255,255,.6)" }}>DOING IT BY HAND</span>
            </div>
            {COMPARE.map(([label, yes, no]) => (
              <div className="m-row" key={label}>
                <span style={{ color: "rgba(255,255,255,.74)" }}>{label}</span>
                <span style={{ color: "#FFFFFF", fontWeight: 600 }}><span style={{ color: "#F26B1D", marginRight: 8 }}>✓</span>{yes}</span>
                <span style={{ color: "rgba(255,255,255,.5)" }}><span style={{ marginRight: 8 }}>✕</span>{no}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="m-section" id="founding">
        <div className="m-wrap m-split">
          <div>
            <p className="m-kicker">04 // Founding customers</p>
            <h2 className="m-h2" style={{ fontSize: 60 }}>
              Be one of our <span className="m-accent">first ten</span>
            </h2>
            <p style={{ margin: "24px 0 0", maxWidth: 480, fontSize: 17, lineHeight: 1.6, color: "rgba(255,255,255,.74)" }}>
              Cobba Bot has been running onboarding on a live 24/7 roster since November. Now we&apos;re opening it to ten founding customers.
            </p>
            <ul style={{ margin: "28px 0 0", padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 12, fontSize: 15 }}>
              <li><span style={{ color: "#F26B1D", marginRight: 10 }}>✓</span>Founding price locked in for 12 months</li>
              <li><span style={{ color: "#F26B1D", marginRight: 10 }}>✓</span>Your checklists set up for you, free</li>
              <li><span style={{ color: "#F26B1D", marginRight: 10 }}>✓</span>A direct line to the people who built it</li>
            </ul>
            <Link href="/book-demo" className="m-trial" style={{ display: "inline-block", marginTop: 32 }}>
              Apply for a founding spot →
            </Link>
          </div>
          <Link href="/book-demo" aria-label="Watch the 60-second demo" style={{ position: "relative", display: "block", aspectRatio: "16 / 10", borderRadius: 24, overflow: "hidden", border: "1px solid rgba(255,255,255,.12)", background: "radial-gradient(500px 300px at 50% 50%, rgba(242,107,29,.3), transparent 70%), #0A0A0C", textDecoration: "none" }}>
            <div className="m-grid" aria-hidden="true" style={{ position: "absolute", inset: 0, opacity: 0.4 }} />
            <div style={{ position: "absolute", left: "50%", top: "50%", width: 92, height: 92, margin: "-46px 0 0 -46px", borderRadius: "50%", background: "#F26B1D", boxShadow: "0 0 60px rgba(242,107,29,.6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, color: "#050505", paddingLeft: 6, boxSizing: "border-box" }}>▶</div>
            <span style={{ position: "absolute", left: 24, bottom: 22, fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11, letterSpacing: "0.16em", color: "rgba(255,255,255,.74)" }}>WATCH COBBA BOT RUN AN ONBOARDING · 60 SEC</span>
          </Link>
        </div>
      </section>

      <section className="m-section" id="research">
        <div className="m-wrap">
          <p className="m-kicker">05 // The research</p>
          <h2 className="m-h2">
            The admin is <span className="m-accent">automatable</span>. The numbers agree.
          </h2>
          <div className="m-research">
            {RESEARCH.map(([figure, body, href, source]) => (
              <article key={figure}>
                <strong>{figure}</strong>
                <p>{body}</p>
                <a href={href}>{source}</a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="m-section" id="security">
        <div className="m-wrap">
          <p className="m-kicker">06 // Security</p>
          <div className="m-split" style={{ alignItems: "end", gap: 48 }}>
            <h2 className="m-h2">
              Your data stays in <span className="m-accent">Australia</span>.
            </h2>
            <p style={{ margin: 0, fontSize: 17, lineHeight: 1.6, color: "rgba(255,255,255,.74)" }}>
              Candidate records are some of the most sensitive data you hold. Cobba Bot treats them that way: hosted in Australia, encrypted, signed in per person, and logged at every step.
            </p>
          </div>
          <div className="m-secure">
            <Secure title="Sovereign Australian hosting" body="Stored and processed on servers in Sydney. Your data never leaves Australia." />
            <Secure title="Encrypted at every step" body="AES-256 at rest and TLS in transit. Documents never sit in inboxes or on desktops." />
            <Secure title="Full audit trail" body="Every message, check, download and change is time-stamped and exportable for audits." />
            <Secure title="Optional authenticator" body="Email and password open the workspace. Add an authenticator from Setup when you want a second step." />
            <Secure title="Privacy by design" body="Built around the Australian Privacy Principles, with retention and deletion rules you control." />
            <Secure title="Least-privilege access" body="Role-based, per-client permissions with instant revoke. Pause the bot at any time." />
          </div>
          <div className="m-chips">
            {["AUSTRALIAN-HOSTED", "AES-256 ENCRYPTED", "OPTIONAL AUTHENTICATOR", "FULL AUDIT LOG", "PRIVACY BY DESIGN"].map((chip) => (
              <span className="m-chip" key={chip}>{chip}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="m-section" id="stack">
        <div className="m-wrap">
          <p className="m-kicker">07 // Replace your stack</p>
          <h2 className="m-h2">
            Stop paying for <span className="m-accent">eight logins</span>
          </h2>
          <p className="m-intro">
            One Sydney workspace for the contract, the form, the references and the pack. The figures beside the old tools are indicative monthly estimates for an Australian team, in AUD. They are not quotes.
          </p>
          <div className="m-funnel">
            <div className="m-pills">
              {["Contracts", "Letters of offer", "Forms", "References", "SMS chase", "Compliance", "Packs", "Portal"].map((pill) => (
                <span className="m-pill" key={pill}>{pill}</span>
              ))}
            </div>
            {FUNNEL.map(([num, title, body]) => (
              <article className="m-tier" key={num}>
                <span>Stage {num}</span>
                <strong>{title}</strong>
                <p>{body}</p>
              </article>
            ))}
          </div>
          <div className="m-stack-cta">
            <Link href="/start-trial" className="m-trial">START 7-DAY FREE TRIAL</Link>
          </div>
          <div className="m-stack" role="table" aria-label="What Cobba Bot replaces">
            <div className="m-stack-row m-stack-head" role="row">
              <span role="columnheader">Features</span>
              <span role="columnheader">Replaces</span>
              <span role="columnheader">Other tools</span>
              <span role="columnheader">Cobba Bot</span>
            </div>
            {STACK.map(([feature, replaces, price]) => (
              <div className="m-stack-row" role="row" key={feature}>
                <strong role="cell">{feature}</strong>
                <span role="cell">{replaces}</span>
                <span role="cell">{price}</span>
                <span role="cell" className="m-stack-yes">Included</span>
              </div>
            ))}
            <div className="m-stack-total">
              <p className="m-stack-overall">Overall price</p>
              <div>
                <span>Other tools</span>
                <strong>$2,500+ / MONTH</strong>
                <p>Plus 15–25 hrs/week chasing across 8 logins.</p>
              </div>
              <div>
                <span>Cobba Bot</span>
                <strong>FROM $1,490 / MONTH</strong>
                <p>Bronze $1,490 · Silver $2,990 · Gold $4,990 · 7-day free trial. Hosted in Sydney, with native PDF e-signing included.</p>
              </div>
            </div>
          </div>
          <p className="m-note">COMPETITOR FIGURES ARE INDICATIVE MONTHLY TEAM ESTIMATES IN AUD, EX GST. NOT QUOTES. COBBA BOT PRICES ARE AUD EX GST.</p>
        </div>
      </section>

      <section className="m-section m-paper" id="pricing">
        <div className="m-wrap">
          <p className="m-kicker">08 // Pricing</p>
          <h2 className="m-h2" style={{ color: "#0B0B0C" }}>
            About a sixth of <span className="m-accent">one</span> employee
          </h2>
          <div className="m-prices">
            <Price name="BRONZE" price="$1,490" band="1–15 active onboardings" people="Up to 1 person" saving="83–86%" hot={false} items={["Live tracker and portal", "Chasing by SMS and email", "E-sign", "Expiry alerts", "Daily red list", "Packs typically out within 24 hours"]} />
            <Price name="SILVER · MOST POPULAR" price="$2,990" band="16–49 active onboardings" people="Up to 2 people" saving="83–86%" hot items={["Everything in Bronze", "24/7 triggers", "Full pack builds", "Native PDF e-sign", "Reference checks"]} />
            <Price name="GOLD" price="$4,990" band="50+ active onboardings" people="Up to 3 people" saving="81–85%" hot={false} items={["Everything in Silver", "Client portal", "Custom per-site packs", "Inbox monitoring", "Priority support"]} />
          </div>
          <p style={{ margin: "28px 0 0", textAlign: "center", fontSize: 13, lineHeight: 1.6, color: "#6B6B6B" }}>
            AUD ex GST, monthly. Savings are estimates against a full-time Perth employee at about $107k to $129k a year all in. A year of Bronze or Silver costs about 61 days of that. 7-day free trial on every plan: card needed to start, no charge until day 8, cancel anytime.
          </p>
        </div>
      </section>

      <section className="m-close" id="start">
        <div className="m-grid" aria-hidden="true" style={{ position: "absolute", inset: 0, opacity: 0.3, maskImage: "radial-gradient(ellipse at 50% 60%, #000 10%, transparent 70%)" }} />
        <div className="m-wrap" style={{ position: "relative" }}>
          <p className="m-kicker" style={{ fontSize: 12, letterSpacing: "0.2em" }}><span className="m-pulse">●</span> READY WHEN YOU ARE</p>
          <h2 className="m-h2" style={{ margin: "0 auto", fontSize: 84, lineHeight: 0.98, letterSpacing: "-0.045em" }}>
            Put Cobba Bot on your <span className="m-accent">next onboarding</span>
          </h2>
          <div style={{ display: "flex", justifyContent: "center", gap: 14, marginTop: 48, flexWrap: "wrap" }}>
            <Link href="/start-trial" className="m-trial" style={{ fontSize: 16, padding: "18px 28px" }}>Start 7-day trial →</Link>
            <Link href="/book-demo" style={{ color: "#FFFFFF", textDecoration: "none", fontSize: 16, padding: "17px 26px", borderRadius: 999, border: "1px solid rgba(255,255,255,.25)" }}>Book a demo</Link>
          </div>
        </div>
      </section>
      <SiteFooter home />
    </div>
  );
}

function Step({ n, title, accent, after = "", body, children }: { n: string; title: string; accent: string; after?: string; body: string; children: ReactNode }) {
  return (
    <div className="m-step">
      <span className="m-step-no">{n}</span>
      <div>
        <h3>
          {title} <span className="m-accent">{accent}</span>
          {after}
        </h3>
        <p>{body}</p>
      </div>
      {children}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ border: "1px solid #E6E4DE", borderRadius: 10, padding: "10px 12px", fontSize: 14, color: "#0B0B0C" }}>
      <span style={{ display: "block", fontSize: 11, color: "#6B6B6B" }}>{label}</span>
      {value}
    </div>
  );
}

function Check({ label, value, mono = false, tone = "#F26B1D" }: { label: string; value: string; mono?: boolean; tone?: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 0", borderTop: "1px solid #E6E4DE", fontSize: 14, color: "#4A4A4A" }}>
      <span>{label}</span>
      <span style={{ color: tone, fontWeight: 600, fontFamily: mono ? "ui-monospace, Menlo, monospace" : undefined, fontSize: mono ? 12 : undefined }}>{value}</span>
    </div>
  );
}

function Dot({ left, top, title, note, hot = false }: { left: string; top: number; title: string; note: string; hot?: boolean }) {
  const color = hot ? "#FF5A4E" : "#F26B1D";
  return (
    <>
      <div style={{ position: "absolute", left, top: 34, width: 12, height: 12, borderRadius: 6, background: color, boxShadow: `0 0 14px ${color}` }} />
      <div style={{ position: "absolute", left: `calc(${left} - 4%)`, top, fontSize: 12, width: 130, color: "#0B0B0C" }}>
        {title}
        <br />
        <span style={{ color: "#6B6B6B" }}>{note}</span>
      </div>
    </>
  );
}

function Stat({ value, unit, body }: { value: string; unit: string; body: string }) {
  return (
    <div className="m-stat">
      <b>
        {value}
        <span>{unit}</span>
      </b>
      <p>{body}</p>
    </div>
  );
}

function Secure({ title, body }: { title: string; body: string }) {
  return (
    <article>
      <span className="m-icon" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z" />
        </svg>
      </span>
      <div>
        <b style={{ fontSize: 16, color: "#FFFFFF" }}>{title}</b>
        <p style={{ margin: "6px 0 0", fontSize: 14, lineHeight: 1.55, color: "rgba(255,255,255,.74)" }}>{body}</p>
      </div>
    </article>
  );
}

function Price({
  name,
  price,
  band,
  people,
  saving,
  items,
  hot,
}: {
  name: string;
  price: string;
  band: string;
  people: string;
  saving: string;
  items: string[];
  hot: boolean;
}) {
  return (
    <article className={hot ? "m-price m-price-hot" : "m-price"}>
      <span style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11, letterSpacing: "0.16em", color: hot ? "#F26B1D" : "#6B6B6B" }}>{name}</span>
      <div className="m-amount">
        {price}
        <span style={{ fontSize: 15, color: "#6B6B6B" }}> /month</span>
      </div>
      <span style={{ fontSize: 14, fontWeight: 600 }}>{band}</span>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, margin: "22px 0", padding: "16px 0", borderTop: "1px solid #E6E4DE", borderBottom: "1px solid #E6E4DE" }}>
        <div>
          <span style={{ display: "block", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 10, letterSpacing: "0.14em", color: "#6B6B6B" }}>REPLACES</span>
          <b style={{ fontSize: 17 }}>{people}</b>
        </div>
        <div>
          <span style={{ display: "block", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 10, letterSpacing: "0.14em", color: "#6B6B6B" }}>EST. SAVING VS HIRING</span>
          <b style={{ fontSize: 17, color: "#F26B1D" }}>{saving}</b>
        </div>
      </div>
      <ul>
        {items.map((item) => (
          <li key={item}>
            <span style={{ color: "#F26B1D", marginRight: 8 }}>✓</span>
            {item}
          </li>
        ))}
      </ul>
      <Link href="/start-trial" style={{ marginTop: "auto", paddingTop: 26, textDecoration: "none" }}>
        <span style={{ display: "block", textAlign: "center", fontWeight: 700, fontSize: 15, padding: 14, borderRadius: 999, border: hot ? 0 : "1px solid #CFCBC2", background: hot ? "#F26B1D" : "transparent", color: hot ? "#050505" : "#0B0B0C", boxShadow: hot ? "0 0 30px rgba(242,107,29,.45)" : undefined }}>
          Start 7-day trial
        </span>
      </Link>
    </article>
  );
}
