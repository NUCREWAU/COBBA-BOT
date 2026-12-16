"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/browser";

export function SignInForm({ configured }: { configured: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  if (!configured) {
    return (
      <div>
        <p style={{ color: "rgba(255,255,255,.72)", lineHeight: 1.6 }}>
          Email and password sign-in is ready for Supabase. This preview has no project connected, so there is no password to check and no second factor.
        </p>
        <Link href="/app/mobilisation" className="cb-trial" style={{ display: "inline-block", marginTop: 18 }}>
          Open the sample board
        </Link>
      </div>
    );
  }

  return (
    <form
      className="paper-form"
      style={{ display: "grid", gap: 12 }}
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        setError("");
        const supabase = createClient();
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        setPending(false);
        if (signInError) {
          setError(signInError.message);
          return;
        }
        router.push(params.get("next") || "/app/mobilisation");
        router.refresh();
      }}
    >
      <label>
        Email
        <input type="email" required autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} />
      </label>
      <label>
        Password
        <input type="password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
      </label>
      {error ? <p style={{ color: "#FF5A4E", margin: 0 }}>{error}</p> : null}
      <Button type="submit" disabled={pending}>{pending ? "Signing in…" : "Log in"}</Button>
    </form>
  );
}
