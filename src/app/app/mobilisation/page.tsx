import type { Metadata } from "next";
import { OnboardingSplit } from "@/components/app/onboarding-split";
import { requireDesk } from "@/lib/auth/guard";
import { loadOnboardingList, loadOnboardingSheet } from "@/lib/platform/onboarding-view";
import { advanceMobilisation } from "@/lib/engine/run";

export const metadata: Metadata = { title: "Onboarding | Cobba Bot" };
export const instant = false;

export default async function OnboardingListPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const query = await searchParams;
  const session = await requireDesk();
  const staff = session.profile.role !== "candidate";
  const list = await loadOnboardingList(session.supabase);
  const selectedId = list.rows[0]?.id ?? "";
  if (selectedId) await advanceMobilisation(session.supabase, selectedId);
  const sheet = selectedId ? await loadOnboardingSheet(session.supabase, selectedId, staff) : null;
  return (
    <OnboardingSplit
      rows={list.rows}
      selectedId={selectedId}
      sheet={sheet}
      staff={staff}
      notice={query.notice === "check"}
      basePath="/app/mobilisation"
    />
  );
}
