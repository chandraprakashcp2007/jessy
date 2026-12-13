"use client";

import { Play } from "lucide-react";
import { replayIntro } from "@/lib/intro";

/** Brings the brand film back on demand; it otherwise plays once per browser. */
export function ReplayIntroButton({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={replayIntro}
      className={`group inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-volt ${className}`}
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 transition group-hover:border-volt group-hover:text-volt group-active:scale-95">
        <Play size={11} className="translate-x-[1px]" />
      </span>
      Replay intro
    </button>
  );
}
