"use client";

import { useState } from "react";
import { MapPin, Mail, Phone, Send, ArrowRight, Check, Building2, GraduationCap, Users } from "lucide-react";
import { Button, Input, Textarea, Badge, Card, Alert } from "@/lib/ui";
import { BRAND } from "@shared/index";
import { submitEnquiry } from "@/lib/api-client";

const OPEN_ROLES = [
  {
    title: "Customer Support Specialist",
    location: "Bengaluru or Remote — India",
    type: "Full-time",
    description: "Help athletes, teams, and organisations with orders, sizing, design questions, and issue resolution. You will be the friendly face of Spized India.",
    requirements: ["Strong written and spoken English and regional language skills", "Comfort using ticketing and order tools", "Patience and a genuine interest in sport"],
  },
  {
    title: "Design & Product Associate",
    location: "Bengaluru — India",
    type: "Full-time",
    description: "Work on product detail, design coordination, and configurator content. Help translate team briefs into clear design specifications.",
    requirements: ["Interest in sportswear design and production", "Good attention to detail", "Ability to work with design and production teams"],
  },
  {
    title: "Operations Coordinator",
    location: "Bengaluru — India",
    type: "Full-time",
    description: "Support order processing, production coordination, and dispatch follow-up. Keep things moving from order to delivery.",
    requirements: ["Organised and proactive", "Comfort with spreadsheets and order systems", "Good communication skills"],
  },
];

export function CareersPage() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", role: "", experience: "", cover: "", cvLink: "" });
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.role.trim() || !form.cover.trim()) {
      setError("Please fill in your name, email, the role and a cover note.");
      return;
    }
    if (form.cvLink.trim() && !/^https:\/\//i.test(form.cvLink.trim())) {
      setError("The CV link must start with https://");
      return;
    }
    setSending(true);
    setError(null);
    try {
      const extras = [
        form.experience.trim() && `Experience: ${form.experience.trim()}`,
        form.cvLink.trim() && `CV: ${form.cvLink.trim()}`,
      ].filter(Boolean);
      await submitEnquiry({
        kind: "CAREERS",
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        subject: `Application: ${form.role}`,
        role: form.role,
        message: [form.cover.trim(), ...extras].join("\n\n"),
      });
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your application could not be sent. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const year = new Date().getFullYear();
  const copyrightText = `© ${year} Spized India. All rights reserved.`;

  return (
    <main className="pt-20 pb-16 bg-white">
      {/* Hero */}
      <section className="relative min-h-[55vh] flex items-center overflow-hidden bg-navy">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url('/images/careers-hero.jpg')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(16,27,45,0.5) 0%, rgba(16,27,45,0.9) 100%)",
            }}
          />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-24">
          <div className="max-w-3xl">
            <Badge variant="lime" className="mb-4 inline-block">Careers</Badge>
            <h1 className="text-4xl sm:text-5xl font-extrabold text-white leading-tight text-balance">
              Join the Spized India team
            </h1>
            <p className="mt-4 text-lg text-white/80 max-w-xl text-balance">
              We are looking for people who love sport, enjoy helping others, and want to build
              something meaningful for teams across India.
            </p>
          </div>
        </div>
      </section>

      {/* Why join us */}
      <section className="py-16 bg-light-grey">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <h2 className="text-2xl font-bold text-navy">Why Spized India?</h2>
              <p className="mt-3 text-steel text-balance">
                We are a small, fast-moving team building the go-to destination for custom sportswear
                in India. You will have real ownership, direct impact, and the chance to grow with the
                product.
              </p>
              <ul className="mt-4 space-y-3">
                {[
                  "Work on a product used by real teams, schools, and athletes",
                  "A culture that values fairness, teamwork, and sports passion",
                  "Opportunities to grow across support, product, and operations",
                  "A workplace that celebrates individuality and team spirit",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm text-steel">
                    <Check size={14} className="text-lime shrink-0 mt-0.5" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative">
              <div className="rounded-2xl overflow-hidden shadow-2xl" style={{ aspectRatio: "4 / 3" }}>
                <img src="/images/office-team.jpg" alt="Spized India office" className="w-full h-full object-cover" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Open roles */}
      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-navy">Open roles</h2>
            <p className="mt-2 text-steel">We are currently hiring for the roles below. If one interests you, apply with your details and CV.</p>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            {OPEN_ROLES.map((role) => (
              <Card key={role.title} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-navy">{role.title}</h3>
                    <div className="mt-1 flex flex-wrap gap-2 text-xs text-steel">
                      <span className="flex items-center gap-1"><MapPin size={12} />{role.location}</span>
                      <span className="flex items-center gap-1"><Users size={12} />{role.type}</span>
                    </div>
                  </div>
                  <Badge variant="lime">Hiring</Badge>
                </div>
                <p className="mt-3 text-sm text-steel leading-relaxed">{role.description}</p>
                <div className="mt-4">
                  <p className="text-sm font-semibold text-navy">What we are looking for</p>
                  <ul className="mt-2 space-y-1">
                    {role.requirements.map((req) => (
                      <li key={req} className="flex items-start gap-2 text-sm text-steel">
                        <Check size={13} className="text-lime shrink-0 mt-0.5" />
                        {req}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-4 flex justify-end">
                  <Button
                    variant="primary"
                    size="sm"
                    rightIcon={<ArrowRight size={14} />}
                    onClick={() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" })}
                  >
                    Apply now
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Apply form */}
      <section className="py-16 bg-light-grey">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <Badge variant="lime">Apply</Badge>
            <h2 className="mt-2 text-2xl font-bold text-navy">Send us your application</h2>
            <p className="mt-1 text-steel">Tell us about yourself and which role you are interested in.</p>
          </div>

          <Card className="p-6">
            {sent ? (
              <div className="text-center py-6">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-lime/20 text-lime">
                  <Check size={24} />
                </div>
                <h3 className="text-lg font-semibold text-navy">Application received</h3>
                <p className="mt-1 text-sm text-steel">Thanks, {form.name}. We have received your application and will be in touch soon.</p>
                <Button variant="secondary" size="sm" className="mt-5" onClick={() => setSent(false)}>
                  Apply for another role
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <Input label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" />
                  <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.in" />
                </div>
                <Input label="Phone (optional)" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98765 43210" />
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-navy">Role you are applying for</label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full rounded-xl border border-grey/70 bg-white px-4 py-2.5 text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-lime/60 focus:border-navy"
                  >
                    <option value="">Select a role</option>
                    {OPEN_ROLES.map((r) => (
                      <option key={r.title} value={r.title}>{r.title}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-navy">Experience (optional)</label>
                  <Input value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} placeholder="e.g. 2+ years in customer support" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-navy">Cover note</label>
                  <textarea
                    value={form.cover}
                    onChange={(e) => setForm({ ...form, cover: e.target.value })}
                    placeholder="Tell us why you are a good fit for this role and what you bring to the team…"
                    rows={5}
                    className="w-full rounded-xl border border-grey/70 bg-white px-4 py-3 text-sm text-charcoal placeholder:text-steel resize-y focus:outline-none focus:ring-2 focus:ring-lime/60 focus:border-navy"
                  />
                </div>
                <Input
                  label="Link to your CV or LinkedIn (optional)"
                  type="url"
                  value={form.cvLink}
                  onChange={(e) => setForm({ ...form, cvLink: e.target.value })}
                  placeholder="https://drive.google.com/… or https://linkedin.com/in/…"
                />
                {error && <Alert variant="error">{error}</Alert>}
                <Button variant="primary" type="submit" size="lg" isLoading={sending} className="w-full">
                  Submit application
                </Button>
                <p className="text-xs text-steel text-center">We will only use your details to consider your application.</p>
              </form>
            )}
          </Card>
        </div>
      </section>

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
            <p>{copyrightText}</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
