import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OnboardingSplit } from "@/components/app/onboarding-split";
import { requireDesk } from "@/lib/auth/guard";
import { advanceMobilisation } from "@/lib/engine/run";
import { loadOnboardingList, loadOnboardingSheet } from "@/lib/platform/onboarding-view";

export const metadata: Metadata = { title: "Onboarding | Cobba Bot" };
export const instant = false;

export default async function OnboardingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const session = await requireDesk();
  const staff = session.profile.role !== "candidate";
  await advanceMobilisation(session.supabase, id);
  const list = await loadOnboardingList(session.supabase);
  const sheet = await loadOnboardingSheet(session.supabase, id, staff);
  if (!sheet) notFound();
  return (
    <OnboardingSplit
      rows={list.rows}
      selectedId={id}
      sheet={sheet}
      staff={staff}
      notice={query.notice === "check"}
      basePath="/app/mobilisation"
    />
  );
}
