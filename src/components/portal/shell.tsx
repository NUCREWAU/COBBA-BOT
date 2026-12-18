import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/lib/auth/actions";
import { AssistantDock } from "./assistant";
import { PhoneBar } from "./phone-bar";

const LINKS = [
  { href: "/app", label: "Dashboard", icon: "grid" },
  { href: "/app/people", label: "New hire", icon: "person" },
  { href: "/app/candidates", label: "Candidates", icon: "people" },
  { href: "/app/setup", label: "Templates", icon: "list" },
  { href: "/app/setup/business", label: "Company settings", icon: "spark" },
];

function titleFor(path: string) {
  if (path.startsWith("/app/people")) return "New hire";
  if (path.startsWith("/app/setup/business")) return "Company settings";
  if (path.startsWith("/app/setup")) return "Templates";
  if (path.startsWith("/app/candidates")) return "Candidates";
  if (path.startsWith("/app/team")) return "Team";
  if (path.startsWith("/app/billing")) return "Billing";
  if (path.startsWith("/app/mobilisation") || path.startsWith("/app/onboarding")) return "Profile";
  return "Mobilisations";
}

function on(path: string, href: string) {
  if (href === "/app") return path === "/app" || path.startsWith("/app/mobilisation");
  if (href === "/app/setup") return path === "/app/setup" || (path.startsWith("/app/setup/") && !path.startsWith("/app/setup/business"));
  return path === href || path.startsWith(`${href}/`);
}

function Icon({ name }: { name: string }) {
  const common = { width: 16, height: 16, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.4 };
  if (name === "person") return <svg {...common}><circle cx="8" cy="5" r="2.2" /><path d="M3.5 13c.7-2.2 2.3-3.2 4.5-3.2S12 10.8 12.5 13" /></svg>;
  if (name === "people") return <svg {...common}><circle cx="6" cy="5.5" r="2" /><circle cx="11" cy="6" r="1.6" /><path d="M2.8 12.5c.5-1.8 1.8-2.7 3.4-2.7s2.8.9 3.3 2.7M9.2 9.8c1.2 0 2.3.6 2.8 2.2" /></svg>;
  if (name === "list") return <svg {...common}><path d="M3 4.5h10M3 8h10M3 11.5h10" /></svg>;
  if (name === "spark") return <svg {...common}><path d="M8 2.2l1.2 3.4L12.6 7 9.2 8.2 8 11.8 6.8 8.2 3.4 7l3.4-1.4L8 2.2z" /></svg>;
  return <svg {...common}><rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" /><rect x="9" y="2.5" width="4.5" height="4.5" rx="1" /><rect x="2.5" y="9" width="4.5" height="4.5" rx="1" /><rect x="9" y="9" width="4.5" height="4.5" rx="1" /></svg>;
}

export function PortalShell({
  name,
  logo,
  accent,
  user,
  role,
  needs,
  working,
  path,
  candidateOpen,
  at,
  children,
}: {
  name: string;
  logo: boolean;
  accent: string;
  user: string;
  role: string;
  needs: number;
  working: number;
  path: string;
  candidateOpen: boolean;
  at: string;
  children: ReactNode;
}) {
  const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "CB";
  const userMark = user.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "You";
  return (
    <div className={`portal ${path === "/app" ? "portal-lock" : ""} ${candidateOpen ? "has-candidate" : ""}`} style={{ ["--accent" as string]: accent }}>
      <aside className="portal-side">
        <Link className="portal-brand" href="/app/setup/business">
          {logo ? (
            // Tenant logo, served from this workspace.
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/api/brand/logo" alt="" />
          ) : (
            <span className="portal-logo">{initials}</span>
          )}
          <span>
            <strong>{name}</strong>
            <span>Your logo, your portal</span>
          </span>
        </Link>
        <nav className="portal-nav" aria-label="Portal">
          {LINKS.map((link) => (
            <Link key={link.href} className={on(path, link.href) ? "on" : ""} href={link.href}>
              <Icon name={link.icon} />
              {link.label}
              {link.href === "/app" && needs > 0 ? <span className="badge">{needs}</span> : null}
            </Link>
          ))}
        </nav>
        <div className="portal-status">
          <b><span className="pulse">●</span> Cobba Bot online</b>
          {working > 0 ? `Working on ${working} mobilisation${working === 1 ? "" : "s"} now` : "Nothing running right now"}
        </div>
        <form action={signOut}>
          <button className="portal-logout" type="submit">Log out</button>
        </form>
        <p className="portal-powered">Powered by Cobba Bot</p>
      </aside>
      <div className="portal-main">
        <header className="portal-top">
          <div className="beam" />
          <div className="phone-head">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="phone-logo" src="/api/brand/logo" alt="" />
            ) : (
              <span className="portal-logo">{initials}</span>
            )}
          </div>
          <h1>{titleFor(path)}</h1>
          {path === "/app" ? <p className="live-slot kicker"><span className="pulse">●</span> Live · updated {at} AWST</p> : <span className="spacer" />}
          {path === "/app" ? <Link className="btn desk-only" href="/app/people">+ New hire</Link> : null}
          {path.startsWith("/app/setup") && !path.includes("business") ? <Link className="btn desk-only" href="/app/setup?new=1">+ New template</Link> : null}
          <form action="/app" method="get">
            <input className="portal-search" name="q" placeholder="Search candidates" aria-label="Search candidates" />
          </form>
          <span className="avatar" title={user}>{userMark}</span>
        </header>
        <div className="portal-body">{children}</div>
      </div>
      <AssistantDock staff={role !== "candidate"} />
      <PhoneBar name={name} logo={logo} user={user} role={role} needs={needs} working={working} />
    </div>
  );
}
