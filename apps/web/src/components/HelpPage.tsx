"use client";

import Link from "next/link";
import { HelpCircle, ArrowRight, Mail, Phone, MessageSquare } from "lucide-react";
import { Badge, Card, Button } from "@/lib/ui";
import { BRAND } from "@shared/index";

const TOPICS = [
  { title: "Orders, delivery & tracking", href: "/faq", description: "Delivery timelines, PIN code checks, tracking, and dispatch updates." },
  { title: "Customisation & design", href: "/faq", description: "Names, numbers, logos, sponsors, colours, and the 3D configurator." },
  { title: "Team & organisation orders", href: "/for-teams", description: "Team size collection, bulk orders, quotations, and purchase orders." },
  { title: "Payments & refunds", href: "/faq", description: "UPI, card, net banking, GST, and refund handling." },
  { title: "Returns & faulty items", href: "/returns", description: "Return eligibility, refunds, exchanges, and damaged items." },
  { title: "Sizes & fit", href: "/size-guide", description: "Size charts, measurements, and how to choose the right size." },
];

const HELP_ENTRIES = [
  { icon: Mail, label: "Email support", value: "support@spized.in", note: "Reply within 1–2 working days." },
  { icon: Phone, label: "Phone support", value: "+91 98765 43210", note: "Mon–Sat, 10:00 AM–6:00 PM IST." },
  { icon: MessageSquare, label: "Live help", value: "Chat with us on WhatsApp", note: "Coming soon for quick questions." },
];

export function HelpPage() {
  return (
    <main className="pt-20 pb-16 bg-white">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mt-6">
          <Badge variant="lime">Help</Badge>
          <h1 className="mt-3 text-3xl font-bold text-navy">Help & support</h1>
          <p className="mt-2 text-steel text-balance">
            Find answers quickly, or contact our support team if you need more help.
          </p>
        </div>

        {/* Help by topic */}
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-navy mb-4">Help by topic</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {TOPICS.map((topic) => (
              <Card key={topic.title} hover className="p-4">
                <div className="flex items-start gap-3">
                  <HelpCircle size={18} className="text-navy shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-navy">{topic.title}</h3>
                    <p className="mt-1 text-xs text-steel leading-relaxed">{topic.description}</p>
                    <Link href={topic.href} className="mt-2 inline-flex items-center gap-1 text-xs text-lime hover:text-navy transition-colors">
                      View <ArrowRight size={12} />
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Contact options */}
        <section className="mt-10">
          <h2 className="text-lg font-semibold text-navy mb-4">Contact support</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {HELP_ENTRIES.map((entry) => (
              <Card key={entry.label} className="p-5 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-navy/5">
                  <entry.icon size={24} className="text-navy" />
                </div>
                <h3 className="text-sm font-semibold text-navy">{entry.label}</h3>
                <p className="text-sm text-charcoal mt-1">{entry.value}</p>
                <p className="text-xs text-steel mt-1">{entry.note}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="mt-10">
          <Card className="p-6 border border-lime/30 bg-lime/5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-navy">Still stuck?</h3>
                <p className="text-sm text-steel">Send us a message and we will get back to you.</p>
              </div>
              <Button variant="primary" rightIcon={<ArrowRight size={16} />} asChild>
                <Link href="/contact">Contact us</Link>
              </Button>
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
