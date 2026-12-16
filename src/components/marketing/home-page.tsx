import { LogoLockup } from "@/components/brand/logo";
import { PARTNERS, Wordmark } from "@/components/brand/wordmark";
import { Calculator } from "@/components/marketing/calculator";
import { CornerBot } from "@/components/marketing/corner-bot";
import { HeroVisual } from "@/components/marketing/hero-visual";

const WHY = [
  ["01", "Never off the clock", "It runs 24/7/365, chasing, filing and updating while your team sleeps."],
  ["02", "Starts in seconds, not hours", "The moment a candidate is accepted, the mobe is already moving."],
  ["03", "Mobe Packs out, fast", "Typically in the client's inbox within 24 hours of the candidate's documents arriving."],
  ["04", "Nothing slips through", "Every form, ticket, medical and check is tracked as YES or NO. No guesswork."],
  ["05", "One live view of every mobe", "See what's done, what's red and who owns it at a glance."],
  ["06", "Compliance that warns you first", "Licences, police checks, medicals and expiries flagged before they cost you a start."],
  ["07", "Scale without hiring", "Fifteen mobes or 150. No more desks, training or headcount."],
  ["08", "Audit-ready by default", "Every document filed and dated. Every action leaves a trail."],
];

const COMPARE = [
  ["Hours covered a week", "168", "38"],
  ["Chasing at night and on weekends", "Automatic", "Waits for Monday"],
  ["Document checks", "0.6 seconds each, every time", "Manual, when someone has time"],
  ["Deadlines and expiries", "Flagged before they cost a start", "Found in a spreadsheet, if at all"],
  ["Mobe Pack", "Zipped, named and sent automatically", "Built by hand, one file at a time"],
  ["Audit trail", "Every action logged", "Scattered across inboxes"],
  ["Cost a year (up to 15 mobes)", "$17,880", "$107k to $129k per person"],
];

const RESEARCH = [
  ["60–70%", "of the time employees spend working could technically be automated with today's AI.", "https://www.mckinsey.com/capabilities/mckinsey-digital/our-insights/the-economic-potential-of-generative-ai-the-next-productivity-frontier", "MCKINSEY, 2023 ↗"],
  ["17.7 hrs", "of admin per vacancy. More than two working days per hire.", "https://www.peoplemanagement.co.uk/article/1929340/uk-recruiters-lose-two-days-per-hire-admin-report-finds", "PEOPLE MANAGEMENT, 2025 ↗"],
  ["26%", "faster time to place at recruitment firms that automate, with 22% more jobs filled.", "https://www.bullhorn.com/grid/2024-industry-trends-report/", "BULLHORN GRID 2024 · VENDOR DATA ↗"],
  ["75%", "less onboarding time at a staffing firm placing over 30,000 temps a month.", "https://www.firstwork.com/case-studies/staffing-firm-cuts-onboarding-time-by-75-percent", "FIRSTWORK CASE STUDY · VENDOR ↗"],
  ["69%", "of employees are more likely to stay three years after a good onboarding.", "https://www.deloitte.com/us/en/services/consulting/blogs/human-capital/new-hire-onboarding", "DELOITTE ↗"],
  ["75%+", "of Australian recruiters already use AI.", "https://www.techbusinessnews.com.au/news/artificial-intelligence-ai-already-in-widespread-use-in-australias-recruitment-sector/", "SMARTRECRUITERS AU, 2024 ↗"],
];

export function HomePage() {
  return (
    <div className="cb">
      <section className="cb-hero" id="top">
        <div className="cb-hero-glow" aria-hidden="true" />
        <div className="cb-grid" aria-hidden="true" />
        <div className="cb-scan" aria-hidden="true" />
        <header className="cb-header">
          <a href="#top" aria-label="COBBA BOT home">
            <LogoLockup />
          </a>
          <nav className="cb-nav" aria-label="Main">
            <a className="cb-nav-links" href="#how">01 How</a>
            <a className="cb-nav-links" href="#security">02 Security</a>
            <a className="cb-nav-links" href="#pricing">03 Pricing</a>
            <a className="cb-login" href="/sign-in">Log in</a>
            <a className="cb-demo" href="/book-demo">Book a demo</a>
          </nav>
        </header>
        <div className="cb-hero-grid">
          <div>
            <h1>
              Your back office<span className="comma">,</span>
              <br />
              on <span className="accent">autopilot</span>
              <span className="cb-caret">_</span>
            </h1>
            <p className="cb-lead">
              An AI agent that chases, checks and files every mobilisation document, then sends the pack. 24/7, 365 days a year. Our server is based in Sydney, Australia.
            </p>
            <div className="cb-email">
              <label htmlFor="heroEmail" className="sr-only" style={{ position: "absolute", left: -9999 }}>
                Work email
              </label>
              <input id="heroEmail" type="email" placeholder="Your work email" autoComplete="email" />
              <a className="cb-trial" href="/start-trial">Start 7-day trial →</a>
            </div>
            <p className="cb-fine">CARD REQUIRED · NO CHARGE UNTIL DAY 8 · CANCEL ANYTIME</p>
          </div>
          <HeroVisual />
        </div>
        <div className="cb-partners">
          <span className="cb-partners-label">OFFICIAL PARTNERS</span>
          <div className="cb-marquee-mask">
            <div className="cb-marquee" role="list" aria-label="Official partners">
              {[...PARTNERS, ...PARTNERS].map((partner, index) => (
                <span role="listitem" key={`${partner.name}-${index}`}>
                  <Wordmark name={partner.name} />
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="cb-section" id="why">
        <div className="cb-wrap">
          <p className="cb-kicker">01 // Why COBBA BOT</p>
          <h2 className="cb-h2">
            Built to never be <span className="accent">off</span> the clock
          </h2>
          <p className="cb-intro">
            Unlike normal software, where people still do the work, COBBA BOT automates the back office and turns efficiency into outcomes.
          </p>
          <div className="cb-why-grid">
            {WHY.map(([n, title, body]) => (
              <article className="cb-cell" key={n}>
                <span>{n}</span>
                <h3>{title}</h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="cb-section cb-paper" id="how">
        <div className="cb-wrap">
          <p className="cb-kicker">02 // How it works</p>
          <h2 className="cb-h2">
            One mobilisation, <span className="accent">start to finish</span>
          </h2>
          <div style={{ marginTop: 56 }}>
            <article className="cb-step">
              <span className="cb-step-no">01</span>
              <div>
                <h3>It starts with a <span className="accent">candidate</span></h3>
                <p>Name, mobile, role, start date, client checklist. That is the last thing you type.</p>
              </div>
              <div className="cb-mock">
                <span className="cb-mock-label">NEW CANDIDATE</span>
                <div className="cb-fields">
                  <div className="cb-field"><span>First name</span>Jake</div>
                  <div className="cb-field"><span>Last name</span>Morrison</div>
                  <div className="cb-field"><span>Position</span>Loader operator</div>
                  <div className="cb-field"><span>Start date</span>Mon 4 Jan</div>
                </div>
                <div className="cb-field-hot"><span>Client checklist · 27 items</span>[CLIENT] · [SITE] · Loader operator ▾</div>
              </div>
            </article>
            <article className="cb-step">
              <span className="cb-step-no">02</span>
              <div>
                <h3>It <span className="accent">chases</span>, so you don&apos;t</h3>
                <p>By text and email, 7am to 7pm, until it has everything. Three nudges with no reply and it tells you.</p>
              </div>
              <div className="cb-mock" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <span className="cb-mock-label">SMS · 07:02</span>
                <div className="cb-bubble-in">G&apos;day Jake, COBBA BOT here. Congrats on the loader role! Tap the link and snap your licence and tickets. Takes 4 minutes.</div>
                <div className="cb-bubble-out">Legend, doing it now 👍</div>
                <span className="cb-mock-label" style={{ alignSelf: "flex-end" }}>REPLIED IN 3 MIN</span>
              </div>
            </article>
            <article className="cb-step">
              <span className="cb-step-no">03</span>
              <div>
                <h3>Every document <span className="accent">checked</span></h3>
                <p>Class, expiry, name match, unit codes, front and back. Cropped, saved as a PDF and named.</p>
              </div>
              <div className="cb-mock">
                <span className="cb-mock-label">DRIVER LICENCE · CHECKED IN 0.6s</span>
                <div style={{ marginTop: 12 }}>
                  <div className="cb-row"><span>Class</span><b>HC ✓</b></div>
                  <div className="cb-row"><span>Expiry</span><b>01/05/2027 ✓</b></div>
                  <div className="cb-row"><span>Name matches profile</span><b>✓</b></div>
                  <div className="cb-row"><span>Saved as</span><b style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 12 }}>JMorrison_14_Drivers-Licence.pdf</b></div>
                </div>
              </div>
            </article>
            <article className="cb-step">
              <span className="cb-step-no">04</span>
              <div>
                <h3>Booked, referenced, <span className="accent">pre-filled</span></h3>
                <p>Medicals and D&amp;A with Knight Health, Redimed or Sonic. Always two references. Site forms filled from the profile.</p>
              </div>
              <div className="cb-mock">
                <span className="cb-mock-label">BOOKED · REFERENCES · FORMS</span>
                <div style={{ marginTop: 12 }}>
                  <div className="cb-row"><span>Medical + LAB D&amp;A</span><b>Redimed · Fri 8:30</b></div>
                  <div className="cb-row"><span>Reference 1</span><b>Returned · 4 min</b></div>
                  <div className="cb-row"><span>Reference 2</span><b className="blue">Link opened</b></div>
                  <div className="cb-row"><span>Site access form</span><b>Pre-filled · signed</b></div>
                  <div className="cb-row"><span>NPC consent</span><b className="amber">Wet sign · walked through</b></div>
                </div>
              </div>
            </article>
            <article className="cb-step">
              <span className="cb-step-no">05</span>
              <div>
                <h3>Deadlines <span className="accent">watched</span></h3>
                <p>Medicals within 28 days, police checks within 3 months, DoT within 30 days, against the start date.</p>
              </div>
              <div className="cb-mock">
                <span className="cb-mock-label">DEADLINES · AGAINST START MON 4 JAN</span>
                <div style={{ position: "relative", height: 110, marginTop: 18 }}>
                  <div style={{ position: "absolute", left: 0, right: 0, top: 40, height: 1, background: "#D4D1CA" }} />
                  <div style={{ position: "absolute", right: 0, top: 24, fontFamily: "ui-monospace, Menlo, monospace", fontSize: 10 }}>START ▼</div>
                  <div style={{ position: "absolute", left: "8%", top: 34, width: 12, height: 12, borderRadius: 6, background: "#F26B1D", boxShadow: "0 0 14px #F26B1D" }} />
                  <div style={{ position: "absolute", left: "4%", top: 58, fontSize: 12, width: 130 }}>DoT check<br /><span style={{ color: "#6B6B6B" }}>valid 30 days</span></div>
                  <div style={{ position: "absolute", left: "40%", top: 34, width: 12, height: 12, borderRadius: 6, background: "#F26B1D", boxShadow: "0 0 14px #F26B1D" }} />
                  <div style={{ position: "absolute", left: "36%", top: 58, fontSize: 12, width: 130 }}>Medical + D&amp;A<br /><span style={{ color: "#6B6B6B" }}>within 28 days</span></div>
                  <div style={{ position: "absolute", left: "72%", top: 34, width: 12, height: 12, borderRadius: 6, background: "#FF5A4E", boxShadow: "0 0 14px #FF5A4E" }} />
                  <div style={{ position: "absolute", left: "68%", top: 58, fontSize: 12, width: 130 }}>New NPC<br /><span style={{ color: "#6B6B6B" }}>last one over 3 months</span></div>
                </div>
              </div>
            </article>
            <article className="cb-step">
              <span className="cb-step-no">06</span>
              <div>
                <h3>The Mobe Pack, <span className="accent">sent</span></h3>
                <p>At 100% COBBA BOT zips every file and emails the client. No one presses send.</p>
              </div>
              <div className="cb-mock" style={{ display: "flex", gap: 16, alignItems: "center" }}>
                <div style={{ width: 58, height: 66, borderRadius: 10, background: "linear-gradient(160deg, #F26B1D, #FFB68A)", display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 8, fontFamily: "ui-monospace, Menlo, monospace", fontSize: 10, fontWeight: 700, color: "#050505", boxShadow: "0 0 40px rgba(242,107,29,.45)" }}>ZIP</div>
                <div>
                  <b style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 13 }}>JMorrison_MobePack.zip</b>
                  <br />
                  <span style={{ fontSize: 13, color: "#4A4A4A" }}>21 files · named and in order · sent to the client&apos;s mob team · 11:12:57</span>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="cb-section" id="maths">
        <div className="cb-wrap">
          <p className="cb-kicker">03 // The maths</p>
          <h2 className="cb-h2">
            An employee works 38 hours. COBBA BOT works <span className="accent">168</span>.
          </h2>
          <div className="cb-stats">
            <article className="cb-stat">
              <strong>442<span>%</span></strong>
              <p>Of a full-timer&apos;s hours. COBBA BOT covers all 168 hours in the week.</p>
            </article>
            <article className="cb-stat">
              <strong>77<span>%</span></strong>
              <p>Of the week has no human cover. That&apos;s 130 hours a full-timer doesn&apos;t work.</p>
            </article>
            <article className="cb-stat">
              <strong>$2.05<span>/hr</span></strong>
              <p>Per hour of cover on Bronze, against $54 to $65 an hour for a person.</p>
            </article>
          </div>
          <p className="cb-note">BASED ON A FULL-TIME PERTH EMPLOYEE AT ABOUT $107K–$129K A YEAR ALL IN (SALARY, SUPER, WORKERS COMP, PAYROLL TAX)</p>
          <Calculator />
          <div className="cb-table">
            <header>
              <span style={{ color: "rgba(255,255,255,.6)" }}>SIDE BY SIDE</span>
              <span style={{ color: "#F26B1D", fontWeight: 700 }}>WITH COBBA BOT</span>
              <span style={{ color: "rgba(255,255,255,.6)" }}>DOING IT BY HAND</span>
            </header>
            {COMPARE.map(([label, yes, no]) => (
              <div key={label}>
                <span style={{ color: "rgba(255,255,255,.74)" }}>{label}</span>
                <span style={{ color: "#fff", fontWeight: 600 }}><span style={{ color: "#F26B1D", marginRight: 8 }}>✓</span>{yes}</span>
                <span style={{ color: "rgba(255,255,255,.5)" }}><span style={{ marginRight: 8 }}>✕</span>{no}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="cb-section" id="founding">
        <div className="cb-wrap cb-founding">
          <div>
            <p className="cb-kicker">04 // Founding customers</p>
            <h2 className="cb-h2">Be one of our <span className="accent">first ten</span></h2>
            <p className="cb-intro">COBBA BOT has been running mobilisations on a live 24/7 roster since November. Now we&apos;re opening it to ten founding customers.</p>
            <ul style={{ margin: "28px 0 0", padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 12 }}>
              <li><span style={{ color: "#F26B1D", marginRight: 10 }}>✓</span>Founding price locked in for 12 months</li>
              <li><span style={{ color: "#F26B1D", marginRight: 10 }}>✓</span>Your checklists set up for you, free</li>
              <li><span style={{ color: "#F26B1D", marginRight: 10 }}>✓</span>A direct line to the people who built it</li>
            </ul>
            <a className="cb-trial" href="/book-demo" style={{ display: "inline-block", marginTop: 32 }}>Apply for a founding spot →</a>
          </div>
          <a className="cb-play" href="/book-demo" aria-label="Watch the 60-second demo">
            <div className="cb-grid" aria-hidden="true" style={{ opacity: 0.4 }} />
            <i>▶</i>
            <span style={{ position: "absolute", left: 24, bottom: 22, fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11, letterSpacing: "0.16em", color: "rgba(255,255,255,.74)" }}>
              WATCH COBBA BOT RUN A MOBE · 60 SEC
            </span>
          </a>
        </div>
      </section>

      <section className="cb-section" id="research">
        <div className="cb-wrap">
          <p className="cb-kicker">05 // The research</p>
          <h2 className="cb-h2">The admin is <span className="accent">automatable</span>. The numbers agree.</h2>
          <div className="cb-research">
            {RESEARCH.map(([stat, body, href, source]) => (
              <article key={stat}>
                <strong>{stat}</strong>
                <p style={{ margin: "10px 0 14px", fontSize: 15, lineHeight: 1.55, color: "rgba(255,255,255,.74)" }}>{body}</p>
                <a href={href} target="_blank" rel="noreferrer">{source}</a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="cb-section" id="security">
        <div className="cb-wrap">
          <p className="cb-kicker">06 // Security and integrations</p>
          <div className="cb-secure-head">
            <h2 className="cb-h2">Your data stays in <span className="accent">Australia</span>.</h2>
            <p className="cb-intro" style={{ margin: 0 }}>
              Candidate records are some of the most sensitive data you hold. COBBA BOT treats them that way: hosted in Australia, encrypted, locked behind two-factor sign-in and logged at every step.
            </p>
          </div>
          <div className="cb-secure-grid">
            {[
              ["Sovereign Australian hosting", "Stored and processed on servers in Sydney. Your data never leaves Australia."],
              ["Encrypted at every step", "AES-256 at rest and TLS in transit. Documents never sit in inboxes or on desktops."],
              ["Full audit trail", "Every message, check, download and change is time-stamped and exportable for audits."],
              ["Secure 2FA logins", "Two-factor sign-in on every customer account. No shared passwords, no exceptions."],
              ["Privacy by design", "Built around the Australian Privacy Principles, with retention and deletion rules you control."],
              ["Least-privilege access", "Role-based, per-client permissions with instant revoke. Pause the bot at any time."],
            ].map(([title, body]) => (
              <article key={title}>
                <span className="cb-icon" aria-hidden="true">◆</span>
                <div>
                  <b>{title}</b>
                  <p style={{ margin: "6px 0 0", fontSize: 14, lineHeight: 1.55, color: "rgba(255,255,255,.74)" }}>{body}</p>
                </div>
              </article>
            ))}
          </div>
          <div className="cb-chips">
            {["AUSTRALIAN-HOSTED", "AES-256 ENCRYPTED", "2FA ON EVERY ACCOUNT", "FULL AUDIT LOG", "PRIVACY BY DESIGN"].map((chip) => (
              <span key={chip}>{chip}</span>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 72 }}>
            <span style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11, letterSpacing: "0.2em", color: "#F26B1D" }}>WORKS WITH</span>
            <span style={{ flex: 1, height: 1, background: "rgba(255,255,255,.1)" }} />
          </div>
          <div className="cb-logos">
            {PARTNERS.map((partner) => (
              <div key={partner.name}>
                <Wordmark name={partner.name} />
                <span style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(255,255,255,.6)" }}>{partner.use}</span>
              </div>
            ))}
            <div>
              <span style={{ fontFamily: "var(--font-space), Space Grotesk, sans-serif", fontSize: 18 }}>+ Many more coming</span>
              <span style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 10, letterSpacing: "0.14em", color: "rgba(255,255,255,.6)" }}>VEVO · DoT · JobAdder · more</span>
            </div>
          </div>
        </div>
      </section>

      <section className="cb-section cb-paper" id="pricing">
        <div className="cb-wrap">
          <p className="cb-kicker">07 // Pricing</p>
          <h2 className="cb-h2">About a sixth of <span className="accent">one</span> employee</h2>
          <div className="cb-prices">
            <article className="cb-price">
              <span className="cb-mock-label">BRONZE</span>
              <div className="amount">$1,490<span> /month</span></div>
              <b>1–15 active mobes</b>
              <p style={{ color: "#4A4A4A" }}>Replaces up to 1 person. Est. saving vs hiring 83–86%.</p>
              <ul>
                {["Live tracker and portal", "Chasing by SMS and email", "E-sign", "Expiry alerts", "Daily red list", "Packs typically out within 24 hours"].map((item) => (
                  <li key={item}><span style={{ color: "#F26B1D" }}>✓ </span>{item}</li>
                ))}
              </ul>
              <a href="/start-trial" style={{ marginTop: "auto", paddingTop: 26 }}><span className="cb-price-btn" style={{ display: "block", textAlign: "center", fontWeight: 700, padding: 14, borderRadius: 999, border: "1px solid #CFCBC2" }}>Start 7-day trial</span></a>
            </article>
            <article className="cb-price hot">
              <span className="cb-mock-label" style={{ color: "#F26B1D" }}>SILVER · MOST POPULAR</span>
              <div className="amount">$2,990<span> /month</span></div>
              <b>16–49 active mobes</b>
              <p style={{ color: "#4A4A4A" }}>Replaces up to 2 people. Est. saving vs hiring 83–86%.</p>
              <ul>
                {["Everything in Bronze", "24/7 triggers", "Full pack builds", "JobAdder filing", "Reference checks"].map((item) => (
                  <li key={item}><span style={{ color: "#F26B1D" }}>✓ </span>{item}</li>
                ))}
              </ul>
              <a href="/start-trial" style={{ marginTop: "auto", paddingTop: 26 }}><span style={{ display: "block", textAlign: "center", fontWeight: 700, padding: 14, borderRadius: 999, background: "#F26B1D", color: "#050505" }}>Start 7-day trial</span></a>
            </article>
            <article className="cb-price">
              <span className="cb-mock-label">GOLD</span>
              <div className="amount">$4,990<span> /month</span></div>
              <b>50+ active mobes</b>
              <p style={{ color: "#4A4A4A" }}>Replaces up to 3 people. Est. saving vs hiring 81–85%.</p>
              <ul>
                {["Everything in Silver", "Client portal", "Custom per-site packs", "Inbox monitoring", "Priority support"].map((item) => (
                  <li key={item}><span style={{ color: "#F26B1D" }}>✓ </span>{item}</li>
                ))}
              </ul>
              <a href="/start-trial" style={{ marginTop: "auto", paddingTop: 26 }}><span style={{ display: "block", textAlign: "center", fontWeight: 700, padding: 14, borderRadius: 999, border: "1px solid #CFCBC2" }}>Start 7-day trial</span></a>
            </article>
          </div>
          <p style={{ margin: "28px 0 0", textAlign: "center", fontSize: 13, lineHeight: 1.6, color: "#6B6B6B" }}>
            AUD ex GST, monthly. Savings are estimates against a full-time Perth employee at about $107k to $129k a year all in. A year of Bronze or Silver costs about 61 days of that. 7-day free trial on every plan: card needed to start, no charge until day 8, cancel anytime.
          </p>
        </div>
      </section>

      <section className="cb-cta" id="start">
        <div className="cb-grid" aria-hidden="true" style={{ opacity: 0.3 }} />
        <div className="cb-wrap" style={{ position: "relative" }}>
          <p className="cb-kicker" style={{ fontSize: 12, letterSpacing: "0.2em" }}><span className="pulse">●</span> READY WHEN YOU ARE</p>
          <h2 className="cb-h2 cb-cta-title" style={{ margin: "0 auto" }}>
            Put COBBA BOT on your <span className="accent">next mobe</span>
          </h2>
          <div style={{ display: "flex", justifyContent: "center", gap: 14, marginTop: 48, flexWrap: "wrap" }}>
            <a className="cb-trial" href="/start-trial" style={{ fontSize: 16, padding: "18px 28px" }}>Start 7-day trial →</a>
            <a href="/book-demo" style={{ color: "#fff", fontSize: 16, padding: "17px 26px", borderRadius: 999, border: "1px solid rgba(255,255,255,.25)" }}>Book a demo</a>
          </div>
        </div>
      </section>

      <footer className="cb-footer">
        <div className="cb-footer-grid">
          <div>
            <LogoLockup size={38} />
            <p style={{ margin: "26px 0 0", fontFamily: "var(--font-space), Space Grotesk, sans-serif", fontSize: 30, lineHeight: 1.05, letterSpacing: "-0.03em" }}>
              Your back office,<br />on <span className="accent">autopilot</span>.
            </p>
            <p style={{ margin: "14px 0 0", maxWidth: 340, fontSize: 15, lineHeight: 1.6, color: "rgba(255,255,255,.66)" }}>
              AI that chases, checks and files every mobilisation document, around the clock. Built for labour hire and mining.
            </p>
            <p style={{ margin: "12px 0 0", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11, letterSpacing: "0.14em", color: "#F26B1D" }}>MADE IN PERTH · SERVER IN SYDNEY</p>
          </div>
          <nav aria-label="Product">
            <h3>Product</h3>
            <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 12 }}>
              <li><a href="#how">How it works</a></li>
              <li><a href="#pricing">Pricing</a></li>
              <li><a href="#security">Security</a></li>
              <li><a href="/book-demo">Book a demo</a></li>
            </ul>
          </nav>
          <nav aria-label="Company">
            <h3>Company</h3>
            <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 12 }}>
              <li><a href="/book-demo">About</a></li>
              <li><a href="/book-demo">Contact</a></li>
              <li><a href="/sign-in">Log in</a></li>
            </ul>
          </nav>
          <div>
            <h3>Contact</h3>
            <a href="tel:+61864005344" style={{ display: "block", fontSize: 16, fontWeight: 600 }}>08 6400 5344</a>
            <a href="mailto:hello@cobbabot.com.au" style={{ display: "block", marginTop: 8 }}>hello@cobbabot.com.au</a>
            <address style={{ marginTop: 8, fontStyle: "normal", lineHeight: 1.5, color: "rgba(255,255,255,.72)" }}>
              15/63 Knutsford Avenue, Rivervale WA 6103
            </address>
          </div>
        </div>
        <div style={{ borderTop: "1px solid rgba(255,255,255,.1)" }}>
          <div className="cb-wrap" style={{ paddingTop: 22, paddingBottom: 22, display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "space-between", fontSize: 13, color: "rgba(255,255,255,.6)" }}>
            <span>© 2026 COBBA BOT · ABN 77 681 284 211</span>
            <span>Privacy · Terms · Security</span>
          </div>
        </div>
      </footer>
      <CornerBot />
    </div>
  );
}
