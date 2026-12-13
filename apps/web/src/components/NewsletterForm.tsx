"use client";

import { useState, FormEvent } from "react";
import { Button } from "@/lib/ui";
import { subscribeNewsletter } from "@/lib/api-client";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email.trim()) return;
    setSending(true);
    setError(null);
    try {
      await subscribeNewsletter(email.trim());
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not subscribe right now. Please try again.");
    } finally {
      setSending(false);
    }
  }

  if (submitted) {
    return (
      <p className="mt-6 text-sm text-navy font-medium">
        Thanks — you&apos;re subscribed.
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
      <Button type="submit" variant="navy" isLoading={sending}>
        Subscribe
      </Button>
      {error && (
        <p role="alert" className="text-sm text-red-600 sm:basis-full">
          {error}
        </p>
      )}
    </form>
  );
}
