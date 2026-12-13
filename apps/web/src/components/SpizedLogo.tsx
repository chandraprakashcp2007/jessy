// Spized brand lockup, drawn as inline SVG from the mark in the official logo:
// three slanted speed bars forming the "s" glyph, followed by the lowercase wordmark.
// Inline SVG keeps it crisp at every size and lets it inherit the surrounding colour.

import { cn } from "@/lib/ui";

export function SpizedMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("h-8 w-8", className)} role="img" aria-label="Spized">
      {/* Two long speed slashes with a short bar between them: the Spized "s" mark. */}
      <path d="M6 14.4 19.2 2.8h14.6L20.6 14.4H6Z" fill="currentColor" />
      <path d="M14.4 20.2h8.8l-4.2 5.4h-8.8l4.2-5.4Z" fill="currentColor" opacity="0.5" />
      <path d="M6 37.2 19.2 25.6h14.6L20.6 37.2H6Z" fill="currentColor" />
    </svg>
  );
}

export function SpizedLogo({
  className,
  markClassName,
  wordmarkClassName,
  suffix,
}: {
  className?: string;
  markClassName?: string;
  wordmarkClassName?: string;
  /** Optional smaller qualifier after the wordmark, e.g. "India". */
  suffix?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <SpizedMark className={markClassName} />
      <span
        className={cn(
          "text-[1.45rem] font-black lowercase leading-none tracking-[-0.045em]",
          wordmarkClassName
        )}
      >
        spized
      </span>
      {suffix && (
        <span className="ml-0.5 text-[0.8rem] font-semibold uppercase tracking-[0.14em] opacity-60">
          {suffix}
        </span>
      )}
    </span>
  );
}
