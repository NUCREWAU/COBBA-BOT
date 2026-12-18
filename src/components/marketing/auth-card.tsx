"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { LogoLockup } from "@/components/brand/logo";
import {
  requestSmsCode,
  sendMagicLink,
  signInStaff,
  signUpOwner,
  verifySmsCode,
} from "@/lib/auth/actions";

const SMS_SENT = "If an account matches, a text is on the way.";

export function AuthCard({ start = "login", notice = "" }: { start?: "login" | "new"; notice?: string }) {
  const [tab, setTab] = useState<"login" | "new">(start);
  const [alt, setAlt] = useState(false);
  const [channel, setChannel] = useState<"email" | "sms">("email");

  return (
    <section className="m-auth">
      <div className="m-auth-brand">
        <LogoLockup size={46} />
      </div>
      <h1>Onboarding on autopilot</h1>
      <p className="m-hero-sub" style={{ textAlign: "center" }}>From offer through to mobilised</p>
      {notice ? <p className="form-note" style={{ textAlign: "center" }}>{notice}</p> : null}
      <div className="m-auth-tabs" role="tablist" aria-label="Account">
        <button type="button" role="tab" aria-selected={tab === "login"} className={tab === "login" ? "is-on" : ""} onClick={() => setTab("login")}>Log in</button>
        <button type="button" role="tab" aria-selected={tab === "new"} className={tab === "new" ? "is-on" : ""} onClick={() => setTab("new")}>New user</button>
      </div>
      {tab === "login" ? (
        <>
          <PasswordLogin />
          {alt ? null : (
            <button type="button" className="m-auth-alt" onClick={() => setAlt(true)}>Or sign in with an email link or SMS code</button>
          )}
          {alt ? (
            <>
              <div className="m-auth-switch" role="group" aria-label="Passwordless sign in">
                <button type="button" className={channel === "email" ? "is-on" : ""} onClick={() => setChannel("email")}>Email link</button>
                <button type="button" className={channel === "sms" ? "is-on" : ""} onClick={() => setChannel("sms")}>SMS code</button>
              </div>
              {channel === "email" ? <EmailLink /> : <SmsCode />}
            </>
          ) : null}
        </>
      ) : (
        <NewAccount />
      )}
    </section>
  );
}

function PasswordLogin() {
  const [state, action, pending] = useActionState(signInStaff, null);
  return (
    <form className="m-form" action={action}>
      <label className="m-sr" htmlFor="email">Work email</label>
      <input id="email" name="email" type="email" required maxLength={200} placeholder="Work email" autoComplete="username" />
      <label className="m-sr" htmlFor="password">Password</label>
      <input id="password" name="password" type="password" required minLength={10} maxLength={200} placeholder="Password" autoComplete="current-password" />
      {state?.message ? <p className="form-note">{state.message}</p> : null}
      <button className="m-trial" type="submit" disabled={pending}>{pending ? "Please wait" : "Log in"}</button>
    </form>
  );
}

function EmailLink() {
  const [state, action, pending] = useActionState(sendMagicLink, null);
  return (
    <form className="m-form" action={action}>
      <label className="m-sr" htmlFor="magic-email">Email</label>
      <input id="magic-email" name="email" type="email" required maxLength={200} placeholder="Work email" autoComplete="email" />
      {state?.message ? <p className="form-note">{state.message}</p> : null}
      <button className="m-trial" type="submit" disabled={pending}>{pending ? "Please wait" : "Email me a link"}</button>
    </form>
  );
}

function SmsCode() {
  const [phone, setPhone] = useState("");
  const submitted = useRef("");
  const [requestState, requestAction, requesting] = useActionState(requestSmsCode, null);
  const [verifyState, verifyAction, verifying] = useActionState(verifySmsCode, null);
  const [sentPhone, setSentPhone] = useState<string | null>(null);
  useEffect(() => {
    if (requestState?.message === SMS_SENT && submitted.current) setSentPhone(submitted.current);
  }, [requestState]);
  if (sentPhone) {
    return (
      <form className="m-form" action={verifyAction}>
        <input type="hidden" name="phone" value={sentPhone} />
        <p className="form-note">Enter the 6 digit code sent to {sentPhone}.</p>
        <label className="m-sr" htmlFor="code">6 digit code</label>
        <input id="code" name="code" inputMode="numeric" required minLength={6} maxLength={6} placeholder="6 digit code" autoComplete="one-time-code" />
        {verifyState?.message ? <p className="form-note">{verifyState.message}</p> : null}
        <button className="m-trial" type="submit" disabled={verifying}>{verifying ? "Please wait" : "Use code"}</button>
        <button
          type="button"
          className="m-auth-alt"
          onClick={() => {
            submitted.current = "";
            setSentPhone(null);
            setPhone("");
          }}
        >
          Use a different mobile
        </button>
      </form>
    );
  }
  return (
    <form
      className="m-form"
      action={requestAction}
      onSubmit={() => {
        submitted.current = phone;
      }}
    >
      <label className="m-sr" htmlFor="phone">Mobile</label>
      <input id="phone" name="phone" type="tel" required maxLength={40} placeholder="Mobile" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
      {requestState?.message ? <p className="form-note">{requestState.message}</p> : null}
      <button className="m-trial" type="submit" disabled={requesting}>{requesting ? "Please wait" : "Text me a code"}</button>
    </form>
  );
}

function NewAccount() {
  const [state, action, pending] = useActionState(signUpOwner, null);
  return (
    <form className="m-form" action={action}>
      <label className="m-sr" htmlFor="fullName">Your name</label>
      <input id="fullName" name="fullName" required maxLength={120} placeholder="Your name" autoComplete="name" />
      <label className="m-sr" htmlFor="company">Company name</label>
      <input id="company" name="company" required maxLength={160} placeholder="Company name" autoComplete="organization" />
      <label className="m-sr" htmlFor="new-email">Work email</label>
      <input id="new-email" name="email" type="email" required maxLength={200} placeholder="Work email" autoComplete="email" />
      <label className="m-sr" htmlFor="new-password">Password</label>
      <input id="new-password" name="password" type="password" required minLength={10} maxLength={200} placeholder="Password, at least 10 characters" autoComplete="new-password" />
      {state?.message ? <p className="form-note">{state.message}</p> : null}
      <button className="m-trial" type="submit" disabled={pending}>{pending ? "Please wait" : "Create account"}</button>
    </form>
  );
}
