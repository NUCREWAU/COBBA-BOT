import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/marketing/reset-password-form";

export const metadata: Metadata = {
  title: "Reset password | Cobba Bot",
  description: "Choose a new Cobba Bot password.",
};

export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
