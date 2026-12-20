import { redirect } from "next/navigation";

/** Holding page stays on unless NEXT_PUBLIC_COMING_SOON is set to false and the site is rebuilt. */
export function comingSoonEnabled() {
  return (process.env.NEXT_PUBLIC_COMING_SOON ?? "").trim().toLowerCase() !== "false";
}

export function redirectMarketingWhenComingSoon() {
  if (comingSoonEnabled()) redirect("/");
}
