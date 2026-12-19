"use client";

import { Suspense } from "react";
import { WaitlistForm } from "@/components/marketing/waitlist-form";

export function HeroEmail() {
  return (
    <Suspense fallback={<div className="m-email" />}>
      <WaitlistForm compact />
    </Suspense>
  );
}
