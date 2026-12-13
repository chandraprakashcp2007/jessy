"use client";

import Link from "next/link";
import { MapPin, Truck, Clock, Check, ArrowRight } from "lucide-react";
import { Badge, Card, Button } from "@/lib/ui";
import { BRAND } from "@shared/index";

const ZONES = [
  { region: "Metro cities", note: "Bengaluru, Mumbai, Delhi, Chennai, Kolkata, Hyderabad, Pune, and similar", typical: "2–5 working days" },
  { region: "Tier-1 and Tier-2 cities", note: "Major cities and large towns across India", typical: "3–7 working days" },
  { region: "Other areas", note: "Smaller towns and rural locations", typical: "5–10 working days" },
];

const TYPES = [
  { title: "Standard delivery", description: "For most individual orders. Timeline depends on your location and order type. Confirmed at checkout after the PIN code check.", badge: "Most orders" },
  { title: "Express delivery", description: "Available for select locations and products. Faster turnaround where supported. Confirm availability for your address at checkout.", badge: "Select areas" },
  { title: "Bulk / team orders", description: "Team and organisation orders may follow a different production and dispatch timeline. Final timeline is shared with the quotation or order confirmation.", badge: "Teams & orgs" },
];

export function ShippingPage() {
  return (
    <main className="pt-20 pb-16 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mt-6 max-w-3xl">
          <Badge variant="lime">Shipping & Delivery</Badge>
          <h1 className="mt-3 text-3xl font-bold text-navy">Shipping & delivery</h1>
          <p className="mt-2 text-steel text-balance">
            Delivery within India. Timelines depend on your location, product, and order type. Use the
            PIN code checker on any product page to confirm delivery availability for your address.
          </p>
        </div>

        {/* Delivery zones */}
        <section className="mt-10">
          <h2 className="text-xl font-bold text-navy mb-4">Delivery zones</h2>
          <p className="text-sm text-steel max-w-2xl mb-6">
            Delivery timelines are grouped by region. These are typical ranges and may vary by product,
            stock, and order volume.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ZONES.map((zone) => (
              <Card key={zone.region} className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-navy">{zone.region}</h3>
                    <p className="mt-1 text-xs text-steel">{zone.note}</p>
                  </div>
                  <Badge variant="lime" className="shrink-0">{zone.typical}</Badge>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Order types */}
        <section className="mt-10">
          <h2 className="text-xl font-bold text-navy mb-4">Delivery by order type</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {TYPES.map((type) => (
              <Card key={type.title} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-navy">{type.title}</h3>
                    <p className="mt-1 text-sm text-steel leading-relaxed">{type.description}</p>
                  </div>
                  <Badge variant="outline" className="text-[10px]">{type.badge}</Badge>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="mt-10">
          <h2 className="text-xl font-bold text-navy mb-4">How delivery works</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { step: "1", title: "Check availability", description: "Enter your PIN code on the product page to confirm delivery to your address." },
              { step: "2", title: "Place your order", description: "Add to cart, review your order, and pay securely. You will receive an order confirmation." },
              { step: "3", title: "Production & dispatch", description: "Your order is reviewed and prepared. Custom items are checked before dispatch. You will get tracking updates." },
              { step: "4", title: "Receive your kit", description: "Your order is delivered to the address you provided. Track progress from dispatch to delivery." },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-navy text-lime text-sm font-bold">
                  {item.step}
                </div>
                <h3 className="text-sm font-semibold text-navy">{item.title}</h3>
                <p className="mt-1 text-xs text-steel leading-relaxed text-balance">{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Order tracking note */}
        <section className="mt-10 border-t border-grey/20 pt-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <Truck size={22} className="text-navy shrink-0 mt-0.5" />
              <div>
                <h2 className="text-lg font-semibold text-navy">Track your order</h2>
                <p className="text-sm text-steel">
                  Once your order is dispatched, you will receive a tracking number by email or SMS.
                  Use our Track Order page to follow delivery progress.
                </p>
              </div>
            </div>
            <Button variant="primary" rightIcon={<ArrowRight size={16} />} asChild>
              <Link href="/track-order">Track order</Link>
            </Button>
          </div>
        </section>

        {/* FAQ mini */}
        <section className="mt-10 border-t border-grey/20 pt-8">
          <h2 className="text-lg font-semibold text-navy mb-4">Common shipping questions</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {[
              { q: "Can I change my address after placing an order?", a: "Contact us as soon as possible after placing your order. Address changes may be possible depending on the order status." },
              { q: "What if my PIN code is not supported?", a: "If standard delivery is not available for your PIN code, contact us and we will let you know the options." },
              { q: "Do you deliver on weekends?", a: "Delivery timelines are shown in working days. Weekend and holiday delivery depends on the delivery partner and location." },
              { q: "Can I request delivery before a specific date?", a: "Note your preferred date in the order notes or contact us. We will do our best to accommodate the request where possible." },
            ].map((item) => (
              <Card key={item.q} className="p-4">
                <p className="text-sm font-semibold text-navy">{item.q}</p>
                <p className="mt-1 text-sm text-steel leading-relaxed">{item.a}</p>
              </Card>
            ))}
          </div>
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
