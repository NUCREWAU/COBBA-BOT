import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/marketing/reset-password-form";

const description =
  "Cobba Bot chases, checks and files every onboarding document, books medicals and sends the Mobe Pack. 24/7, 365 days of the year. It never sleeps.";

export const metadata: Metadata = {
  title: "Reset password | Cobba Bot",
  description,
  openGraph: { title: "Reset password | Cobba Bot", description },
  twitter: { title: "Reset password | Cobba Bot", description },
};

export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
