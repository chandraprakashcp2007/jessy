"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPin, Mail, Phone, Send, ArrowRight, Check, Clock, Shield } from "lucide-react";
import { Button, Input, Textarea, Badge, Card, Alert } from "@/lib/ui";
import { BRAND } from "@shared/index";
import { submitEnquiry } from "@/lib/api-client";

const CONTACT_METHODS = [
  { icon: Mail, label: "Email", value: "support@spized.in", note: "We reply within 1–2 working days." },
  { icon: Phone, label: "Phone", value: "+91 98765 43210", note: "Mon–Sat, 10:00 AM–6:00 PM IST." },
  { icon: MapPin, label: "Head office", value: "Bengaluru, Karnataka, India", note: "Orders, design, and support handled from here." },
];

const FAQ_TOPICS = [
  { question: "How long does delivery take?", answer: "Delivery timelines depend on your location and order type. Standard delivery is confirmed at checkout after the PIN code check. Tracked orders show updates from production to dispatch." },
  { question: "Can I order for a whole team?", answer: "Yes. Use the For Teams area to create a team, collect player sizes, and place a bulk order. For larger organisations, the For Organisations hub supports quotations, purchase orders, and invoices." },
  { question: "Can I customise the jersey?", answer: "Yes. Most jerseys can be customised with player names, numbers, colours, logos, and sponsors in the 3D configurator. Some tailored items follow different terms." },
  { question: "Can I return a custom item?", answer: "Customised items may follow different return terms. Standard items can be returned as per our returns policy. If in doubt, contact support before placing the order." },
  { question: "How do I check delivery to my PIN code?", answer: "Enter your 6-digit PIN code on the product page to check delivery availability for that address." },
];

export function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Honeypot for bots; hidden from people and assistive technology.
  const [website, setWebsite] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError("Please fill in your name, email, and message.");
      return;
    }
    setSending(true);
    setError(null);
    try {
      await submitEnquiry({
        kind: /bulk|team|organi[sz]ation|quote/i.test(subject) ? "BULK" : "CONTACT",
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        subject: subject.trim() || undefined,
        message: message.trim(),
        website,
      });
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your message could not be sent. Please try again or email us.");
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="pt-20 pb-16 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mt-6 max-w-3xl">
          <Badge variant="lime">Contact Us</Badge>
          <h1 className="mt-3 text-3xl font-bold text-navy">Get in touch</h1>
          <p className="mt-2 text-steel text-balance">
            Have a question about a product, a team order, or your design? Reach out and our team
            will help you out.
          </p>
        </div>

        <div className="mt-10 grid lg:grid-cols-3 gap-8">
          {/* Contact channels */}
          <div className="lg:col-span-1 space-y-5">
            <Card className="p-5">
              <h2 className="text-base font-semibold text-navy mb-4">Contact us</h2>
              <div className="space-y-4">
                {CONTACT_METHODS.map((method) => (
                  <div key={method.label} className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy/5">
                      <method.icon size={18} className="text-navy" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-navy">{method.label}</p>
                      <p className="text-sm text-charcoal">{method.value}</p>
                      <p className="text-xs text-steel">{method.note}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5 bg-navy/5 border border-navy/10">
              <div className="flex items-start gap-3">
                <Clock size={18} className="text-navy shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-navy">Support hours</p>
                  <p className="text-sm text-steel">Mon–Sat, 10:00 AM–6:00 PM IST</p>
                  <p className="text-xs text-steel mt-1">Closed on Sundays and public holidays.</p>
                </div>
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="text-base font-semibold text-navy mb-3">Quick links</h2>
              <div className="space-y-2">
                {[
                  { label: "Size Guide", href: "/size-guide" },
                  { label: "Shipping & Delivery", href: "/shipping" },
                  { label: "Returns & Refunds", href: "/returns" },
                  { label: "Track an order", href: "/track-order" },
                  { label: "FAQs", href: "/faq" },
                  { label: "For Teams", href: "/for-teams" },
                  { label: "For Organisations", href: "/for-organisations" },
                ].map((link) => (
                  <Link key={link.href} href={link.href} className="flex items-center justify-between text-sm text-charcoal hover:text-navy transition-colors">
                    <span>{link.label}</span>
                    <ArrowRight size={14} className="text-steel" />
                  </Link>
                ))}
              </div>
            </Card>
          </div>

          {/* Contact form */}
          <div className="lg:col-span-2">
            {sent ? (
              <Card className="p-8 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-lime/20 text-lime">
                  <Check size={28} />
                </div>
                <h2 className="text-xl font-bold text-navy">Thanks — we have received your message</h2>
                <p className="mt-2 text-steel text-balance">
                  We will get back to you at {email} within 1–2 working days.
                </p>
                <div className="mt-6 flex justify-center">
                  <Button variant="secondary" rightIcon={<ArrowRight size={16} />} onClick={() => setSent(false)}>
                    Send another message
                  </Button>
                </div>
              </Card>
            ) : (
              <Card className="p-6">
                <h2 className="text-base font-semibold text-navy mb-4">Send us a message</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Input label="Your name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
                    <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.in" />
                  </div>
                  <Input label="Phone (optional)" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
                  <Input label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Bulk order enquiry" />
                  <Textarea label="Message" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Tell us how we can help…" rows={5} />
                  <input
                    type="text"
                    name="website"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="hidden"
                  />
                  {error && <Alert variant="error" className="mt-2">{error}</Alert>}
                  <Button variant="primary" size="lg" type="submit" isLoading={sending} leftIcon={<Send size={16} />} className="w-full">
                    Send message
                  </Button>
                </form>
              </Card>
            )}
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
