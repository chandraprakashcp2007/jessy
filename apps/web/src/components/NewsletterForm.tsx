"use client";

import { useState, FormEvent } from "react";
import { Button } from "@/lib/ui";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email.trim()) return;
    // TODO: call backend subscription endpoint when available.
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <p className="mt-6 text-sm text-navy font-medium">
        Thanks — we&apos;ll be in touch.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 flex flex-col sm:flex-row gap-3">
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        required
        className="flex-1 rounded-xl border border-grey/60 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-lime/60 focus:border-navy"
      />
      <Button type="submit" variant="navy">
        Subscribe
      </Button>
    </form>
  );
}
