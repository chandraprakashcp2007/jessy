import Link from "next/link";
import { ReplayIntroButton } from "@/components/intro/ReplayIntroButton";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Sparkles,
  Mic,
  Layers,
  Users,
  Move3d,
  ScanLine,
  ClipboardList,
  ShieldCheck,
  Truck,
  Ruler,
} from "lucide-react";
import { Reveal } from "./home/Reveal";
import { ProductTabs } from "./home/ProductTabs";
import { Footer } from "./Footer";
import { FABRICS } from "@/lib/studio/config";
import type { ApiProduct } from "@/lib/api-client";

const CRICKET: ApiProduct = {
  id: "1",
  name: "Pro Cricket Jersey — Navy",
  slug: "pro-cricket-jersey-navy",
  description: "Competition-grade cotton-poly jersey in navy with crew neck and reinforced stitching.",
  shortDescription: "Navy cricket jersey",
  category: "Cricket",
  categorySlug: "cricket",
  manufacturer: "Spized Sports",
  version: "2024",
  fit: "Regular",
  fabric: "65% cotton, 35% polyester",
  construction: "Single jersey, rib cuffs",
  features: ["Moisture-wicking", "Crew neck", "Reinforced stitching", "Team customisable"],
  basePrice: 1899,
  compareAtPrice: undefined,
  priceTiers: [{ minQuantity: 1, maxQuantity: 1, unitPrice: 1899 }],
  badges: ["Featured"],
  isCustomisable: true,
  requiresTailoring: false,
  rating: 4.6,
  reviewCount: 128,
  colours: [{ name: "Navy", hex: "#101B2D" }],
  sizes: ["S", "M", "L", "XL", "XXL"],
  sizeChart: [
    { size: "S", chestCm: 91, waistCm: 71, lengthCm: 61 },
    { size: "M", chestCm: 97, waistCm: 76, lengthCm: 64 },
    { size: "L", chestCm: 102, waistCm: 81, lengthCm: 66 },
    { size: "XL", chestCm: 108, waistCm: 86, lengthCm: 68 },
    { size: "XXL", chestCm: 114, waistCm: 91, lengthCm: 70 },
  ],
  sampleEligible: true,
  images: [{ url: "/images/pro-cricket-jersey-navy.jpg", alt: "Pro Cricket Jersey — Navy", isPrimary: true }],
  isFeatured: true,
  isBestSeller: false,
  stockStatus: "In Stock",
  hasSizeChart: true,
};

const FOOTBALL: ApiProduct = {
  id: "2",
  name: "Action Football Kit — Green",
  slug: "action-football-kit-green",
  description: "Lightweight football kit in green with breathable mesh panels and side piping.",
  shortDescription: "Green football kit",
  category: "Football",
  categorySlug: "football",
  manufacturer: "Spized Sports",
  version: "2024",
  fit: "Slim",
  fabric: "100% polyester",
  construction: "Engineered mesh, heat-sealed edges",
  features: ["Mesh ventilation", "Slim fit", "Side piping", "Team customisable"],
  basePrice: 2199,
  compareAtPrice: undefined,
  priceTiers: [{ minQuantity: 1, maxQuantity: 1, unitPrice: 2199 }],
  badges: ["Featured"],
  isCustomisable: true,
  requiresTailoring: false,
  rating: 4.5,
  reviewCount: 94,
  colours: [{ name: "Green", hex: "#38A169" }],
  sizes: ["XS", "S", "M", "L", "XL"],
  sizeChart: [
    { size: "XS", chestCm: 86, waistCm: 66, lengthCm: 62 },
    { size: "S", chestCm: 91, waistCm: 71, lengthCm: 64 },
    { size: "M", chestCm: 97, waistCm: 76, lengthCm: 66 },
    { size: "L", chestCm: 102, waistCm: 81, lengthCm: 68 },
    { size: "XL", chestCm: 108, waistCm: 86, lengthCm: 70 },
  ],
  sampleEligible: true,
  images: [{ url: "/images/action-football-kit-green.jpg", alt: "Action Football Kit — Green", isPrimary: true }],
  isFeatured: true,
  isBestSeller: false,
  stockStatus: "In Stock",
  hasSizeChart: true,
};

const BASKETBALL: ApiProduct = {
  id: "3",
  name: "Street Basketball Jersey — Black",
  slug: "street-basketball-jersey-black",
  description: "Bold street-style basketball jersey in black with team-colour pipings and a relaxed fit.",
  shortDescription: "Black street basketball jersey",
  category: "Basketball",
  categorySlug: "basketball",
  manufacturer: "Spized Sports",
  version: "2024",
  fit: "Regular",
  fabric: "Air-knit polyester",
  construction: "Mesh main, mesh side panels",
  features: ["Breathable mesh", "Team-colour pipings", "Loose fit", "Team customisable"],
  basePrice: 1499,
  compareAtPrice: undefined,
  priceTiers: [{ minQuantity: 1, maxQuantity: 1, unitPrice: 1499 }],
  badges: ["Featured"],
  isCustomisable: true,
  requiresTailoring: false,
  rating: 4.4,
  reviewCount: 76,
  colours: [{ name: "Black", hex: "#242B35" }],
  sizes: ["S", "M", "L", "XL"],
  sizeChart: [
    { size: "S", chestCm: 94, waistCm: 74, lengthCm: 64 },
    { size: "M", chestCm: 100, waistCm: 80, lengthCm: 66 },
    { size: "L", chestCm: 106, waistCm: 86, lengthCm: 68 },
    { size: "XL", chestCm: 112, waistCm: 92, lengthCm: 70 },
  ],
  sampleEligible: true,
  images: [{ url: "/images/street-basketball-jersey-black.jpg", alt: "Street Basketball Jersey — Black", isPrimary: true }],
  isFeatured: true,
  isBestSeller: false,
  stockStatus: "In Stock",
  hasSizeChart: true,
};

const TRAINING: ApiProduct = {
  id: "4",
  name: "Elite Training Tee — Heather Grey",
  slug: "elite-training-tee-heather",
  description: "Everyday training tee in heather grey with a tailored fit and moisture management.",
  shortDescription: "Heather grey training tee",
  category: "Training Wear",
  categorySlug: "training-wear",
  manufacturer: "Spized Sports",
  version: "2024",
  fit: "Tailored",
  fabric: "100% polyester",
  construction: "Double knit, rib collar",
  features: ["Moisture management", "Rib collar", "Tailored fit"],
  basePrice: 599,
  compareAtPrice: undefined,
  priceTiers: [{ minQuantity: 1, maxQuantity: 1, unitPrice: 599 }],
  badges: [],
  isCustomisable: false,
  requiresTailoring: false,
  rating: 4.5,
  reviewCount: 205,
  colours: [{ name: "Heather Grey", hex: "#B2B5B7" }],
  sizes: ["XS", "S", "M", "L", "XL", "XXL"],
  sizeChart: [
    { size: "XS", chestCm: 88, waistCm: 68, lengthCm: 62 },
    { size: "S", chestCm: 92, waistCm: 72, lengthCm: 64 },
    { size: "M", chestCm: 97, waistCm: 77, lengthCm: 66 },
    { size: "L", chestCm: 102, waistCm: 82, lengthCm: 68 },
    { size: "XL", chestCm: 108, waistCm: 87, lengthCm: 70 },
    { size: "XXL", chestCm: 113, waistCm: 92, lengthCm: 72 },
  ],
  sampleEligible: false,
  images: [{ url: "/images/elite-training-tee-heather.jpg", alt: "Elite Training Tee — Heather Grey", isPrimary: true }],
  isFeatured: true,
  isBestSeller: false,
  stockStatus: "In Stock",
  hasSizeChart: true,
};

const TOWEL: ApiProduct = {
  id: "5",
  name: "Ultra Absorbency Sports Towel",
  slug: "ultra-absorbency-towel",
  description: "Quick-dry sports towel with microfibre surface and a compact carrying pouch.",
  shortDescription: "Blue sports towel",
  category: "Accessories",
  categorySlug: "accessories",
  manufacturer: "Spized Accessories",
  version: "2024",
  fit: "One size",
  fabric: "Microfibre",
  construction: "Sewn hem, stitched pocket",
  features: ["Quick-dry", "Compact pouch", "Lightweight", "Washable"],
  basePrice: 349,
  compareAtPrice: undefined,
  priceTiers: [{ minQuantity: 1, maxQuantity: 1, unitPrice: 349 }],
  badges: ["Best Seller"],
  isCustomisable: false,
  requiresTailoring: false,
  rating: 4.3,
  reviewCount: 88,
  colours: [{ name: "Blue", hex: "#2B6CB0" }],
  sizes: ["One Size"],
  sizeChart: [{ size: "One Size", chestCm: 0, waistCm: 0, lengthCm: 75 }],
  sampleEligible: false,
  images: [{ url: "/images/ultra-absorbency-towel.jpg", alt: "Ultra Absorbency Sports Towel", isPrimary: true }],
  isFeatured: false,
  isBestSeller: true,
  stockStatus: "In Stock",
  hasSizeChart: false,
};

const SOCKS: ApiProduct = {
  id: "6",
  name: "Team Grip Sports Socks (Pair)",
  slug: "team-grip-sports-socks",
  description: "Cushioned team sports socks in white with grip heel and toe for court and field.",
  shortDescription: "White sports socks",
  category: "Accessories",
  categorySlug: "accessories",
  manufacturer: "Spized Accessories",
  version: "2024",
  fit: "One size",
  fabric: "Cotton / nylon blend",
  construction: "Cushioned sole, rib arch",
  features: ["Grip heel & toe", "Cushioned sole", "Durable heel", "Pair"],
  basePrice: 199,
  compareAtPrice: undefined,
  priceTiers: [{ minQuantity: 1, maxQuantity: 1, unitPrice: 199 }],
  badges: ["Best Seller"],
  isCustomisable: false,
  requiresTailoring: false,
  rating: 4.2,
  reviewCount: 56,
  colours: [{ name: "White", hex: "#FFFFFF" }],
  sizes: ["One Size"],
  sizeChart: [{ size: "One Size", chestCm: 0, waistCm: 0, lengthCm: 25 }],
  sampleEligible: false,
  images: [{ url: "/images/team-grip-sports-socks.jpg", alt: "Team Grip Sports Socks (Pair)", isPrimary: true }],
  isFeatured: false,
  isBestSeller: true,
  stockStatus: "In Stock",
  hasSizeChart: false,
};

const KABADDI: ApiProduct = {
  id: "7",
  name: "Kabaddi Competition Kit — Blue",
  slug: "kabaddi-competition-kit-blue",
  description: "Competition kabaddi kit in blue with reinforced shoulders and a durable Indian-standard cut.",
  shortDescription: "Blue kabaddi kit",
  category: "Kabaddi",
  categorySlug: "kabaddi",
  manufacturer: "Spized Sports",
  version: "2024",
  fit: "Regular",
  fabric: "65% cotton, 35% polyester",
  construction: "Single jersey, reinforced shoulders",
  features: ["Reinforced shoulders", "Competition cut", "Team customisable", "Breathable"],
  basePrice: 1199,
  compareAtPrice: undefined,
  priceTiers: [{ minQuantity: 1, maxQuantity: 1, unitPrice: 1199 }],
  badges: [],
  isCustomisable: true,
  requiresTailoring: false,
  rating: 4.2,
  reviewCount: 23,
  colours: [{ name: "Blue", hex: "#2B6CB0" }],
  sizes: ["S", "M", "L", "XL"],
  sizeChart: [
    { size: "S", chestCm: 92, waistCm: 74, lengthCm: 70 },
    { size: "M", chestCm: 98, waistCm: 80, lengthCm: 72 },
    { size: "L", chestCm: 104, waistCm: 86, lengthCm: 74 },
    { size: "XL", chestCm: 110, waistCm: 92, lengthCm: 76 },
  ],
  sampleEligible: true,
  images: [{ url: "/images/kabaddi-competition-kit-blue.jpg", alt: "Kabaddi Competition Kit — Blue", isPrimary: true }],
  isFeatured: false,
  isBestSeller: true,
  stockStatus: "In Stock",
  hasSizeChart: true,
};

const VOLLEYBALL: ApiProduct = {
  id: "8",
  name: "Volleyball Match Jersey — White",
  slug: "volleyball-match-jersey-white",
  description: "Match volleyball jersey in white with breathable side panels and numbered sleeve options.",
  shortDescription: "White volleyball jersey",
  category: "Volleyball",
  categorySlug: "volleyball",
  manufacturer: "Spized Sports",
  version: "2024",
  fit: "Slim",
  fabric: "Air-knit polyester",
  construction: "Mesh main, mesh side panels",
  features: ["Breathable side panels", "Numbered sleeves", "Team customisable", "Slim fit"],
  basePrice: 1299,
  compareAtPrice: undefined,
  priceTiers: [{ minQuantity: 1, maxQuantity: 1, unitPrice: 1299 }],
  badges: [],
  isCustomisable: true,
  requiresTailoring: false,
  rating: 4.3,
  reviewCount: 41,
  colours: [{ name: "White", hex: "#FFFFFF" }],
  sizes: ["XS", "S", "M", "L", "XL"],
  sizeChart: [
    { size: "XS", chestCm: 86, waistCm: 66, lengthCm: 60 },
    { size: "S", chestCm: 91, waistCm: 71, lengthCm: 62 },
    { size: "M", chestCm: 97, waistCm: 76, lengthCm: 64 },
    { size: "L", chestCm: 102, waistCm: 81, lengthCm: 66 },
    { size: "XL", chestCm: 108, waistCm: 86, lengthCm: 68 },
  ],
  sampleEligible: true,
  images: [{ url: "/images/volleyball-match-jersey-white.jpg", alt: "Volleyball Match Jersey — White", isPrimary: true }],
  isFeatured: false,
  isBestSeller: true,
  stockStatus: "In Stock",
  hasSizeChart: true,
};

const FEATURED_PRODUCTS = [CRICKET, FOOTBALL, BASKETBALL, TRAINING];
const BEST_SELLERS = [TOWEL, SOCKS, KABADDI, VOLLEYBALL];

const SPORTS_CATEGORIES = [
  { name: "Cricket", tagline: "Match whites to coloured kits", image: "/images/pro-cricket-jersey-navy.jpg", href: "/shop?category=cricket" },
  { name: "Football", tagline: "Kits built for ninety minutes", image: "/images/action-football-kit-green.jpg", href: "/shop?category=football" },
  { name: "Basketball", tagline: "Court-ready mesh and piping", image: "/images/street-basketball-jersey-black.jpg", href: "/shop?category=basketball" },
  { name: "Volleyball", tagline: "Light fabric, free movement", image: "/images/volleyball-match-jersey-white.jpg", href: "/shop?category=volleyball" },
  { name: "Kabaddi", tagline: "Reinforced for the mat", image: "/images/kabaddi-competition-kit-blue.jpg", href: "/shop?category=kabaddi" },
  { name: "Badminton", tagline: "Fast, breathable, sharp", image: "/images/badminton-training-jersey-red.jpg", href: "/shop?category=badminton" },
  { name: "Kho Kho", tagline: "Track tops that move", image: "/images/kho-kho-track-top-maroon.jpg", href: "/shop?category=kho-kho" },
  { name: "Training", tagline: "Everyday performance wear", image: "/images/elite-training-tee-heather.jpg", href: "/shop?category=training-wear" },
];

const TESTIMONIALS = [
  {
    quote: "We ordered custom jerseys for our U16 team and the quality was outstanding. Every player got the right fit.",
    author: "Meera Rao",
    role: "Principal, DEO Central School",
  },
  {
    quote: "The 3D design studio made it easy to see our club colours before ordering. Less guesswork, more confidence.",
    author: "Rohan Iyer",
    role: "Captain, Metros Cricket Club",
  },
  {
    quote: "Support helped us collect sizes from 30 players in a single afternoon. A huge time-saver for our academy.",
    author: "Anita Desai",
    role: "Coach, Sunrise Badminton Academy",
  },
];

const MARQUEE = ["Cricket", "Football", "Basketball", "Kabaddi", "Volleyball", "Badminton", "Kho Kho", "Training"];

export function Homepage() {
  return (
    <main className="bg-ink-900 text-white">
      {/* ---------------------------------------------------------------- HERO */}
      <section className="relative min-h-[100svh] overflow-hidden grain">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            backgroundImage: "url('/images/sports-hero-bg.jpg')",
            backgroundSize: "cover",
            backgroundPosition: "center 35%",
            filter: "saturate(0.7) contrast(1.05)",
          }}
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-ink-900 via-ink-900/85 to-ink-900/30" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink-900 via-transparent to-ink-900/70" />
        <div aria-hidden className="pointer-events-none absolute inset-0 grid-lines opacity-30" />
        <div aria-hidden className="pointer-events-none absolute -right-40 top-10 h-[640px] w-[640px] rounded-full radial-volt" />

        <div className="relative shell grid min-h-[100svh] items-center gap-10 pb-36 pt-28 sm:pb-32 lg:grid-cols-[1.02fr_0.98fr] lg:pt-24">
          <div>
            <div className="flex animate-fade-up items-center gap-3">
              <span className="h-px w-10 bg-volt" />
              <span className="eyebrow text-volt">Custom sportswear · Made in India</span>
            </div>

            <h1 className="display-xl mt-6 animate-fade-up [animation-delay:80ms]">
              <span className="block text-white">Design</span>
              <span className="block text-white/40">your</span>
              <span className="block text-volt">game.</span>
            </h1>

            <p className="mt-7 max-w-md animate-fade-up text-[15px] leading-relaxed text-white/55 [animation-delay:160ms] sm:text-base">
              Build a match-ready jersey in a live 3D studio. Change colours, patterns, names and numbers.
              Start with one kit or kit out the whole squad.
            </p>

            <div className="mt-9 flex animate-fade-up flex-wrap items-center gap-3 [animation-delay:240ms]">
              <Link href="/design-studio" className="btn-volt">
                Design your jersey <ArrowRight size={16} />
              </Link>
              <Link href="/shop" className="btn-outline-light">
                Explore collection <ArrowUpRight size={16} />
              </Link>
              <ReplayIntroButton className="ml-1" />
            </div>

            <div className="mt-12 flex animate-fade-up flex-wrap items-center gap-x-7 gap-y-3 text-[11px] font-medium uppercase tracking-[0.16em] text-white/40 [animation-delay:320ms]">
              {[
                { icon: Move3d, label: "Live 3D preview" },
                { icon: Ruler, label: "Size charts" },
                { icon: Truck, label: "Tracked delivery" },
                { icon: ShieldCheck, label: "Quality checked" },
              ].map((item) => (
                <span key={item.label} className="inline-flex items-center gap-2">
                  <item.icon size={14} className="text-volt" />
                  {item.label}
                </span>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[560px]">
            <div
              aria-hidden
              className="pointer-events-none absolute -inset-10 rounded-full opacity-80 blur-3xl"
              style={{
                background:
                  "radial-gradient(50% 50% at 55% 45%, rgba(204,255,0,0.20) 0%, rgba(204,255,0,0.05) 45%, rgba(0,0,0,0) 72%)",
              }}
            />

            <Reveal>
              <div className="relative overflow-hidden rounded-[22px] border border-white/12 bg-ink-600 shadow-lift">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
                    <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
                    <span className="h-1.5 w-1.5 rounded-full bg-volt" />
                    <span className="ml-2 text-[9px] font-semibold uppercase tracking-[0.22em] text-white/35">
                      Kit preview
                    </span>
                  </div>
                  <span className="text-[9px] font-semibold uppercase tracking-[0.22em] text-volt">01 / 04</span>
                </div>

                <div className="group relative overflow-hidden">
                  <img
                    src="/images/3d-jersey-preview.jpg"
                    alt="Custom navy and lime sportswear polo on a studio mannequin"
                    className="aspect-[5/4] w-full object-cover transition duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-900/70 via-transparent to-transparent" />
                  <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/5" />

                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
                    <div>
                      <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-volt">Cricket pro jersey</p>
                      <p className="mt-1 font-display text-lg font-extrabold uppercase leading-none tracking-tight text-white">
                        Navy / volt 01
                      </p>
                      <p className="mt-1.5 text-[11px] text-white/50">Micro polyester · sublimated panels</p>
                    </div>
                    <Link
                      href="/design-studio"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-volt text-ink transition hover:brightness-110"
                      aria-label="Customise this kit in 3D"
                    >
                      <ArrowUpRight size={17} />
                    </Link>
                  </div>
                </div>
              </div>
            </Reveal>

            <div className="absolute -left-3 top-1/3 hidden -translate-y-1/2 rounded-xl border border-white/10 bg-ink-900/85 px-4 py-3 shadow-lift backdrop-blur sm:block">
              <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-white/35">Fabric</p>
              <p className="mt-1 text-[12px] font-semibold text-white">Dry-fit polyester</p>
              <div className="mt-2 flex gap-1">
                <span className="h-1 w-6 rounded-full bg-volt" />
                <span className="h-1 w-6 rounded-full bg-white/20" />
                <span className="h-1 w-6 rounded-full bg-white/20" />
              </div>
            </div>

            <div className="absolute -right-3 bottom-14 hidden rounded-xl border border-white/10 bg-ink-900/85 px-4 py-3 shadow-lift backdrop-blur sm:block">
              <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-white/35">Interactive studio</p>
              <p className="mt-1 flex items-center gap-2 text-[12px] text-white/85">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-volt" /> Rotate · zoom · customise
              </p>
            </div>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 border-y border-white/[0.07] bg-ink-900/60 backdrop-blur">
          <div className="shell grid grid-cols-2 divide-x divide-white/[0.07] sm:grid-cols-4">
            {[
              { value: "8", label: "Sports covered" },
              { value: "5", label: "Fabric finishes" },
              { value: "6", label: "Indian languages" },
              { value: "3D", label: "Design studio" },
            ].map((stat) => (
              <div key={stat.label} className="px-2 py-4 text-center sm:py-5">
                <p className="stat-number text-white">{stat.value}</p>
                <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.18em] text-white/35">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- MARQUEE */}
      <section className="overflow-hidden border-b border-white/[0.07] bg-ink-900 py-4">
        <div className="marquee-mask flex">
          <div className="flex w-max animate-marquee items-center gap-10 whitespace-nowrap pr-10">
            {[...MARQUEE, ...MARQUEE, ...MARQUEE, ...MARQUEE].map((sport, i) => (
              <span key={`${sport}-${i}`} className="flex items-center gap-10">
                <span className="font-display text-sm font-bold uppercase tracking-[0.28em] text-white/30">{sport}</span>
                <span className="h-1 w-1 rounded-full bg-volt/60" />
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- SPORTS */}
      <section className="relative shell py-20 sm:py-28">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow text-volt">01 — Sport</p>
              <h2 className="display-lg mt-4 max-w-xl">
                Every sport has
                <br />
                its own fit.
              </h2>
            </div>
            <Link href="/shop" className="link-underline text-white/70">
              Shop all sports <ArrowUpRight size={14} />
            </Link>
          </div>
        </Reveal>

        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {SPORTS_CATEGORIES.map((sport, index) => (
            <Reveal key={sport.name} delay={index * 40}>
              <Link href={sport.href} className="group relative block overflow-hidden rounded-xl border border-white/[0.07]">
                <div className="aspect-[4/5] overflow-hidden">
                  <img
                    src={sport.image}
                    alt={sport.name}
                    loading="lazy"
                    className="h-full w-full object-cover opacity-80 transition duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 group-hover:opacity-100"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/20 to-transparent" />
                <div className="absolute inset-x-4 bottom-4">
                  <p className="font-display text-lg font-bold uppercase tracking-tight text-white">{sport.name}</p>
                  <p className="mt-0.5 text-[11px] text-white/45 transition group-hover:text-volt/80">{sport.tagline}</p>
                </div>
                <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-ink-900/40 text-white/70 opacity-0 backdrop-blur transition group-hover:opacity-100">
                  <ArrowUpRight size={14} />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------------- COLLECTIONS */}
      <section className="border-t border-white/[0.07] bg-ink-800 py-20 sm:py-28">
        <div className="shell">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="eyebrow text-volt">02 — Collections</p>
                <h2 className="display-lg mt-4">Featured capsules.</h2>
              </div>
              <p className="max-w-sm text-[13px] leading-relaxed text-white/45">
                Ready-made ranges, or the starting point for your own design. Every customisable piece opens in the
                3D studio.
              </p>
            </div>
          </Reveal>

          <div className="mt-10 grid gap-3 lg:grid-cols-12">
            <Reveal className="lg:col-span-7" delay={0}>
              <Link href="/shop?category=cricket" className="editorial-card group block h-full">
                <div className="relative aspect-[16/11] overflow-hidden lg:aspect-[16/12]">
                  <img src="/images/pro-cricket-jersey-navy.jpg" alt="Cricket collection" className="h-full w-full object-cover opacity-90" />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink-900/95 via-ink-900/20 to-transparent" />
                </div>
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 sm:p-8">
                  <div>
                    <p className="eyebrow text-volt">Field collection</p>
                    <p className="mt-2 font-display text-2xl font-extrabold uppercase tracking-tight sm:text-3xl">Cricket matchday</p>
                    <p className="mt-1 max-w-sm text-[13px] text-white/50">Jerseys and kits built for long overs and longer days.</p>
                  </div>
                  <span className="hidden shrink-0 items-center gap-2 rounded-full bg-volt px-4 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-ink transition group-hover:bg-white sm:flex">
                    Shop <ArrowUpRight size={13} />
                  </span>
                </div>
              </Link>
            </Reveal>

            <div className="grid gap-3 lg:col-span-5">
              <Reveal delay={80}>
                <Link href="/shop?category=football" className="editorial-card group block">
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <img src="/images/action-football-kit-green.jpg" alt="Football collection" className="h-full w-full object-cover opacity-90" />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink-900/95 via-ink-900/10 to-transparent" />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                    <p className="eyebrow text-white/40">Pitch collection</p>
                    <p className="mt-1.5 font-display text-xl font-extrabold uppercase tracking-tight">Football kits</p>
                  </div>
                </Link>
              </Reveal>
              <Reveal delay={140}>
                <Link href="/for-teams" className="group relative block overflow-hidden rounded-2xl border border-volt/25 bg-gradient-to-br from-volt/[0.14] via-ink-600 to-ink-600 p-6">
                  <div className="flex items-start justify-between">
                    <Layers size={20} className="text-volt" />
                    <ArrowUpRight size={18} className="text-white/30 transition group-hover:text-volt" />
                  </div>
                  <p className="mt-8 font-display text-xl font-extrabold uppercase tracking-tight">Team kits, end to end</p>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-white/50">
                    Names, numbers, sizes and one shared design. Built for clubs, schools and academies.
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-volt">
                    Start a team order
                  </span>
                </Link>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- PRODUCTS */}
      <section className="shell py-20 sm:py-28">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow text-volt">03 — The line-up</p>
              <h2 className="display-lg mt-4">Built to perform.</h2>
            </div>
            <Link href="/shop" className="link-underline text-white/70">
              Full catalogue <ArrowUpRight size={14} />
            </Link>
          </div>
        </Reveal>
        <div className="mt-10">
          <ProductTabs
            tabs={[
              { id: "featured", label: "Featured", items: FEATURED_PRODUCTS },
              { id: "best", label: "Best sellers", items: BEST_SELLERS },
              { id: "custom", label: "Customisable", items: [...FEATURED_PRODUCTS, ...BEST_SELLERS].filter((p) => p.isCustomisable) },
            ]}
          />
        </div>
      </section>

      {/* --------------------------------------------------------------- STUDIO */}
      <section className="relative overflow-hidden border-y border-white/[0.07] bg-ink-800 py-20 sm:py-28">
        <div aria-hidden className="pointer-events-none absolute inset-0 radial-volt opacity-70" />
        <div className="relative shell grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <div className="relative">
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-ink-900 shadow-lift">
                <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
                  <span className="h-2 w-2 rounded-full bg-white/15" />
                  <span className="h-2 w-2 rounded-full bg-white/15" />
                  <span className="h-2 w-2 rounded-full bg-volt/70" />
                  <span className="ml-2 text-[10px] font-medium uppercase tracking-[0.2em] text-white/35">
                    Spized studio
                  </span>
                </div>
                <div className="relative aspect-[4/3] overflow-hidden">
                  <img src="/images/3d-jersey-preview.jpg" alt="3D jersey configurator" className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink-900/70 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/15 bg-ink-900/70 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70 backdrop-blur">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-volt" /> Live configurator
                  </div>
                </div>
              </div>

              <div className="absolute -right-3 -top-3 hidden rounded-xl border border-white/10 bg-ink-900/90 px-4 py-3 shadow-lift backdrop-blur sm:block">
                <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/35">Fabric</p>
                <p className="mt-1 text-[13px] font-semibold text-white">Micro polyester</p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={100}>
            <p className="eyebrow text-volt">04 — Design studio</p>
            <h2 className="display-lg mt-4">
              Your kit.
              <br />
              <span className="text-white/35">Down to the seam.</span>
            </h2>
            <p className="mt-5 max-w-md text-[14px] leading-relaxed text-white/50">
              A configurator that treats the garment as a garment. Panels, shoulders, collar, sleeves and cuffs are
              separate surfaces, so your colours and artwork sit on the cloth — not on a flat picture.
            </p>

            <ul className="mt-7 grid gap-3 sm:grid-cols-2">
              {[
                "Front, back and side views",
                "Player name and number",
                "Logo upload with placement",
                "Patterns, gradients and fabrics",
                "Shareable design links",
                "Save and reopen designs",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2 text-[13px] text-white/65">
                  <Check size={15} className="mt-0.5 shrink-0 text-volt" />
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/design-studio" className="btn-volt">
                Open the studio <ArrowRight size={16} />
              </Link>
              <Link href="/design-studio?product=football-jersey" className="btn-outline-light">
                Try football kit
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ----------------------------------------------------------- AI + VOICE */}
      <section className="shell py-20 sm:py-28">
        <Reveal>
          <div className="max-w-2xl">
            <p className="eyebrow text-volt">05 — Assistants</p>
            <h2 className="display-lg mt-4">Describe it. Say it.</h2>
            <p className="mt-4 text-[14px] leading-relaxed text-white/45">
              Two ways to start when the idea is clear but the controls are not. Both hand over a real design
              configuration to the studio.
            </p>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-3 lg:grid-cols-2">
          <Reveal>
            <Link
              href="/ai-design"
              className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-ink-600 p-6 transition-colors hover:border-white/20 sm:p-8"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-volt/10 text-volt">
                    <Sparkles size={18} />
                  </span>
                  <ArrowUpRight size={18} className="text-white/25 transition group-hover:text-volt" />
                </div>
                <h3 className="mt-8 font-display text-2xl font-extrabold uppercase tracking-tight">AI design assistant</h3>
                <p className="mt-3 max-w-sm text-[13.5px] leading-relaxed text-white/50">
                  Write a brief in plain language and get complete design directions with palettes and patterns.
                  Apply one to the 3D garment in a click.
                </p>
                <div className="mt-6 rounded-xl border border-white/10 bg-ink-900/70 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">Example brief</p>
                  <p className="mt-2 text-[13px] leading-relaxed text-white/65">
                    “Premium black and gold cricket jersey with lightning patterns, V-neck collar, team logo and
                    player number 18.”
                  </p>
                </div>
              </div>
              <span className="mt-7 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-volt">
                Open AI studio <ArrowRight size={14} />
              </span>
            </Link>
          </Reveal>

          <Reveal delay={80}>
            <Link
              href="/voice-assistant"
              className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-ink-600 p-6 transition-colors hover:border-white/20 sm:p-8"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-white">
                    <span className="absolute inset-0 animate-pulse-ring rounded-full border border-volt/40" />
                    <Mic size={18} />
                  </span>
                  <ArrowUpRight size={18} className="text-white/25 transition group-hover:text-volt" />
                </div>
                <h3 className="mt-8 font-display text-2xl font-extrabold uppercase tracking-tight">Voice customisation</h3>
                <p className="mt-3 max-w-sm text-[13.5px] leading-relaxed text-white/50">
                  Speak a change and watch the garment update. Colours, patterns, player numbers and camera views,
                  in English and Indian languages your browser supports.
                </p>
                <div className="mt-6 space-y-2">
                  {["“Change the jersey colour to blue.”", "“Add player number 18.”", "“Show the back.”"].map((line) => (
                    <p key={line} className="rounded-lg border border-white/10 bg-ink-900/70 px-3 py-2 text-[12px] text-white/55">
                      {line}
                    </p>
                  ))}
                </div>
              </div>
              <span className="mt-7 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-volt">
                Try voice studio <ArrowRight size={14} />
              </span>
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ---------------------------------------------------------------- TEAMS */}
      <section className="border-y border-white/[0.07] bg-ink-800 py-20 sm:py-28">
        <div className="shell">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.25fr] lg:items-center">
            <Reveal>
              <p className="eyebrow text-volt">06 — Teams & bulk</p>
              <h2 className="display-lg mt-4">
                One squad.
                <br />
                One look.
              </h2>
              <p className="mt-5 max-w-md text-[14px] leading-relaxed text-white/45">
                Build a team, add players, collect every size and number, and send one quotation request. Volume
                pricing is calculated as the squad grows.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/for-teams" className="btn-volt">
                  For teams <Users size={16} />
                </Link>
                <Link href="/for-organisations" className="btn-outline-light">
                  For organisations
                </Link>
              </div>
            </Reveal>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { step: "01", title: "Create the team", body: "Name the squad and pick the base design.", icon: Users },
                { step: "02", title: "Add the players", body: "Names, numbers and sizes per player.", icon: ClipboardList },
                { step: "03", title: "Lock the design", body: "Upload the logo and confirm colours.", icon: ScanLine },
                { step: "04", title: "Request a quote", body: "Bulk pricing and an order summary, ready to approve.", icon: Truck },
              ].map((item, i) => (
                <Reveal key={item.step} delay={i * 60}>
                  <div className="h-full rounded-xl border border-white/[0.08] bg-ink-900/60 p-5">
                    <div className="flex items-center justify-between">
                      <item.icon size={17} className="text-volt" />
                      <span className="font-display text-xs font-bold tracking-widest text-white/20">{item.step}</span>
                    </div>
                    <p className="mt-5 text-[14px] font-semibold text-white">{item.title}</p>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/40">{item.body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- HOW IT WORKS */}
      <section className="shell py-20 sm:py-28">
        <Reveal>
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.6fr]">
            <div>
              <p className="eyebrow text-volt">07 — Process</p>
              <h2 className="display-lg mt-4">
                From idea
                <br />
                to kit bag.
              </h2>
            </div>
            <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
              {[
                { title: "Design or choose", body: "Pick a product from the catalogue or open the 3D studio with a blank garment." },
                { title: "Customise", body: "Set panel colours, patterns and fabric. Add the team name, player names, numbers and logos." },
                { title: "Preview and save", body: "Check every angle, save the design to your account and share the link with the team." },
                { title: "Order and track", body: "Add to cart or request a team quote. Follow the order from production to delivery." },
              ].map((step, index) => (
                <Reveal key={step.title} delay={index * 60}>
                  <div className="group grid gap-3 py-6 sm:grid-cols-[56px_1fr_auto] sm:items-start">
                    <span className="font-display text-sm font-bold tracking-[0.2em] text-volt">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h3 className="font-display text-lg font-bold uppercase tracking-tight text-white">{step.title}</h3>
                      <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-white/40">{step.body}</p>
                    </div>
                    <ArrowRight size={16} className="hidden text-white/15 transition group-hover:translate-x-1 group-hover:text-volt sm:block" />
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* -------------------------------------------------------------- FABRIC */}
      <section className="border-t border-white/[0.07] bg-ink-800 py-20 sm:py-28">
        <div className="shell grid gap-12 lg:grid-cols-[1fr_1.15fr]">
          <Reveal>
            <p className="eyebrow text-volt">08 — Fabric & quality</p>
            <h2 className="display-lg mt-4">
              The cloth
              <br />
              is the kit.
            </h2>
            <p className="mt-5 max-w-sm text-[14px] leading-relaxed text-white/45">
              Choose a surface finish for the studio preview and the print. Each option changes the way light sits on
              the jersey, so what you approve is what you see.
            </p>
            <div className="mt-8 grid gap-3">
              {[
                { icon: ShieldCheck, title: "Reinforced seams", body: "Stitched for regular training and match use." },
                { icon: ScanLine, title: "Print-ready artwork", body: "Front and back artwork export from the studio workflow." },
                { icon: Ruler, title: "Honest sizing", body: "Published size charts in centimetres for every garment." },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-3">
                  <item.icon size={16} className="mt-0.5 text-volt" />
                  <div>
                    <p className="text-[13px] font-semibold text-white">{item.title}</p>
                    <p className="text-[12px] text-white/40">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal delay={100}>
            <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {FABRICS.map((fabric, index) => (
                <div key={fabric.id} className="group flex items-center gap-5 py-5">
                  <span className="font-display text-[11px] font-bold tracking-[0.2em] text-white/25">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="flex-1">
                    <p className="font-display text-base font-bold uppercase tracking-tight text-white">{fabric.name}</p>
                    <p className="mt-0.5 text-[12.5px] text-white/40">{fabric.note}</p>
                  </div>
                  <span
                    className="h-10 w-10 shrink-0 rounded-full border border-white/15 transition group-hover:scale-110"
                    style={{
                      background:
                        fabric.id === "mesh"
                          ? "repeating-linear-gradient(45deg, #2a2f38 0 2px, #14171f 2px 5px)"
                          : fabric.id === "sublimation"
                          ? "linear-gradient(135deg, #CCFF00, #1A1E27)"
                          : "linear-gradient(135deg, #3a4150, #14171f)",
                    }}
                  />
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* --------------------------------------------------------- TESTIMONIALS */}
      <section className="shell py-20 sm:py-28">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow text-volt">09 — On the ground</p>
              <h2 className="display-lg mt-4">Trusted by teams.</h2>
            </div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-white/30">Schools · Clubs · Academies</p>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-3 md:grid-cols-3">
          {TESTIMONIALS.map((testimonial, index) => (
            <Reveal key={testimonial.author} delay={index * 70}>
              <figure className="flex h-full flex-col justify-between rounded-2xl border border-white/[0.08] bg-ink-600 p-6">
                <div>
                  <span className="font-display text-4xl leading-none text-volt">“</span>
                  <blockquote className="mt-2 text-[14px] leading-relaxed text-white/70">{testimonial.quote}</blockquote>
                </div>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-white/10 pt-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-volt text-[12px] font-bold text-ink">
                    {testimonial.author.charAt(0)}
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-white">{testimonial.author}</p>
                    <p className="text-[11px] text-white/35">{testimonial.role}</p>
                  </div>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------------ CTA */}
      <section className="relative overflow-hidden border-t border-white/[0.07] bg-ink-800">
        <div aria-hidden className="pointer-events-none absolute inset-0 radial-volt" />
        <div aria-hidden className="pointer-events-none absolute inset-0 grid-lines opacity-30" />
        <div className="relative shell py-20 text-center sm:py-28">
          <Reveal>
            <p className="eyebrow text-volt">Ready when you are</p>
            <h2 className="display-xl mx-auto mt-5 max-w-4xl">
              Wear the
              <br />
              <span className="text-volt">idea.</span>
            </h2>
            <p className="mx-auto mt-6 max-w-md text-[14px] leading-relaxed text-white/45">
              Open the studio, build the first kit, and see it move before you order it.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link href="/design-studio" className="btn-volt">
                Start designing <ArrowRight size={16} />
              </Link>
              <Link href="/shop" className="btn-outline-light">
                Shop the collection
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <Footer />
    </main>
  );
}

