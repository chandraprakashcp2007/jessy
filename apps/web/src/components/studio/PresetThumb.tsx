"use client";

// Small, honest swatch of a design preset: the same colours and pattern family that
// applying the preset writes into the 3D scene, drawn as a raglan-sleeve jersey.
// (The 3D viewport is the real preview; this is only the library thumbnail.)

import { useId } from "react";
import type { DesignPreset } from "@/lib/studio/presets";

/** Torso between the two raglan seams. */
const BODY = "M43 9 Q50 19 57 9 L66 41 L66 93 Q50 98 34 93 L34 41 Z";
const LEFT_SLEEVE = "M43 9 Q31 9 21 23 L12 45 L27 60 L34 41 Z";
const RIGHT_SLEEVE = "M57 9 Q69 9 79 23 L88 45 L73 60 L66 41 Z";
const COLLAR = "M43 9 Q50 19 57 9 L58 13 Q50 24 42 13 Z";
const HEM = "M34 89 Q50 94 66 89 L66 93 Q50 98 34 93 Z";

export function PresetThumb({
  preset,
  className,
}: {
  preset: DesignPreset;
  className?: string;
}) {
  const raw = useId();
  const uid = raw.replace(/[^a-zA-Z0-9]/g, "");
  const { colours, pattern, gradient } = preset;
  const baseFill = gradient?.enabled ? `url(#grad-${uid})` : colours.primary;
  const overlayOpacity = gradient?.enabled ? 0.42 : 0.94;

  return (
    <svg viewBox="0 0 100 112" className={className} role="img" aria-label={`${preset.name} preview`}>
      <defs>
        {gradient?.enabled && (
          <linearGradient
            id={`grad-${uid}`}
            x1="0%"
            y1="0%"
            x2={gradient.direction === "horizontal" || gradient.direction === "diagonal" ? "100%" : "0%"}
            y2="100%"
          >
            <stop offset="0%" stopColor={gradient.from} />
            <stop offset="100%" stopColor={gradient.to} />
          </linearGradient>
        )}
        <linearGradient id={`shade-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.26" />
          <stop offset="42%" stopColor="#ffffff" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.26" />
        </linearGradient>
        <clipPath id={`clip-${uid}`}>
          <path d={BODY} />
        </clipPath>
        <clipPath id={`sleeve-clip-${uid}`}>
          <path d={LEFT_SLEEVE} />
          <path d={RIGHT_SLEEVE} />
        </clipPath>
        <pattern id={`pat-${uid}`} width="16" height="16" patternUnits="userSpaceOnUse">
          {pattern === "stripes" && <rect width="7" height="16" fill={colours.secondary} />}
          {pattern === "pinstripe" && <rect width="2" height="16" fill={colours.secondary} />}
          {pattern === "hoops" && <rect width="16" height="7" fill={colours.secondary} />}
          {pattern === "diagonal" && <path d="M-4 16 L8 -4 L14 -4 L2 16 Z" fill={colours.secondary} />}
          {pattern === "chevron" && (
            <path d="M0 11 L8 4 L16 11" fill="none" stroke={colours.secondary} strokeWidth="3" />
          )}
          {pattern === "streaks" && (
            <>
              <path d="M-3 15 L9 -3 L14 -3 L2 15 Z" fill={colours.secondary} opacity="0.95" />
              <path d="M-9 19 L7 -7 L10 -7 L-6 19 Z" fill="#ffffff" opacity="0.45" />
              <path d="M7 19 L19 -1 L21 -1 L9 19 Z" fill={colours.secondary} opacity="0.55" />
            </>
          )}
          {pattern === "sash" && <path d="M-6 18 L6 -2 L13 -2 L1 18 Z" fill={colours.secondary} />}
          {pattern === "dots" && <circle cx="5" cy="5" r="2.2" fill={colours.secondary} />}
          {pattern === "geometric" && (
            <>
              <rect width="8" height="8" fill={colours.secondary} />
              <rect x="8" y="8" width="8" height="8" fill={colours.secondary} />
            </>
          )}
          {pattern === "abstract" && (
            <>
              <circle cx="5" cy="6" r="5" fill={colours.secondary} opacity="0.8" />
              <ellipse cx="13" cy="13" rx="4" ry="2.6" fill={colours.secondary} opacity="0.55" />
            </>
          )}
          {pattern === "camouflage" && (
            <>
              <ellipse cx="5" cy="6" rx="6" ry="4" fill={colours.secondary} />
              <ellipse cx="13" cy="12" rx="5.5" ry="3.6" fill="#1B3A2B" />
            </>
          )}
        </pattern>
        <filter id={`shadow-${uid}`} x="-25%" y="-15%" width="150%" height="135%">
          <feDropShadow dx="0" dy="1.6" stdDeviation="1.5" floodColor="#0B1220" floodOpacity="0.22" />
        </filter>
      </defs>

      <g filter={`url(#shadow-${uid})`}>
        {/* Navy raglan sleeves with the chevron stripes of a match kit. */}
        <path d={LEFT_SLEEVE} fill={colours.sleeve} />
        <path d={RIGHT_SLEEVE} fill={colours.sleeve} />
        <g clipPath={`url(#sleeve-clip-${uid})`} stroke={colours.secondary} strokeWidth="3" strokeLinecap="butt">
          <path d="M36 15 L25 28" />
          <path d="M40 23 L29 36" opacity="0.75" />
          <path d="M64 15 L75 28" />
          <path d="M60 23 L71 36" opacity="0.75" />
        </g>

        {/* Torso print, clipped to the body. */}
        <path d={BODY} fill={baseFill} />
        {pattern !== "solid" && (
          <g clipPath={`url(#clip-${uid})`} opacity={overlayOpacity}>
            <rect width="100" height="112" fill={`url(#pat-${uid})`} />
          </g>
        )}

        {/* Lit/shaded volume over the whole jersey. */}
        <path d={`${BODY} ${LEFT_SLEEVE} ${RIGHT_SLEEVE}`} fill={`url(#shade-${uid})`} opacity="0.5" />

        {/* Collar, hem and stitching keep the swatch readable at thumbnail size. */}
        <path d={COLLAR} fill={colours.collar} />
        <path d="M44 10.5 Q50 18 56 10.5" fill="none" stroke="#ffffff" strokeOpacity="0.75" strokeWidth="1.1" />
        <path d={HEM} fill={colours.secondary} opacity="0.9" />
        <path
          d={`${BODY} ${LEFT_SLEEVE} ${RIGHT_SLEEVE}`}
          fill="none"
          stroke="#101B2D"
          strokeOpacity="0.18"
          strokeWidth="0.8"
        />
      </g>
    </svg>
  );
}
