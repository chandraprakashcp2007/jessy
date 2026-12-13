"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SpizedLogo } from "./SpizedLogo";
import { NewsletterForm } from "./NewsletterForm";
import { useLocale } from "@/lib/locale-context";

const COLUMNS = [
  {
    titleKey: "footer.shop",
    links: [
      { labelKey: "footer.allProducts", href: "/shop" },
      { labelKey: "nav.cricket", href: "/shop?category=cricket" },
      { labelKey: "nav.football", href: "/shop?category=football" },
      { labelKey: "footer.trainingWear", href: "/shop?category=training-wear" },
      { labelKey: "footer.accessories", href: "/shop?category=accessories" },
    ],
  },
  {
    titleKey: "footer.create",
    links: [
      { labelKey: "nav.designStudio", href: "/design-studio" },
      { labelKey: "nav.aiDesign", href: "/ai-design" },
      { labelKey: "nav.voice", href: "/voice-assistant" },
      { labelKey: "nav.forTeams", href: "/for-teams" },
      { labelKey: "nav.forOrganisations", href: "/for-organisations" },
    ],
  },
  {
    titleKey: "footer.support",
    links: [
      { labelKey: "footer.help", href: "/help" },
      { labelKey: "footer.privacy", href: "/privacy-policy" },
      { labelKey: "footer.terms", href: "/terms-of-service" },
      { labelKey: "account.orders", href: "/orders" },
    ],
  },
  {
    titleKey: "footer.company",
    links: [
      { labelKey: "footer.about", href: "/about" },
      { labelKey: "footer.careers", href: "/careers" },
      { labelKey: "action.account", href: "/account" },
      { labelKey: "action.cart", href: "/cart" },
    ],
  },
];

export function Footer() {
  const { t } = useLocale();

  return (
    <footer className="relative overflow-hidden bg-ink-900 text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0 radial-volt opacity-60" />
      <div aria-hidden className="pointer-events-none absolute inset-0 grid-lines opacity-40" />

      <div className="relative shell pt-16 sm:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_2.6fr]">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5" aria-label="Spized India home">
              <SpizedLogo markClassName="h-8 w-8 text-white" wordmarkClassName="text-white" suffix="India" />
            </Link>
            <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-white/50">{t("footer.tagline")}</p>

            <div className="mt-6 max-w-sm">
              <p className="eyebrow text-white/40">{t("footer.join")}</p>
              <div className="mt-3">
                <NewsletterForm />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {COLUMNS.map((column) => (
              <div key={column.titleKey}>
                <h4 className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35">
                  {t(column.titleKey)}
                </h4>
                <ul className="mt-4 space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.labelKey}>
                      <Link
                        href={link.href}
                        className="group inline-flex items-center gap-1 text-[13px] text-white/60 transition-colors hover:text-white"
                      >
                        {t(link.labelKey)}
                        <ArrowUpRight size={11} className="opacity-0 transition group-hover:opacity-60" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-16 flex flex-col items-start justify-between gap-4 border-t border-white/10 py-6 sm:flex-row sm:items-center">
          <p className="text-[11px] text-white/35">
            © {new Date().getFullYear()} Spized India. {t("footer.rights")}
          </p>
          <div className="flex items-center gap-4 text-[11px] text-white/40">
            {[
              { name: "Instagram", href: "https://www.instagram.com/spized" },
              { name: "Facebook", href: "https://www.facebook.com/spized" },
              { name: "YouTube", href: "https://www.youtube.com/@spized" },
              { name: "WhatsApp", href: "https://wa.me/919876543210" },
            ].map((s) => (
              <a
                key={s.name}
                href={s.href}
                target="_blank"
                rel="noreferrer noopener"
                className="transition-colors hover:text-white"
              >
                {s.name}
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="relative select-none overflow-hidden" aria-hidden>
        <p className="translate-y-[12%] whitespace-nowrap text-center font-display text-[22vw] font-black leading-[0.72] tracking-tightest text-white/[0.04]">
          SPIZED
        </p>
      </div>
    </footer>
  );
}
