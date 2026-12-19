"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/lib/auth/actions";

const ROLE: Record<string, string> = { owner: "Admin", admin: "Admin", staff: "Consultant", candidate: "Candidate" };

export function PhoneBar({
  name,
  logo,
  user,
  role,
  needs,
  working,
}: {
  name: string;
  logo: boolean;
  user: string;
  role: string;
  needs: number;
  working: number;
}) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "CB";
  const on = (href: string) => {
    if (href === "/app") return path === "/app";
    if (href === "/app/setup") return path.startsWith("/app/setup") && !path.startsWith("/app/setup/business");
    return path.startsWith(href);
  };
  return (
    <>
      <nav className="phone-bar" aria-label="Portal">
        <Link className={on("/app") ? "on" : ""} href="/app"><span aria-hidden="true">⌂</span>Home</Link>
        <Link className={on("/app/setup") ? "on" : ""} href="/app/setup"><span aria-hidden="true">☰</span>Templates</Link>
        <Link className="plus-wrap" href="/app/people" aria-label="New hire"><span className="plus">+</span>New hire</Link>
        <Link className={on("/app/candidates") ? "on" : ""} href="/app/candidates"><span aria-hidden="true">☺</span>Candidates</Link>
        <button type="button" onClick={() => setOpen((value) => !value)}><span aria-hidden="true">•••</span>More</button>
      </nav>
      {open ? (
        <div className="more-sheet" role="dialog" aria-label="More">
          <div className="portal-brand">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src="/api/brand/logo" alt="" />
            ) : (
              <span className="portal-logo">{initials}</span>
            )}
            <div>
              <strong>{name}</strong>
              <span>{user} · {ROLE[role] ?? "Team"}</span>
            </div>
          </div>
          <Link href="/app/candidates" onClick={() => setOpen(false)}>Candidates {needs > 0 ? <span className="more-count">{needs}</span> : null}</Link>
          <Link href="/app/setup" onClick={() => setOpen(false)}>Templates</Link>
          <Link href="/app/setup/business" onClick={() => setOpen(false)}>Company settings</Link>
          <Link href="/app/team" onClick={() => setOpen(false)}>Team</Link>
          <Link href="/app/billing" onClick={() => setOpen(false)}>Billing</Link>
          <form action={signOut}>
            <button type="submit">Log out</button>
          </form>
          <p className="portal-status"><b>Cobba Bot online</b>{working > 0 ? `Working on ${working} mobe${working === 1 ? "" : "s"} right now` : "Nothing running right now"}{needs > 0 ? ` · ${needs} need you` : ""}</p>
          <p className="portal-powered">Powered by Cobba Bot</p>
        </div>
      ) : null}
    </>
  );
}
