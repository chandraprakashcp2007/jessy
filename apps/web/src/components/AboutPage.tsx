"use client";

import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Check,
  MapPin,
  Truck,
  RefreshCw,
  Shield,
  Users,
  Award,
  ChevronRight,
} from "lucide-react";
import { Button, Badge, Card } from "@/lib/ui";
import { BRAND } from "@shared/index";

const TEAM_MEMBERS = [
  {
    initials: "RT",
    name: "Robin Teppich",
    role: "Founder & CEO",
    bio: "Sports fan from Cologne who started spized to make custom kit easy for every team.",
  },
  {
    initials: "SP",
    name: "Support Team",
    role: "Customer Success",
    bio: "Here to help with sizing, design advice, and order tracking across India.",
  },
];

const VALUES = [
  {
    icon: Shield,
    title: "Fair play",
    description:
      "Team spirit and fair play shape how we work with clubs, partners, and customers.",
  },
  {
    icon: Users,
    title: "Teamwork first",
    description:
      "Every team writes its own story. We help you wear it.",
  },
  {
    icon: Award,
    title: "Quality",
    description:
      "Top-quality sportswear made for everyday training and match day.",
  },
  {
    icon: RefreshCw,
    title: "Innovation",
    description:
      "An easy online shop with a flexible 3D configurator for creative team outfits.",
  },
];

const SPORTS = [
  { name: "Cricket", description: "Jerseys, kits & training gear" },
  { name: "Football", description: "Kits, boots & balls" },
  { name: "Basketball", description: "Jerseys & shorts" },
  { name: "Volleyball", description: "Kits & training gear" },
  { name: "Kabaddi", description: "Kits & competition gear" },
  { name: "Badminton", description: "Apparel & racquets" },
  { name: "Kho Kho", description: "Track suits & bibs" },
  { name: "Training Wear", description: "Fitness & gym apparel" },
];

export function AboutPage() {
  return (
    <main className="pt-20 pb-16 bg-white">
      {/* Hero */}
      <section className="relative min-h-[60vh] flex items-center overflow-hidden bg-navy">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url('/images/about-hero.jpg')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(16,27,45,0.45) 0%, rgba(16,27,45,0.85) 100%)",
            }}
          />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-28">
          <div className="max-w-3xl">
            <Badge variant="lime" className="mb-4 inline-block">About Spized India</Badge>
            <h1 className="text-4xl sm:text-5xl font-extrabold text-white leading-tight text-balance">
              Team spirit, passion & sportswear with a mission
            </h1>
            <p className="mt-5 text-lg text-white/80 max-w-xl text-balance">
              We are more than a company — we are a team that lives sport and celebrates
              individuality. This is spized.
            </p>
          </div>
        </div>
      </section>

      {/* This is spized */}
      <section className="py-20 bg-light-grey">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-2xl font-bold text-navy">This is spized</h2>
              <p className="mt-4 text-steel text-balance">
                We believe in a world of sport where every team writes and wears its own story.
                Personalised sportswear should be the norm — not just in professional sports, but
                for everyone who brings passion to amateur sport.
              </p>
              <p className="mt-4 text-steel text-balance">
                To achieve this, we rely on top quality, fair production, and an innovative online
                shop that enables creative team outfits across many sports. Spized India aims to be
                the go-to destination for personalised sportswear for teams, clubs, schools, and
                individual athletes across India.
              </p>
              <div className="mt-6 flex flex-wrap gap-4">
                <Link href="/shop">
                  <Button variant="primary" rightIcon={<ArrowRight size={16} />}>
                    Shop now
                  </Button>
                </Link>
                <Link href="/design-studio">
                  <Button variant="secondary" rightIcon={<ArrowRight size={16} />}>
                    Design in 3D
                  </Button>
                </Link>
              </div>
            </div>
            <div className="relative">
              <div
                className="rounded-2xl overflow-hidden shadow-2xl"
                style={{ aspectRatio: "4 / 3" }}
              >
                <Image
                  src="/images/team-photo.jpg"
                  alt="Spized team"
                  fill
                  className="object-cover"
                  priority
                />
              </div>
              <div
                className="absolute -bottom-3 -right-3 rounded-xl px-4 py-2 text-sm font-semibold text-navy shadow-lg"
                style={{ backgroundColor: BRAND.lime }}
              >
                Built for sport
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12">
            <Card className="p-6 bg-navy text-white">
              <Badge variant="lime" className="mb-3 inline-block">Vision</Badge>
              <h3 className="text-lg font-semibold text-white mb-3">A world where every team wears its own story</h3>
              <p className="text-white/80 text-sm leading-relaxed text-balance">
                We envision a world of sport where personalised sportswear is the norm — not just
                in professional sports, but for everyone who brings passion to amateur sport.
                Every team should be able to look and feel like a pro with their own custom kit.
              </p>
            </Card>
            <Card className="p-6">
              <Badge variant="lime" className="mb-3 inline-block">Mission</Badge>
              <h3 className="text-lg font-semibold text-navy mb-3">Redefining the sports gear market</h3>
              <p className="text-steel text-sm leading-relaxed text-balance">
                What is standard in professional sports, we make possible for everyone: custom kit
                that allows teams to visually shine. As athletes ourselves, we know the challenges
                of creating the perfect kit — so we support you with dedicated customer service,
                design advice, a flexible configurator, and financial benefits for your team.
              </p>
              <ul className="mt-4 space-y-2 text-sm text-steel">
                <li className="flex items-start gap-2">
                  <Check size={14} className="text-lime shrink-0 mt-0.5" />
                  Custom kit for every team, not just the top tier
                </li>
                <li className="flex items-start gap-2">
                  <Check size={14} className="text-lime shrink-0 mt-0.5" />
                  Simple design process with the 3D configurator
                </li>
                <li className="flex items-start gap-2">
                  <Check size={14} className="text-lime shrink-0 mt-0.5" />
                  Quality sportswear at fair prices
                </li>
              </ul>
            </Card>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-20 bg-light-grey">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-sm font-semibold uppercase tracking-widest text-navy/50">What we stand for</p>
            <h2 className="text-2xl font-bold text-navy">Our values</h2>
            <p className="mt-2 text-steel max-w-xl mx-auto text-balance">
              We know and understand the values of team sports: our path to success is always
              based on fair play and teamwork.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {VALUES.map((value) => (
              <Card key={value.title} hover className="p-5 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-navy/5">
                  <value.icon size={24} className="text-navy" />
                </div>
                <h3 className="text-base font-semibold text-navy">{value.title}</h3>
                <p className="mt-2 text-sm text-steel text-balance">{value.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Sports we cover */}
      <section className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-sm font-semibold uppercase tracking-widest text-navy/50">Across India</p>
            <h2 className="text-2xl font-bold text-navy">Sports we support</h2>
            <p className="mt-2 text-steel max-w-xl mx-auto text-balance">
              Custom sportswear for the games Indians play and love, from local academies to
              college teams and corporate squads.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SPORTS.map((sport) => (
              <Link key={sport.name} href={`/shop?category=${sport.name.toLowerCase().replace(" ", "-")}`}>
                <Card hover className="p-4 text-center h-full">
                  <h3 className="font-semibold text-navy">{sport.name}</h3>
                  <p className="text-xs text-steel mt-1">{sport.description}</p>
                  <ChevronRight size={14} className="inline mt-2 text-lime" />
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Team snapshot */}
      <section className="py-20 bg-navy text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <Badge variant="lime" className="mb-3 inline-block">The team</Badge>
            <h2 className="text-2xl font-bold">Developed by sports fans</h2>
            <p className="mt-2 text-white/70 max-w-xl mx-auto text-balance">
              We are a team that lives sport — and we built spized to make designing kit
              easy for every club, school, and player.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 gap-6">
            {TEAM_MEMBERS.map((member) => (
              <Card key={member.initials} className="p-5 bg-white/5 border-white/10 text-center">
                <div
                  className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full text-white font-bold text-xl"
                  style={{ backgroundColor: BRAND.lime }}
                >
                  {member.initials}
                </div>
                <h3 className="font-semibold text-white">{member.name}</h3>
                <p className="text-xs text-lime">{member.role}</p>
                <p className="mt-2 text-sm text-white/70 text-balance">{member.bio}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Trust / how we work */}
      <section className="py-20 bg-light-grey">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-sm font-semibold uppercase tracking-widest text-navy/50">Why teams choose us</p>
            <h2 className="text-2xl font-bold text-navy">Built for Indian teams</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: MapPin, title: "India-wide delivery", description: "Delivery across India. Timeline depends on your location and order type." },
              { icon: Truck, title: "Tracked orders", description: "Follow your order from production to dispatch, then to your doorstep." },
              { icon: RefreshCw, title: "Quality checks", description: "Every design is reviewed before production so the kit matches your brief." },
              { icon: Shield, title: "Secure checkout", description: "Pay securely with UPI, card, and net banking. We never store card details." },
            ].map((item) => (
              <Card key={item.title} hover className="p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-navy/5">
                    <item.icon size={20} className="text-navy" />
                  </div>
                  <h3 className="font-semibold text-navy">{item.title}</h3>
                </div>
                <p className="text-sm text-steel text-balance">{item.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-navy relative overflow-hidden">
        <div className="absolute inset-0" style={{ backgroundImage: `url('/images/contact-hero.jpg')`, backgroundSize: "cover", backgroundPosition: "center" }}>
          <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, rgba(16,27,45,0.92) 0%, rgba(16,27,45,0.4) 100%)" }} />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <Badge variant="lime" className="mb-4 inline-block">Get in touch</Badge>
            <h2 className="text-3xl font-bold text-white">Ready to design your kit?</h2>
            <p className="mt-3 text-lg text-white/70 text-balance">
              Whether you are a club, team, school, or individual athlete — talk to us and we will
              help you create the right kit.
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
              <Link href="/contact">
                <Button variant="secondary" size="lg" rightIcon={<ArrowRight size={16} />}>
                  Contact us
                </Button>
              </Link>
              <Link href="/for-teams">
                <Button size="lg" className="bg-white text-navy hover:brightness-110">
                  For Teams
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer snippet reuse */}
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
