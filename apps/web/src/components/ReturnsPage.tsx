"use client";

import Link from "next/link";
import { ArrowRight, Check, AlertCircle, RotateCcw, Package } from "lucide-react";
import { Badge, Card, Button } from "@/lib/ui";
import { BRAND } from "@shared/index";

const TOPICS = [
  { title: "Standard returns", description: "Standard items can be returned as per our returns policy. Please review the product condition and time window before initiating a return." },
  { title: "Customised items", description: "Customised items may follow different return terms. Because they are made to your specifications, returns are considered case by case. Contact us if you have a concern." },
  { title: "Faulty items", description: "If your item arrives faulty or damaged, contact us as soon as possible with your order details and photos. We will work with you on a replacement or refund where applicable." },
  { title: "Refunds", description: "Refunds, where applicable, are processed back to the original payment method. The timing depends on your payment provider and bank." },
  { title: "Exchanges", description: "For eligible items, exchanges may be possible for a different size or product. Contact support with your order details and the item you would like instead." },
];

export function ReturnsPage() {
  return (
    <main className="pt-20 pb-16 bg-white">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mt-6">
          <Badge variant="lime">Returns & Refunds</Badge>
          <h1 className="mt-3 text-3xl font-bold text-navy">Returns & refunds</h1>
          <p className="mt-2 text-steel text-balance">
            We want you to be happy with your order. If something is not right, our support team is
            here to help with returns, exchanges, and refunds.
          </p>
        </div>

        {/* Quick actions */}
        <div className="mt-8 flex flex-wrap gap-3">
          <Button variant="primary" rightIcon={<ArrowRight size={16} />} asChild>
            <Link href="/contact">Start a return request</Link>
          </Button>
          <Button variant="secondary" rightIcon={<ArrowRight size={16} />} asChild>
            <Link href="/contact">Contact support</Link>
          </Button>
        </div>

        {/* Return process */}
        <section className="mt-10">
          <h2 className="text-xl font-bold text-navy mb-4">How returns work</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { step: "1", title: "Contact us", description: "Reach out with your order number and the reason for the return." },
              { step: "2", title: "Confirm eligibility", description: "We will confirm whether the item is eligible and share the next steps." },
              { step: "3", title: "Send the item back", description: "Follow the return instructions we share, including packaging and shipping details." },
              { step: "4", title: "Refund or exchange", description: "Once received and checked, we will process the refund or exchange where applicable." },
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

        {/* Topics */}
        <section className="mt-10">
          <h2 className="text-xl font-bold text-navy mb-4">Return topics</h2>
          <div className="space-y-4">
            {TOPICS.map((topic) => (
              <Card key={topic.title} className="p-5">
                <div className="flex items-start gap-3">
                  <Check size={18} className="text-lime shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-base font-semibold text-navy">{topic.title}</h3>
                    <p className="mt-1 text-sm text-steel leading-relaxed">{topic.description}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Before you return */}
        <section className="mt-10 border-t border-grey/20 pt-8">
          <h2 className="text-xl font-bold text-navy mb-4">Before you return</h2>
          <div className="bg-light-grey rounded-xl p-5">
            <h3 className="text-base font-semibold text-navy mb-3">Ready to send it back?</h3>
            <ul className="space-y-2 text-sm text-steel">
              <li className="flex items-start gap-2">
                <Checkmark size={14} className="text-lime shrink-0 mt-0.5" />
                Keep the return request reference and order number handy.
              </li>
              <li className="flex items-start gap-2">
                <Checkmark size={14} className="text-lime shrink-0 mt-0.5" />
                Include any original tags, packaging, and proof of purchase where possible.
              </li>
              <li className="flex items-start gap-2">
                <Checkmark size={14} className="text-lime shrink-0 mt-0.5" />
                Post the item using the return method we confirm with you.
              </li>
              <li className="flex items-start gap-2">
                <Checkmark size={14} className="text-lime shrink-0 mt-0.5" />
                Keep the return shipping receipt until your return is complete.
              </li>
            </ul>
          </div>
        </section>

        {/* Faulty or damaged */}
        <section className="mt-10">
          <h2 className="text-xl font-bold text-navy mb-4">Faulty or damaged items</h2>
          <Card className="p-5 border border-amber-200 bg-amber-50">
            <div className="flex items-start gap-3">
              <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-semibold text-navy">Let us know as soon as possible</h3>
                <p className="mt-1 text-sm text-steel leading-relaxed">
                  If your item arrives faulty, damaged, or not as described, contact us promptly with your
                  order details and photos where possible. We will review your case and work with you on a
                  replacement or refund where applicable.
                </p>
              </div>
            </div>
          </Card>
        </section>

        {/* CTA */}
        <section className="mt-10 border-t border-grey/20 pt-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm text-steel">Still have questions?</p>
              <p className="text-sm text-navy font-medium">Our team is happy to help with returns and refunds.</p>
            </div>
            <Button variant="primary" rightIcon={<ArrowRight size={16} />} asChild>
              <Link href="/contact">Contact support</Link>
            </Button>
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

function Checkmark({ size = 14, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}
