// Design library for the Sportswear Studio.
//
// A preset is a complete, real configuration (colours + pattern + optional gradient
// and number/name), not a picture: applying one writes the same DesignConfig the
// manual controls write, so the 3D garment updates immediately.

import type { ColourSet, DesignConfig, GradientSpec, PatternId, TextEntry } from "./config";

export type PresetCollection = "standard" | "customer";

export interface DesignPreset {
  id: string;
  name: string;
  collection: PresetCollection;
  pattern: PatternId;
  colours: ColourSet;
  gradient?: GradientSpec;
  number?: string;
  playerName?: string;
  /** One-line explanation, used by the design assistant. */
  rationale?: string;
}

/** Builds a full colour set from a primary/secondary pair plus any overrides. */
function kit(
  primary: string,
  secondary: string,
  extra: Partial<ColourSet> = {}
): ColourSet {
  return {
    primary,
    secondary,
    sleeve: primary,
    collar: secondary,
    sidePanel: primary,
    shoulder: primary,
    frontPanel: primary,
    backPanel: primary,
    ...extra,
  };
}

/**
 * The match-kit colour scheme from the reference range: royal blue body, navy raglan
 * sleeves and shoulders, white print. `body` is the torso print colour.
 */
function matchKit(body: string, extra: Partial<ColourSet> = {}): ColourSet {
  return kit(body, "#FFFFFF", {
    sleeve: "#16265C",
    collar: "#FFFFFF",
    sidePanel: "#16265C",
    shoulder: "#16265C",
    ...extra,
  });
}

export const DESIGN_PRESETS: DesignPreset[] = [
  {
    id: "azure-shards",
    name: "Azure shards",
    collection: "standard",
    pattern: "streaks",
    colours: matchKit("#2E6FC0"),
  },
  {
    id: "navy-hoops",
    name: "Navy hoops",
    collection: "standard",
    pattern: "hoops",
    colours: matchKit("#2E6FC0", { secondary: "#16265C", collar: "#16265C" }),
  },
  {
    id: "royal-pinstripe",
    name: "Royal pinstripe",
    collection: "standard",
    pattern: "pinstripe",
    colours: matchKit("#1F5FB8", { secondary: "#9FC3E8", collar: "#16265C" }),
  },
  {
    id: "cobalt-stripes",
    name: "Cobalt stripes",
    collection: "standard",
    pattern: "stripes",
    colours: matchKit("#2E6FC0", { collar: "#16265C" }),
  },
  {
    id: "midnight-fade",
    name: "Midnight fade",
    collection: "standard",
    pattern: "streaks",
    colours: matchKit("#2B6CB0", { collar: "#101B2D" }),
    gradient: { enabled: true, from: "#2E6FC0", to: "#101B2D", direction: "vertical" },
  },
  {
    id: "ice-shards",
    name: "Ice shards",
    collection: "standard",
    pattern: "streaks",
    colours: matchKit("#FFFFFF", {
      secondary: "#2E6FC0",
      collar: "#16265C",
      sidePanel: "#2E6FC0",
    }),
  },
  {
    id: "brick-check",
    name: "Brick check",
    collection: "standard",
    pattern: "geometric",
    colours: kit("#A4262C", "#FFFFFF", {
      sleeve: "#7B1E28",
      collar: "#FFFFFF",
      shoulder: "#7B1E28",
      sidePanel: "#7B1E28",
    }),
  },
  {
    id: "classic-navy",
    name: "Classic navy",
    collection: "standard",
    pattern: "solid",
    colours: kit("#101B2D", "#C8F000", { sidePanel: "#242B35" }),
  },
  {
    id: "deep-sea",
    name: "Deep sea",
    collection: "customer",
    pattern: "streaks",
    colours: matchKit("#2B6CB0", { collar: "#101B2D" }),
    gradient: { enabled: true, from: "#2B6CB0", to: "#101B2D", direction: "vertical" },
    number: "7",
    playerName: "IYER",
  },
  {
    id: "ice-court",
    name: "Ice court",
    collection: "customer",
    pattern: "pinstripe",
    colours: matchKit("#FFFFFF", { secondary: "#2E6FC0", collar: "#16265C" }),
    number: "23",
  },
  {
    id: "royal-heat",
    name: "Royal heat",
    collection: "customer",
    pattern: "streaks",
    colours: kit("#6B46C1", "#E23A3A", { collar: "#E23A3A", sleeve: "#4C2C8F" }),
    gradient: { enabled: true, from: "#6B46C1", to: "#E23A3A", direction: "horizontal" },
    number: "11",
  },
  {
    id: "sunset-club",
    name: "Sunset club",
    collection: "customer",
    pattern: "solid",
    colours: kit("#ED8936", "#FFFFFF", { collar: "#ED8936", sleeve: "#E23A3A", sidePanel: "#E23A3A" }),
    gradient: { enabled: true, from: "#ED8936", to: "#E23A3A", direction: "diagonal" },
    number: "9",
    playerName: "RAO",
  },
];

export function presetById(id: string): DesignPreset | undefined {
  return DESIGN_PRESETS.find((p) => p.id === id);
}

/**
 * Applies a preset to the current design. Existing logos and free text are kept
 * (a preset changes the kit's look, not someone's sponsor artwork), while the
 * preset's own number/name replace the previous preset number/name.
 */
export function applyPreset(preset: DesignPreset, current: DesignConfig): DesignConfig {
  const presetTextKinds = new Set(["number", "player"]);
  const kept = current.texts.filter((t) => !presetTextKinds.has(t.kind));

  const generated: TextEntry[] = [];
  if (preset.number) {
    generated.push({
      id: "preset_number",
      kind: "number" as const,
      value: preset.number,
      font: "block",
      sizePx: 190,
      colour: "#FFFFFF",
      align: "center" as const,
      placement: "upper-back" as const,
      offsetX: 0.5,
      offsetY: 0.62,
      rotation: 0,
    });
  }
  if (preset.playerName) {
    generated.push({
      id: "preset_player",
      kind: "player" as const,
      value: preset.playerName,
      font: "sans",
      sizePx: 88,
      colour: "#FFFFFF",
      align: "center" as const,
      placement: "upper-back" as const,
      offsetX: 0.5,
      offsetY: 0.28,
      rotation: 0,
    });
  }

  return {
    ...current,
    colours: { ...preset.colours },
    pattern: preset.pattern,
    gradient: preset.gradient
      ? { ...preset.gradient }
      : { ...current.gradient, enabled: false },
    texts: [...kept, ...generated],
    designName: current.designName || preset.name,
  };
}
