"use client";

import { useActionState } from "react";
import { enrollMfa, verifyMfa, type MfaState } from "@/lib/auth/actions";

export function MfaPanel({ factorId }: { factorId: string | null }) {
  const [enrolled, enrollAction, enrolling] = useActionState(enrollMfa, null as MfaState);
  const [verified, verifyAction, verifying] = useActionState(verifyMfa, null as MfaState);
  const activeFactor = enrolled?.factorId || factorId;

  return (
    <div className="desk-grid">
      {factorId ? (
        <form className="desk-form" action={verifyAction}>
          <h2>Enter the code</h2>
          <p>Open your authenticator app and type the 6 digit code.</p>
          <input type="hidden" name="factorId" value={factorId} />
          <label htmlFor="existing-code">6 digit code</label>
          <input id="existing-code" name="code" inputMode="numeric" autoComplete="one-time-code" required />
          {verified?.message ? <p className="form-note">{verified.message}</p> : null}
          <button className="desk-button" type="submit" disabled={verifying}>
            {verifying ? "Checking…" : "Continue"}
          </button>
        </form>
      ) : (
        <form className="desk-form" action={enrollAction}>
          <h2>Set up an authenticator</h2>
          <p>Optional. The workspace already opens with your email and password. Add an authenticator if you want a second step.</p>
          {enrolled?.message ? <p className="form-note">{enrolled.message}</p> : null}
          <button className="desk-button" type="submit" disabled={enrolling}>
            {enrolling ? "Starting…" : "Create a setup key"}
          </button>
        </form>
      )}
      {enrolled?.qr ? (
        <form className="desk-form" action={verifyAction}>
          {/* The setup code is a one-off data URL from the authenticator enrollment. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={enrolled.qr} alt="Authenticator setup code" width={180} height={180} />
          <p>If the code does not scan, type this key into the app: {enrolled.secret}</p>
          <input type="hidden" name="factorId" value={activeFactor ?? ""} />
          <label htmlFor="new-code">6 digit code</label>
          <input id="new-code" name="code" inputMode="numeric" autoComplete="one-time-code" required />
          {verified?.message ? <p className="form-note">{verified.message}</p> : null}
          <button className="desk-button" type="submit" disabled={verifying}>
            {verifying ? "Checking…" : "Confirm code"}
          </button>
        </form>
      ) : null}
    </div>
  );
}
