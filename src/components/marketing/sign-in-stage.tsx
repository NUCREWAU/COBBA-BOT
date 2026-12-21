"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { SignInShell } from "@/components/marketing/sign-in-chrome";
import { requestPasswordReset, requestSmsCode, sendMagicLink, signInStaff, verifySmsCode } from "@/lib/auth/actions";

type Mode = "login" | "inbox" | "magic" | "sms";

export function SignInStage({ notice = "", start = "login", next = "" }: { notice?: string; start?: Mode; next?: string }) {
  const [mode, setMode] = useState<Mode>(start);
  const [email, setEmail] = useState("");
  return (
    <SignInShell>
        {mode === "inbox" ? (
          <Inbox email={email} again={() => setMode("login")} />
        ) : (
          <div className="signin-card">
            <h2>{mode === "magic" ? "Email me a link" : mode === "sms" ? "Text me a code" : "Log in"}</h2>
            <p>Welcome back to your Cobba portal.</p>
            {notice ? <p>{notice}</p> : null}
            {mode === "login" ? <Password email={email} setEmail={setEmail} forgot={() => setMode("inbox")} next={next} /> : null}
            {mode === "magic" ? <Magic email={email} setEmail={setEmail} /> : null}
            {mode === "sms" ? <Sms next={next} /> : null}
            {mode === "login" ? (
              <>
                <div className="signin-or"><span /><em>or</em><span /></div>
                <div className="signin-alt">
                  <button className="btn-ghost" type="button" onClick={() => setMode("magic")}>Email me a link</button>
                  <button className="btn-ghost" type="button" onClick={() => setMode("sms")}>Text me a code</button>
                </div>
              </>
            ) : (
              <button className="btn-ghost" type="button" onClick={() => setMode("login")}>‹ Back to log in</button>
            )}
            <p className="signin-note">Protected with 2FA</p>
          </div>
        )}
        <p className="signin-join">
          New to Cobba? <Link href="/">Join the waitlist</Link>
        </p>
    </SignInShell>
  );
}

function Password({ email, setEmail, forgot, next = "" }: { email: string; setEmail: (value: string) => void; forgot: () => void; next?: string }) {
  const [state, action, pending] = useActionState(signInStaff, null);
  const [resetState, reset, resetting] = useActionState(requestPasswordReset, null);
  useEffect(() => {
    if (resetState?.message === "sent") forgot();
  }, [resetState, forgot]);
  return (
    <>
      <form action={action}>
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <label htmlFor="email">Work email</label>
        <input id="email" name="email" type="email" required maxLength={200} autoComplete="username" placeholder="you@company.com.au" value={email} onChange={(event) => setEmail(event.target.value)} />
        <div className="signin-row">
          <label htmlFor="password">Password</label>
          <button type="submit" form="reset-form" disabled={resetting || !email}>Forgot password?</button>
        </div>
        <input id="password" name="password" type="password" required minLength={10} maxLength={200} autoComplete="current-password" placeholder="Your password" />
        <label className="signin-keep">
          <input type="checkbox" />
          Keep me logged in on this device
        </label>
        {state?.message ? <p>{state.message}</p> : null}
        <button className="btn" type="submit" disabled={pending}>{pending ? "Please wait" : "Log in →"}</button>
      </form>
      <form id="reset-form" action={reset}>
        <input type="hidden" name="email" value={email} />
      </form>
    </>
  );
}

function Magic({ email, setEmail }: { email: string; setEmail: (value: string) => void }) {
  const [state, action, pending] = useActionState(sendMagicLink, null);
  return (
    <form action={action}>
      <label htmlFor="magic">Work email</label>
      <input id="magic" name="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
      {state?.message ? <p>{state.message}</p> : null}
      <button className="btn" type="submit" disabled={pending}>{pending ? "Please wait" : "Email me a link"}</button>
    </form>
  );
}

function Sms({ next = "" }: { next?: string }) {
  const [phone, setPhone] = useState("");
  const [asked, ask, asking] = useActionState(requestSmsCode, null);
  const [checked, check, checking] = useActionState(verifySmsCode, null);
  return (
    <>
      <form action={ask}>
        <label htmlFor="phone">Mobile</label>
        <input id="phone" name="phone" type="tel" required minLength={8} maxLength={40} value={phone} onChange={(event) => setPhone(event.target.value)} />
        {asked?.message ? <p>{asked.message}</p> : null}
        <button className="btn" type="submit" disabled={asking}>{asking ? "Please wait" : "Text me a code"}</button>
      </form>
      <form action={check}>
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <label htmlFor="code">6 digit code</label>
        <input id="code" name="code" inputMode="numeric" pattern="\d{6}" maxLength={6} />
        <input name="phone" type="hidden" value={phone} />
        {checked?.message ? <p>{checked.message}</p> : null}
        <button className="btn-ghost" type="submit" disabled={checking}>Check the code</button>
      </form>
    </>
  );
}

function Inbox({ email, again }: { email: string; again: () => void }) {
  const [state, action, pending] = useActionState(requestPasswordReset, null);
  return (
    <div className="signin-card">
      <p className="lean-kicker">Reset password</p>
      <h2>Check your <span>inbox.</span></h2>
      <p>If {email || "that address"} has an account, a reset link is on its way. It expires after a short time.</p>
      {state?.message && state.message !== "sent" ? <p>{state.message}</p> : null}
      <form action={action}>
        <input type="hidden" name="email" value={email} />
        <button className="btn" type="submit" disabled={pending}>{pending ? "Please wait" : "Send it again"}</button>
      </form>
      <button className="btn-ghost" type="button" onClick={again}>‹ Back to log in</button>
    </div>
  );
}
