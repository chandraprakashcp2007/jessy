"use client";

import { useState } from "react";
import { Truck, Search, Check, Clock, MapPin, Package, ChevronRight, AlertCircle } from "lucide-react";
import { Button, Input, Badge, Card, Alert, EmptyState } from "@/lib/ui";
import { BRAND } from "@shared/index";

const EXAMPLE_TRACKING = [
  { number: "UD 123456789 IN", order: "SPZ-2024-000001", status: "Out for delivery", by: "Today, 2–6 PM" },
  { number: "UD 987654321 IN", order: "SPZ-2024-000002", status: "At local hub", by: "Tomorrow" },
  { number: "UD 456789123 IN", order: "SPZ-2024-000003", status: "In transit", by: "Within 2 days" },
];

const STAGES = [
  { key: "ordered", label: "Order placed", done: true },
  { key: "confirmed", label: "Order confirmed", done: true },
  { key: "production", label: "Production", done: true },
  { key: "quality", label: "Quality check", done: true },
  { key: "dispatched", label: "Dispatched", done: true },
  { key: "delivered", label: "Delivered", done: false },
];

export function TrackOrderPage() {
  const [trackingNumber, setTrackingNumber] = useState("");
  const [result, setResult] = useState<{ order: string; status: string; by: string; stages: typeof STAGES } | null>(null);

  const handleTrack = () => {
    if (trackingNumber.trim()) {
      const found = EXAMPLE_TRACKING.find((t) => t.number === trackingNumber.trim());
      if (found) {
        setResult({
          order: found.order,
          status: found.status,
          by: found.by,
          stages: STAGES.map((s) => (s.key === "delivered" ? { ...s, done: false } : { ...s, done: true })),
        });
      } else {
        setResult(null);
      }
    }
  };

  return (
    <main className="pt-20 pb-16 bg-white">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mt-6">
          <Badge variant="lime">Track order</Badge>
          <h1 className="mt-3 text-3xl font-bold text-navy">Track your order</h1>
          <p className="mt-2 text-steel text-balance">
            Enter your tracking number to check delivery status. You will also find your tracking number
            in your order confirmation and dispatch messages.
          </p>
        </div>

        {/* Search */}
        <div className="mt-8 flex gap-3">
          <div className="relative flex-1">
            <Input
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value.replace(/\s/g, " ").trim())}
              placeholder="e.g. UD 123456789 IN"
              className="pr-12"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={handleTrack}
              className="absolute right-1 top-1/2 -translate-y-1/2 h-9"
              disabled={!trackingNumber.trim()}
            >
              <Search size={14} />
            </Button>
          </div>
          <Button
            variant="primary"
            onClick={handleTrack}
            disabled={!trackingNumber.trim()}
            className="shrink-0"
          >
            Track
          </Button>
        </div>

        {/* Demo hint */}
        <div className="mt-4 text-xs text-steel flex items-center gap-1">
          <AlertCircle size={12} className="text-amber" />
          Demo: try UD 123456789 IN, UD 987654321 IN, or UD 456789123 IN
        </div>

        {/* Result */}
        {result ? (
          <div className="mt-8 space-y-4">
            <Card className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-mono text-steel">{result.order}</p>
                  <h2 className="text-xl font-bold text-navy">{result.status}</h2>
                  <p className="text-sm text-steel mt-1">Estimated {result.by}</p>
                </div>
                <Badge variant="lime">In transit</Badge>
              </div>
              <div className="mt-4 flex items-center gap-2 text-sm text-steel">
                <MapPin size={14} />
                <span>Delivering to your address on file</span>
              </div>
            </Card>

            <Card className="p-5">
              <h3 className="text-sm font-semibold text-navy mb-3">Delivery progress</h3>
              <div className="space-y-3">
                {result.stages.map((stage) => (
                  <div key={stage.key} className="flex items-center gap-3">
                    <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${stage.done ? "bg-lime text-navy" : "bg-grey text-steel"}`}>
                      {stage.done ? <Check size={13} /> : <Clock size={13} />}
                    </div>
                    <span className={stage.done ? "text-navy" : "text-steel"}>{stage.label}</span>
                    {!stage.done && <div className="flex-1 h-0.5 bg-grey/20" />}
                  </div>
                ))}
              </div>
            </Card>

            <div className="flex justify-end">
              <Button variant="secondary" rightIcon={<ChevronRight size={16} />} asChild>
                <a href="/contact">Get help with delivery</a>
              </Button>
            </div>
          </div>
        ) : trackingNumber.trim() !== "" ? (
          <Card className="p-5 border border-amber-200 bg-amber-50">
            <div className="flex items-start gap-3">
              <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-semibold text-navy">No tracking found</h3>
                <p className="text-sm text-steel mt-1">We could not find a delivery with that tracking number. Check the number and try again, or contact support.</p>
              </div>
            </div>
          </Card>
        ) : null}

        {/* Recent orders */}
        <section className="mt-10">
          <h2 className="text-xl font-bold text-navy mb-4">Recent deliveries</h2>
          <Card className="p-5">
            <div className="space-y-3">
              {EXAMPLE_TRACKING.map((item) => (
                <div
                  key={item.number}
                  className="flex items-start justify-between gap-3 p-3 rounded-xl bg-grey/5 hover:bg-grey/10 transition-colors cursor-pointer"
                  onClick={() => { setTrackingNumber(item.number); handleTrack(); }}
                >
                  <div>
                    <p className="text-xs font-mono text-steel">{item.number}</p>
                    <p className="text-sm font-medium text-navy">{item.status}</p>
                    <p className="text-xs text-steel">{item.order}</p>
                  </div>
                  <ChevronRight size={16} className="text-steel shrink-0" />
                </div>
              ))}
            </div>
          </Card>
        </section>
      </div>

      {/* Footer snippet */}
      <footer className="bg-navy text-white border-t border-white/10">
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
