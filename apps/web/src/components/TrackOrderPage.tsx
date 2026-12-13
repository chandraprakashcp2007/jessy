"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Clock, MapPin, ChevronRight, AlertCircle, Search, XCircle } from "lucide-react";
import { Button, Input, Badge, Card } from "@/lib/ui";
import { BRAND } from "@shared/index";
import { trackOrder, type ApiTracking } from "@/lib/api-client";

/** The customer-facing journey. Internal statuses map onto these steps. */
const STAGES: Array<{ key: string; label: string; statuses: string[] }> = [
  { key: "placed", label: "Order placed", statuses: ["PENDING"] },
  { key: "paid", label: "Payment confirmed", statuses: ["PAID"] },
  { key: "design", label: "Design check", statuses: ["DESIGN_VALIDATION", "DESIGN_APPROVED"] },
  { key: "production", label: "In production", statuses: ["PRODUCTION_STARTED"] },
  { key: "quality", label: "Quality check", statuses: ["QUALITY_CHECK", "PACKED"] },
  { key: "dispatched", label: "Dispatched", statuses: ["DISPATCHED"] },
  { key: "delivered", label: "Delivered", statuses: ["DELIVERED"] },
];

const LABELS: Record<string, string> = {
  PENDING: "Awaiting payment",
  PAID: "Payment confirmed",
  DESIGN_VALIDATION: "Design check",
  DESIGN_APPROVED: "Design approved",
  PRODUCTION_STARTED: "In production",
  QUALITY_CHECK: "Quality check",
  PACKED: "Packed",
  DISPATCHED: "Dispatched",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

const stageIndex = (status: string) => STAGES.findIndex((s) => s.statuses.includes(status));
const fmt = (iso?: string) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "";

export function TrackOrderPage() {
  const params = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(params?.get("order") ?? "");
  const [email, setEmail] = useState(params?.get("email") ?? "");
  const [result, setResult] = useState<ApiTracking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const canSearch = /^SPZ-\d{4}-\d{6}$/i.test(orderNumber.trim()) && /\S+@\S+\.\S+/.test(email.trim());

  const handleTrack = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!canSearch) {
      setError("Enter your order number (like SPZ-2026-000123) and the email used at checkout.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      setResult(await trackOrder(orderNumber.trim().toUpperCase(), email.trim()));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tracking is unavailable right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Links from emails or the order page may carry the order number and email.
  useEffect(() => {
    if (params?.get("order") && params?.get("email")) void handleTrack();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = result ? stageIndex(result.status) : -1;
  const stopped = result && (result.status === "CANCELLED" || result.status === "REFUNDED");
  const reachedAt = (stage: (typeof STAGES)[number]) =>
    result?.history.find((h) => stage.statuses.includes(h.status))?.at;

  return (
    <main className="pt-20 pb-16 bg-white">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mt-6">
          <Badge variant="lime">Track order</Badge>
          <h1 className="mt-3 text-3xl font-bold text-navy">Track your order</h1>
          <p className="mt-2 text-steel text-balance">
            Enter your order number and the email you used at checkout. Signed in?{" "}
            <Link href="/orders" className="font-semibold text-navy underline underline-offset-2">
              See all your orders
            </Link>
            .
          </p>
        </div>

        <form onSubmit={handleTrack} className="mt-8 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Input
            label="Order number"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            placeholder="SPZ-2026-000123"
            autoComplete="off"
          />
          <Input
            label="Checkout email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.in"
            autoComplete="email"
          />
          <Button variant="primary" type="submit" isLoading={loading} leftIcon={<Search size={16} />} className="shrink-0">
            Track
          </Button>
        </form>

        {error && (
          <div role="alert">
          <Card className="mt-6 p-5 border border-amber-200 bg-amber-50">
            <div className="flex items-start gap-3">
              <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-semibold text-navy">No order found</h3>
                <p className="text-sm text-steel mt-1">{error}</p>
              </div>
            </div>
          </Card>
          </div>
        )}

        {result && (
          <div className="mt-8 space-y-4">
            <Card className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-steel">{result.orderNumber}</p>
                  <h2 className="text-xl font-bold text-navy">{LABELS[result.status] ?? result.status}</h2>
                  <p className="text-sm text-steel mt-1">
                    Placed {fmt(result.createdAt)} · {result.itemCount} item{result.itemCount === 1 ? "" : "s"}
                  </p>
                  {result.scheduledDeliveryDate && (
                    <p className="text-sm text-steel">Scheduled delivery: {result.scheduledDeliveryDate}</p>
                  )}
                </div>
                <Badge variant={stopped ? "grey" : result.paymentStatus === "CAPTURED" ? "lime" : "outline"}>
                  {result.paymentStatus === "CAPTURED" ? "Paid" : "Payment pending"}
                </Badge>
              </div>
              {result.city && (
                <div className="mt-4 flex items-center gap-2 text-sm text-steel">
                  <MapPin size={14} />
                  <span>Delivering to {result.city}</span>
                </div>
              )}
            </Card>

            <Card className="p-5">
              <h3 className="text-sm font-semibold text-navy mb-3">Progress</h3>
              {stopped ? (
                <div className="flex items-center gap-3 text-navy">
                  <XCircle size={18} className="text-red-600" /> This order was {result.status.toLowerCase()}.
                </div>
              ) : (
                <ol className="space-y-3">
                  {STAGES.map((stage, i) => {
                    const done = i <= current;
                    const at = reachedAt(stage);
                    return (
                      <li key={stage.key} className="flex items-center gap-3">
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${done ? "bg-lime text-navy" : "bg-grey text-steel"}`}
                          aria-hidden
                        >
                          {done ? <Check size={13} /> : <Clock size={13} />}
                        </span>
                        <span className={done ? "text-navy font-medium" : "text-steel"}>{stage.label}</span>
                        {at && <span className="ml-auto text-xs text-steel">{fmt(at)}</span>}
                        <span className="sr-only">{done ? "done" : "not yet"}</span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </Card>

            <div className="flex justify-end">
              <Button variant="secondary" rightIcon={<ChevronRight size={16} />} asChild>
                <a href="/contact">Get help with this order</a>
              </Button>
            </div>
          </div>
        )}
      </div>

      <footer className="mt-16 bg-navy text-white border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-white/60">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg text-sm" style={{ backgroundColor: BRAND.navy }}>
                S
              </span>
              <span className="font-extrabold tracking-tight">Spized India</span>
            </div>
            <p>© {new Date().getFullYear()} Spized India. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
