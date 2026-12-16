import type { ReactNode } from "react";
import Link from "next/link";
import { LogoLockup } from "@/components/brand/logo";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function AppLayout({ children }: { children: ReactNode }) {
  const sample = !isSupabaseConfigured();
  return (
    <div className="app-shell">
      <header className="app-bar">
        <Link href="/" aria-label="COBBA BOT home">
          <LogoLockup size={40} />
        </Link>
        <nav style={{ display: "flex", gap: 18, alignItems: "center" }}>
          <Link href="/app/mobilisation">Mobilisations</Link>
          <Link href="/sign-in" style={{ color: "#FFB68A" }}>{sample ? "Preview" : "Account"}</Link>
        </nav>
      </header>
      {sample ? (
        <p className="sample-banner">
          Sample workspace. Supabase is not configured, so these 33 mobilisations are fictional. Nothing here is a real person.
        </p>
      ) : null}
      {children}
    </div>
  );
}
