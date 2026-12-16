import { Suspense } from "react";
import Link from "next/link";
import { LogoLockup } from "@/components/brand/logo";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { SignInForm } from "./sign-in-form";

export default function SignInPage() {
  return (
    <main className="app-shell" style={{ display: "grid", placeItems: "center", padding: 24 }}>
      <div className="panel" style={{ width: "min(480px, 100%)" }}>
        <Link href="/" aria-label="COBBA BOT home"><LogoLockup size={42} /></Link>
        <h1 style={{ margin: "22px 0 8px", fontFamily: "var(--font-space), Space Grotesk, sans-serif", fontWeight: 400, fontSize: 40 }}>
          Log <span className="accent">in</span>
        </h1>
        <Suspense fallback={<p>Loading sign-in…</p>}>
          <SignInForm configured={isSupabaseConfigured()} />
        </Suspense>
      </div>
    </main>
  );
}
