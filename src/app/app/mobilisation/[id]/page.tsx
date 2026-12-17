import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireDesk } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "Mobilisation | Cobba Bot" };
export const instant = false;

export default async function MobilisationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireDesk();
  const mob = await session.supabase.from("mobilisations").select("id").eq("id", id).maybeSingle();
  if (mob.error) return <p className="empty-state">That mobilisation could not be loaded.</p>;
  if (!mob.data) notFound();
  return (
    <section>
      <p><Link href="/app/mobilisation">All mobilisations</Link></p>
      <p className="empty-state">This mobilisation has no checklist yet.</p>
    </section>
  );
}
