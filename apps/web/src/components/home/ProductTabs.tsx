"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Star } from "lucide-react";
import { cn, formatPrice } from "@/lib/ui";
import type { ApiProduct } from "@/lib/api-client";

type Tab = { id: string; label: string; items: ApiProduct[] };

function ProductTile({ product, index }: { product: ApiProduct; index: number }) {
  const primary = product.images?.find((img) => img.isPrimary) ?? product.images?.[0];
  const secondary = product.images?.find((img) => img !== primary);

  return (
    <Link
      href={`/product/${product.slug}`}
      className="group relative block overflow-hidden rounded-2xl border border-white/[0.07] bg-ink-600"
    >
      <div className="relative aspect-[4/5] overflow-hidden">
        {primary ? (
          <>
            <img
              src={primary.url}
              alt={primary.alt ?? product.name}
              loading={index < 4 ? "eager" : "lazy"}
              className="h-full w-full object-cover transition duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06] group-hover:opacity-0"
            />
            <img
              src={(secondary ?? primary).url}
              alt=""
              aria-hidden
              loading="lazy"
              className="absolute inset-0 h-full w-full scale-105 object-cover opacity-0 transition duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-100 group-hover:opacity-100"
            />
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-white/30">No image</div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/85 via-ink-900/10 to-transparent" />

        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {product.isBestSeller && (
            <span className="rounded-full bg-volt px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-ink">
              Best seller
            </span>
          )}
          {product.isCustomisable && (
            <span className="rounded-full border border-white/20 bg-ink-900/60 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-white/80 backdrop-blur">
              3D customisable
            </span>
          )}
        </div>

        <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-[10px] font-semibold uppercase tracking-[0.2em] text-volt/90">
              {product.category}
            </p>
            <h3 className="mt-1 line-clamp-2 text-[15px] font-semibold leading-snug text-white">{product.name}</h3>
          </div>
          <span className="flex h-9 w-9 shrink-0 translate-y-1 items-center justify-center rounded-full bg-white text-ink opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <ArrowUpRight size={16} />
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 px-3.5 py-3">
        <span className="font-display text-[15px] font-extrabold tracking-tight text-white">
          {formatPrice(product.basePrice)}
        </span>
        <span className="flex items-center gap-1 text-[11px] text-white/45">
          <Star size={11} fill="currentColor" className="text-volt" />
          {product.rating}
          <span className="text-white/25">({product.reviewCount})</span>
        </span>
      </div>
    </Link>
  );
}

export function ProductTabs({ tabs }: { tabs: Tab[] }) {
  const [active, setActive] = useState(tabs[0]?.id ?? "");
  const current = tabs.find((tab) => tab.id === active) ?? tabs[0];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActive(tab.id)}
            aria-pressed={active === tab.id}
            className={cn(
              "rounded-full border px-4 py-2 text-[11px] font-bold uppercase tracking-[0.16em] transition-all duration-300",
              active === tab.id
                ? "border-volt bg-volt text-ink"
                : "border-white/15 text-white/55 hover:border-white/40 hover:text-white"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(current?.items ?? []).map((product, index) => (
          <ProductTile key={`${current.id}-${product.id}`} product={product} index={index} />
        ))}
      </div>
    </div>
  );
}
