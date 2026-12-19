"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { LogoLockup } from "@/components/brand/logo";
import { OrbitMark } from "@/components/brand/orbit-mark";
import { updatePassword } from "@/lib/auth/actions";
import { copyrightYear, site } from "@/lib/site";
import { createClient } from "@/lib/supabase/browser";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export function ResetPasswordForm() {
  const [ready, setReady] = useState<"wait" | "yes" | "no">("wait");
  const [state, action, pending] = useActionState(updatePassword, null);
  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setReady("no");
      return;
    }
    const supabase = createClient();
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const access = hash.get("access_token");
    const refresh = hash.get("refresh_token");
    const open = async () => {
      if (code) {
        const exchanged = await supabase.auth.exchangeCodeForSession(code);
        setReady(exchanged.error ? "no" : "yes");
        return;
      }
      if (access && refresh) {
        const session = await supabase.auth.setSession({ access_token: access, refresh_token: refresh });
        setReady(session.error ? "no" : "yes");
        return;
      }
      const user = await supabase.auth.getUser();
      setReady(user.data.user ? "yes" : "no");
    };
    void open();
  }, []);
  return (
    <main className="signin">
      <div className="signin-frame">
      <section className="signin-brand">
        <LogoLockup size={42} />
        <div className="signin-orbit" aria-hidden="true">
          <OrbitMark size={132} />
        </div>
        <h1>Onboarding, end to end. <span>On autopilot.</span></h1>
        <p className="signin-line"><span className="pulse">●</span> MOBILISATION ON AUTOPILOT · HOSTED IN SYDNEY</p>
        <p className="signin-foot">© {copyrightYear} COBBA BOT · ABN {site.abn} · <Link href="/privacy">PRIVACY</Link> · <Link href="/terms">TERMS</Link></p>
      </section>
      <section className="signin-card-wrap">
        <div className="signin-card">
          <p className="lean-kicker">Reset password</p>
          <h2>Choose a new <span>password.</span></h2>
          {ready === "no" ? <p>That link has expired. <Link href="/sign-in">Ask for a new one.</Link></p> : null}
          {ready === "yes" ? (
            <form action={action}>
              <label htmlFor="password">New password</label>
              <input id="password" name="password" type="password" required minLength={10} maxLength={200} autoComplete="new-password" />
              <label htmlFor="confirm">Confirm password</label>
              <input id="confirm" name="confirm" type="password" required minLength={10} maxLength={200} autoComplete="new-password" />
              {state?.message ? <p>{state.message}</p> : null}
              <button className="btn" type="submit" disabled={pending}>{pending ? "Please wait" : "Save password"}</button>
            </form>
          ) : null}
          {ready === "wait" ? <p>Checking the link…</p> : null}
          <p className="signin-note">Your data is stored in Sydney, Australia.</p>
        </div>
      </section>
      </div>
    </main>
  );
}
