// Local design assistant for the Sportswear Studio.
//
// It turns a short brief ("aggressive navy cricket kit with lime accents") into four
// complete, applicable design presets: colour set, pattern, optional gradient and
// number/name. Everything is computed here from a keyword + colour-harmony ruleset,
// so it works without an external AI provider, an API key or a network connection —
// and every suggestion is a real config the 3D viewport renders, not a picture.
//
// When AI_API_KEY is configured on the backend (/ai/designs), that endpoint can be
// used for image-based generative concepts; this assistant is the always-available
// starting point.

import { PATTERNS, type ColourSet, type GradientDirection, type GradientSpec, type PatternId } from "./config";
import type { DesignPreset } from "./presets";

interface NamedColour {
  names: string[];
  hex: string;
}

/** Colour words people actually type, mapped to usable kit colours. */
export const COLOUR_WORDS: NamedColour[] = [
  { names: ["navy", "midnight"], hex: "#101B2D" },
  { names: ["royal blue", "royal", "blue"], hex: "#2B6CB0" },
  { names: ["sky", "light blue", "azure"], hex: "#63B3ED" },
  { names: ["teal", "turquoise"], hex: "#2C7A7B" },
  { names: ["green", "forest", "emerald"], hex: "#2F855A" },
  { names: ["lime", "neon", "volt", "fluorescent"], hex: "#C8F000" },
  { names: ["yellow", "gold", "mustard"], hex: "#D69E2E" },
  { names: ["orange", "amber", "sunset"], hex: "#ED8936" },
  { names: ["red", "crimson", "scarlet"], hex: "#E23A3A" },
  { names: ["maroon", "burgundy", "wine"], hex: "#7B1E28" },
  { names: ["pink", "magenta"], hex: "#D53F8C" },
  { names: ["purple", "violet"], hex: "#6B46C1" },
  { names: ["black", "charcoal", "dark"], hex: "#242B35" },
  { names: ["white", "ivory", "cream"], hex: "#FFFFFF" },
  { names: ["grey", "gray", "silver"], hex: "#9AA5B1" },
];

const SPORT_PATTERNS: Record<string, PatternId[]> = {
  cricket: ["streaks", "stripes", "pinstripe", "sash"],
  football: ["streaks", "stripes", "hoops", "sash"],
  soccer: ["streaks", "stripes", "hoops", "sash"],
  basketball: ["geometric", "chevron", "abstract", "solid"],
  kabaddi: ["chevron", "diagonal", "hoops", "solid"],
  volleyball: ["hoops", "diagonal", "dots", "solid"],
  running: ["diagonal", "gradient", "dots", "solid"],
  cycling: ["diagonal", "chevron", "sash", "gradient"],
  esports: ["geometric", "abstract", "chevron", "gradient"],
  badminton: ["diagonal", "dots", "hoops", "solid"],
  hockey: ["hoops", "stripes", "chevron", "solid"],
  gym: ["gradient", "abstract", "chevron", "solid"],
};

const MOOD_PATTERNS: Array<{ words: string[]; patterns: PatternId[] }> = [
  { words: ["retro", "vintage", "classic", "traditional"], patterns: ["hoops", "stripes", "sash", "solid"] },
  { words: ["bold", "aggressive", "strong", "power", "energy"], patterns: ["streaks", "chevron", "diagonal", "geometric"] },
  { words: ["minimal", "clean", "simple", "sleek", "modern"], patterns: ["solid", "pinstripe", "sash", "dots"] },
  { words: ["camouflage", "camo", "military", "army"], patterns: ["camouflage", "abstract", "geometric", "solid"] },
  { words: ["abstract", "artistic", "creative", "graffiti"], patterns: ["abstract", "geometric", "dots", "diagonal"] },
  { words: ["premium", "luxury", "elite", "pro"], patterns: ["sash", "pinstripe", "gradient", "solid"] },
];

/** Deterministic hash so the same brief always produces the same suggestions. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function isLight(hex: string): boolean {
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  // Relative luminance approximation — good enough to pick readable contrast colours.
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}

function mix(a: string, b: string, weight: number): string {
  const parse = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.replace("#", "").slice(i - 1, i + 1), 16));
  const [ar, ag, ab] = parse(a);
  const [br, bg, bb] = parse(b);
  const to = (x: number, y: number) =>
    Math.round(x * weight + y * (1 - weight))
      .toString(16)
      .padStart(2, "0");
  return `#${to(ar, br)}${to(ag, bg)}${to(ab, bb)}`.toUpperCase();
}

function kit(primary: string, secondary: string, extra: Partial<ColourSet> = {}): ColourSet {
  return {
    primary,
    secondary,
    sleeve: primary,
    collar: secondary,
    sidePanel: mix(primary, "#101B2D", 0.7),
    shoulder: primary,
    frontPanel: primary,
    backPanel: primary,
    ...extra,
  };
}

/** Resolves one colour name (any synonym above) to its kit hex, or null. */
export function colourHexFor(word: string): string | null {
  const lower = word.toLowerCase();
  const colour = COLOUR_WORDS.find((c) =>
    c.names.some((name) => name === lower || lower.includes(name))
  );
  return colour?.hex ?? null;
}

/** Pulls the first colour word from the brief, if any. */
function primaryFromBrief(text: string): string | null {
  for (const colour of COLOUR_WORDS) {
    if (colour.names.some((name) => text.includes(name))) return colour.hex;
  }
  return null;
}

/** A readable contrast colour for trim: white on dark kits, navy on light kits. */
function contrastFor(hex: string): string {
  return isLight(hex) ? "#101B2D" : "#FFFFFF";
}

function patternsFor(brief: string, seed: number): PatternId[] {
  const ordered: PatternId[] = [];
  for (const [sport, patterns] of Object.entries(SPORT_PATTERNS)) {
    if (brief.includes(sport)) ordered.push(...patterns);
  }
  for (const mood of MOOD_PATTERNS) {
    if (mood.words.some((w) => brief.includes(w))) ordered.push(...mood.patterns);
  }
  const fallback: PatternId[] = ["stripes", "sash", "geometric", "gradient", "chevron", "hoops"];
  const pool = ordered.length ? ordered : fallback;
  // Rotate the pool by the hash so different briefs lead with different patterns.
  const offset = seed % pool.length;
  const rotated = [...pool.slice(offset), ...pool.slice(0, offset)];
  // Keep the first occurrence of each pattern so suggestions stay distinct.
  return rotated.filter((p, i) => rotated.indexOf(p) === i);
}

const DESCRIPTIONS: Record<PatternId, string> = {
  solid: "clean single-colour body with contrast trim",
  stripes: "vertical stripes for a classic club look",
  pinstripe: "fine pinstripes that read sharp from a distance",
  hoops: "horizontal hoops in the traditional club style",
  diagonal: "diagonal speed lines that lean into motion",
  chevron: "chevron bands for an aggressive forward feel",
  sash: "a single bold sash across the chest",
  dots: "a dotted grid that looks modern and technical",
  gradient: "an all-over fade from the trim into the base",
  geometric: "a strong geometric block pattern",
  abstract: "layered abstract shapes for a statement kit",
  streaks: "angular printed shards for a modern match-kit look",
  camouflage: "a camouflage print for an outdoor look",
};

/**
 * Produces four suggestions for a brief. The first follows the brief closely; the
 * others vary the secondary colour, pattern and gradient so the user has real choices.
 */
export function suggestDesigns(brief: string, limit = 4, baseNumber = "7"): DesignPreset[] {
  const text = brief.toLowerCase().trim();
  const seed = hash(text || "spized");
  const palette = primaryFromBrief(text);
  const primary = palette ?? ["#101B2D", "#2B6CB0", "#2F855A", "#242B35", "#7B1E28"][seed % 5];
  const contrast = contrastFor(primary);
  const patterns = patternsFor(text, seed);

  const accentChoices = text.includes("lime") || text.includes("neon")
    ? ["#C8F000", "#FFFFFF", "#D69E2E"]
    : ["#C8F000", "#FFFFFF", "#D69E2E", "#E23A3A"];
  const accent = accentChoices[(seed >>> 3) % accentChoices.length];

  const gradients: Array<GradientSpec | undefined> = [
    undefined,
    { enabled: true, from: mix(primary, "#FFFFFF", 0.82), to: primary, direction: "vertical" },
    { enabled: true, from: primary, to: mix(primary, "#000000", 0.55), direction: "diagonal" },
    undefined,
  ];

  return Array.from({ length: limit }, (_, index) => {
    const pattern = patterns[index % patterns.length];
    const secondary = index === 0 ? accent : index === 1 ? contrast : accentChoices[(seed + index) % accentChoices.length];
    const direction: GradientDirection = index === 2 ? "diagonal" : "vertical";
    const gradient = gradients[index]
      ? { ...gradients[index]!, direction }
      : undefined;

    const patternName = PATTERNS.find((p) => p.id === pattern)?.name ?? "Kit";
    const variant = ["Prime", "Heritage", "Strike", "Edge"][index % 4];

    return {
      id: `suggest-${seed.toString(36)}-${index}`,
      name: `${patternName} ${variant}`,
      collection: "standard",
      pattern,
      colours: kit(
        primary,
        secondary,
        index === 2
          ? { sleeve: mix(primary, "#000000", 0.7), sidePanel: secondary, collar: secondary }
          : { collar: secondary }
      ),
      gradient,
      number: baseNumber,
      playerName: index === 0 ? "YOUR NAME" : undefined,
      rationale: `${DESCRIPTIONS[pattern]} · ${isLight(primary) ? "light" : "dark"} base with ${secondary.toUpperCase()} trim`,
    } satisfies DesignPreset;
  });
}
