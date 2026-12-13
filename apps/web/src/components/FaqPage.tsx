"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, ChevronRight, HelpCircle } from "lucide-react";
import { Badge, Card, Button } from "@/lib/ui";
import { BRAND } from "@shared/index";

const CATEGORIES = [
  "All",
  "Orders & Delivery",
  "Customisation",
  "Teams & Organisations",
  "Payments & Returns",
];

const FAQ = [
  { category: "Orders & Delivery", q: "How long does delivery take?", a: "Delivery timelines depend on your location and order type. Standard delivery is confirmed at checkout after the PIN code check. Tracked orders show updates from production to dispatch." },
  { category: "Orders & Delivery", q: "How do I check delivery to my PIN code?", a: "Enter your 6-digit PIN code on the product page to check delivery availability for that address. This helps us confirm whether we deliver to your area." },
  { category: "Orders & Delivery", q: "Can I track my order?", a: "Yes. Once your order is dispatched, you will receive a tracking number. Use the Track Order page or the link in your dispatch message to follow your order." },
  { category: "Orders & Delivery", q: "Do you deliver outside India?", a: "Our current delivery network covers India. If you need delivery outside India, contact support and we will let you know the options available." },
  { category: "Customisation", q: "Which products can I customise?", a: "Most jerseys and kits can be customised with player names, numbers, colours, logos, and sponsors in the 3D configurator. Some tailored or non-custom items follow different terms." },
  { category: "Customisation", q: "Can I see my design before ordering?", a: "Yes. Use the 3D configurator to preview colours, patterns, names, numbers, logos, and sponsor placement. The preview updates as you change your design." },
  { category: "Customisation", q: "Can I add a team logo and a sponsor logo?", a: "Yes. You can upload a team or club logo and a sponsor logo, then place them on the garment. You can also add sponsor names." },
  { category: "Teams & Organisations", q: "How do I order for a team?", a: "Create a team in the For Teams area, add players, collect their sizes, and place a bulk order. You can share a size collection link so players can update their own details." },
  { category: "Teams & Organisations", q: "How do organisations place bulk orders?", a: "Organisations can register, manage multiple squads, request quotations, approve purchase orders, and track bulk orders with invoices in the For Organisations hub." },
  { category: "Teams & Organisations", q: "Can I collect sizes from players?", a: "Yes. Share a size collection link with your team so players can add their own name, jersey number, and sizes. Only authorised team managers can view and edit the team." },
  { category: "Payments & Returns", q: "What payment methods do you accept?", a: "We accept UPI, card, and net banking. Payments are processed securely, and we never store card details." },
  { category: "Payments & Returns", q: "Is GST applied?", a: "GST and applicable taxes are applied at checkout where relevant. The order summary shows items, shipping, tax, and total before you pay." },
  { category: "Payments & Returns", q: "Can I return a custom item?", a: "Customised items may follow different return terms. Standard items can be returned as per our returns policy. Contact support if you are unsure before placing the order." },
  { category: "Payments & Returns", q: "Is there a sample option?", a: "Yes. You can request a sample on product pages. A sample reflects the base product; designs are confirmed after the graphics team checks your artwork." },
];

export function FaqPage() {
  const [category, setCategory] = useState("All");

  const filtered =
    category === "All"
      ? FAQ
      : FAQ.filter((item) => item.category === category);

  const [open, setOpen] = useState<string | null>(null);

  return (
    <main className="pt-20 pb-16 bg-white">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mt-6">
          <Badge variant="lime">FAQs</Badge>
          <h1 className="mt-3 text-3xl font-bold text-navy">Frequently asked questions</h1>
          <p className="mt-2 text-steel text-balance">
            Find quick answers about orders, delivery, customisation, teams, payments, and returns.
          </p>
        </div>

        {/* Categories */}
        <div className="mt-8 flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <Button
              key={cat}
              variant={category === cat ? "navy" : "secondary"}
              size="sm"
              className="rounded-full"
              onClick={() => setCategory(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>

        {/* FAQ list */}
        <div className="mt-8 space-y-3">
          {filtered.map((item) => (
            <Card key={item.q} className="p-4">
              <button
                onClick={() => setOpen(open === item.q ? null : item.q)}
                className="flex items-center justify-between w-full text-left"
              >
                <span className="text-sm font-medium text-navy pr-4">{item.q}</span>
                {open === item.q ? (
                  <ChevronUp size={18} className="text-navy shrink-0" />
                ) : (
                  <ChevronDown size={18} className="text-navy shrink-0" />
                )}
              </button>
              {open === item.q && (
                <div className="mt-3 text-sm text-steel leading-relaxed">
                  <p className="mb-2 font-semibold text-charcoal text-xs uppercase tracking-wider">{item.category}</p>
                  <p>{item.a}</p>
                </div>
              )}
            </Card>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="mt-8 text-center text-steel">No questions in this category yet.</div>
        )}

        {/* Still need help */}
        <div className="mt-10 border-t border-grey/20 pt-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-navy">Still need help?</h2>
              <p className="text-sm text-steel">Contact our support team and we will be happy to assist.</p>
            </div>
            <Button variant="primary" rightIcon={<ChevronRight size={16} />} asChild>
              <a href="/contact">Contact us</a>
            </Button>
          </div>
        </div>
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
