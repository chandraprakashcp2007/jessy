"use client";

// Public page behind a team's size link. Shows only the team name and colours, and lets
// a player add their own name, number and size. No account needed; the link expires and
// the manager can replace it at any time.

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Loader2, Shirt, AlertCircle } from "lucide-react";
import { Button, Card, Input, Select, Alert, Badge } from "@/lib/ui";
import { fetchSizeCollection, submitSizeCollection, type ApiSizeCollection } from "@/lib/api-client";

export function SizeCollectionPage({ token }: { token: string }) {
  const [info, setInfo] = useState<ApiSizeCollection | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", jerseyNumber: "", shirtSize: "", chestSize: "", waistSize: "", email: "" });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    fetchSizeCollection(token)
      .then(setInfo)
      .catch((err) => setLoadError(err instanceof Error ? err.message : "This link could not be opened."));
  }, [token]);

  const numberTaken = !!form.jerseyNumber && !!info?.takenJerseyNumbers.includes(form.jerseyNumber.replace(/\D/g, ""));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 2) return setError("Please enter your name.");
    if (!form.shirtSize) return setError("Please choose your shirt size.");
    if (numberTaken) return setError("That number is already taken in this team.");
    setSending(true);
    setError(null);
    try {
      const body = Object.fromEntries(Object.entries(form).filter(([, v]) => v.trim() !== "")) as typeof form;
      const res = await submitSizeCollection(token, body);
      setDone(`${res.name}${res.jerseyNumber ? ` · #${res.jerseyNumber}` : ""} · size ${res.shirtSize}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your size. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="pt-24 pb-16 bg-white min-h-screen">
      <div className="mx-auto max-w-lg px-4">
        {!info && !loadError && (
          <div className="flex justify-center py-20"><Loader2 className="animate-spin text-steel" aria-label="Loading" /></div>
        )}

        {loadError && (
          <Card className="p-6 text-center">
            <AlertCircle className="mx-auto text-amber-600" />
            <h1 className="mt-3 text-lg font-semibold text-navy">This size link is not available</h1>
            <p className="mt-1 text-sm text-steel">{loadError}</p>
            <p className="mt-3 text-xs text-steel">Ask your team manager to send you a new link.</p>
          </Card>
        )}

        {info && (
          <>
            <div className="flex items-center gap-4">
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl"
                style={{ background: info.primaryColour ?? "#101B2D" }}
                aria-hidden
              >
                <Shirt style={{ color: info.secondaryColour ?? "#C8F000" }} />
              </div>
              <div>
                <Badge variant="lime">Team kit sizes</Badge>
                <h1 className="mt-1 text-2xl font-bold text-navy">{info.teamName}</h1>
                {info.sport && <p className="text-sm text-steel">{info.sport}</p>}
              </div>
            </div>

            {done ? (
              <Card className="mt-6 p-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-lime/20 text-navy"><Check /></div>
                <h2 className="mt-3 text-lg font-semibold text-navy">You&apos;re on the team sheet</h2>
                <p className="mt-1 text-sm text-steel">{done}</p>
                <p className="mt-3 text-xs text-steel">Need to change something? Tell your team manager.</p>
                <Button asChild variant="secondary" className="mt-4"><Link href="/size-guide">See the size guide</Link></Button>
              </Card>
            ) : (
              <Card className="mt-6 p-6">
                <p className="text-sm text-steel">
                  Enter your details for the team order. Your manager sees them; other players do not.
                </p>
                <form onSubmit={submit} className="mt-4 space-y-4">
                  <Input label="Your name (as on the jersey)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" />
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Jersey number"
                      inputMode="numeric"
                      value={form.jerseyNumber}
                      onChange={(e) => setForm({ ...form, jerseyNumber: e.target.value.replace(/\D/g, "").slice(0, 3) })}
                      error={numberTaken ? "Already taken" : undefined}
                    />
                    <Select
                      label="Shirt size"
                      value={form.shirtSize}
                      onChange={(e) => setForm({ ...form, shirtSize: e.target.value })}
                      options={[{ value: "", label: "Choose" }, ...info.sizes.map((s) => ({ value: s, label: s }))]}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Chest (inches, optional)" inputMode="decimal" value={form.chestSize} onChange={(e) => setForm({ ...form, chestSize: e.target.value })} />
                    <Input label="Waist (inches, optional)" inputMode="decimal" value={form.waistSize} onChange={(e) => setForm({ ...form, waistSize: e.target.value })} />
                  </div>
                  <Input label="Email (optional)" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" />
                  {error && <Alert variant="error">{error}</Alert>}
                  <Button type="submit" variant="primary" size="lg" fullWidth isLoading={sending}>Save my size</Button>
                  <p className="text-center text-xs text-steel">
                    Not sure? <Link href="/size-guide" className="underline">Check the size guide</Link>. Link valid until{" "}
                    {new Date(info.expiresAt).toLocaleDateString("en-IN")}.
                  </p>
                </form>
              </Card>
            )}
          </>
        )}
      </div>
    </main>
  );
}
