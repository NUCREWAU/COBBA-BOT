"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function HeroEmail() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  return (
    <form
      className="m-email"
      onSubmit={(event) => {
        event.preventDefault();
        const next = email.trim();
        router.push(next ? `/start-trial?email=${encodeURIComponent(next)}` : "/start-trial");
      }}
    >
      <label className="m-sr" htmlFor="heroEmail">
        Work email
      </label>
      <input
        id="heroEmail"
        type="email"
        placeholder="Your work email"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <button className="m-trial" type="submit">
        Start 7-day trial →
      </button>
    </form>
  );
}
