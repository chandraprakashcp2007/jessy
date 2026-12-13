// Central design-configuration model for the 3D Sportswear Studio.
// Everything the studio renders is derived from this object, and this object is
// exactly what gets saved to the backend Designs table (configuration JSON).

export type GarmentId =
  | "sports-jersey"
  | "football-jersey"
  | "cricket-jersey"
  | "basketball-jersey"
  | "polo"
  | "sports-tshirt"
  | "shorts";

export type GarmentStyle = "jersey" | "polo" | "tshirt" | "shorts";

export interface GarmentDefinition {
  id: GarmentId;
  name: string;
  /** Expected GLB asset. When the file is missing the procedural garment renders instead. */
  modelUrl: string;
  category: string;
  /** Catalogue slug used for backend cart pricing. */
  productSlug: string;
  style: GarmentStyle;
  defaultColours: ColourSet;
  defaultFabric: FabricId;
  defaultPattern: PatternId;
}

export type FabricId = "polyester" | "micro-polyester" | "mesh" | "dry-fit" | "sublimation" | "premium";
export type GradientDirection = "vertical" | "horizontal" | "diagonal";

/**
 * Gradient overlay. It is applied *over* the chosen pattern, so the Pattern and
 * Gradient controls are independent like they are in the reference configurator.
 */
export interface GradientSpec {
  enabled: boolean;
  from: string;
  to: string;
  direction: GradientDirection;
}
export type PatternId =
  | "solid"
  | "stripes"
  | "pinstripe"
  | "hoops"
  | "diagonal"
  | "chevron"
  | "sash"
  | "dots"
  | "gradient"
  | "geometric"
  | "abstract"
  | "streaks"
  | "camouflage";
export type ViewPreset = "perspective" | "front" | "back" | "left" | "right";
export type Placement =
  | "left-chest"
  | "right-chest"
  | "centre-chest"
  | "upper-back"
  | "lower-back"
  | "left-sleeve"
  | "right-sleeve";

export interface ColourSet {
  primary: string;
  secondary: string;
  sleeve: string;
  collar: string;
  sidePanel: string;
  shoulder: string;
  frontPanel: string;
  backPanel: string;
}

export interface LogoEntry {
  id: string;
  label: string;
  /** Data URL produced by POST /designs/assets (server-validated PNG/JPEG/WebP). */
  url: string;
  placement: Placement;
  /** 0..1 relative to the garment face. */
  offsetX: number;
  offsetY: number;
  scale: number;
  rotation: number;
}

export type TextKind = "team" | "player" | "number" | "sponsor" | "custom";

export interface TextEntry {
  id: string;
  kind: TextKind;
  value: string;
  font: string;
  /** Texture canvas height in px; drives visible size on the garment. */
  sizePx: number;
  colour: string;
  align: "left" | "center" | "right";
  placement: Placement;
  offsetX: number;
  offsetY: number;
  rotation: number;
}

export interface DesignConfig {
  /** Schema version of the saved JSON. */
  schema: 2;
  productId: GarmentId;
  modelId: string;
  colours: ColourSet;
  fabric: FabricId;
  pattern: PatternId;
  gradient: GradientSpec;
  logos: LogoEntry[];
  texts: TextEntry[];
  view: ViewPreset;
  designName: string;
}

export const FABRICS: Array<{ id: FabricId; name: string; note: string; roughness: number; sheen: number }> = [
  { id: "polyester", name: "Polyester", note: "Standard knit — smooth matte surface", roughness: 0.55, sheen: 0.2 },
  { id: "micro-polyester", name: "Micro polyester", note: "Finer yarn, softer drape", roughness: 0.42, sheen: 0.35 },
  { id: "mesh", name: "Mesh", note: "Open airflow knit — shown with a visible weave", roughness: 0.8, sheen: 0.1 },
  { id: "dry-fit", name: "Dry-fit", note: "Moisture-wicking finish", roughness: 0.5, sheen: 0.25 },
  { id: "sublimation", name: "Sublimation", note: "Dye-sublimated print surface", roughness: 0.35, sheen: 0.4 },
  { id: "premium", name: "Premium performance", note: "Heavier twill with a soft sheen", roughness: 0.5, sheen: 0.55 },
];

export const PATTERNS: Array<{ id: PatternId; name: string }> = [
  { id: "solid", name: "Solid" },
  { id: "stripes", name: "Stripes" },
  { id: "pinstripe", name: "Pinstripe" },
  { id: "hoops", name: "Hoops" },
  { id: "diagonal", name: "Diagonal" },
  { id: "chevron", name: "Chevron" },
  { id: "sash", name: "Sash" },
  { id: "dots", name: "Dots" },
  { id: "gradient", name: "Gradient" },
  { id: "geometric", name: "Geometric" },
  { id: "abstract", name: "Abstract" },
  { id: "streaks", name: "Streaks" },
  { id: "camouflage", name: "Camouflage" },
];

export const GRADIENT_DIRECTIONS: Array<{ id: GradientDirection; name: string }> = [
  { id: "vertical", name: "Top → bottom" },
  { id: "horizontal", name: "Left → right" },
  { id: "diagonal", name: "Diagonal" },
];

export const GRADIENT_PRESETS: Array<{ name: string; from: string; to: string; direction: GradientDirection }> = [
  { name: "Midnight fade", from: "#101B2D", to: "#3C5372", direction: "vertical" },
  { name: "Volt rush", from: "#C8F000", to: "#1E7A4C", direction: "vertical" },
  { name: "Sunset", from: "#ED8936", to: "#E23A3A", direction: "diagonal" },
  { name: "Ice", from: "#FFFFFF", to: "#9FC3E8", direction: "vertical" },
  { name: "Deep sea", from: "#2B6CB0", to: "#101B2D", direction: "vertical" },
  { name: "Royal heat", from: "#6B46C1", to: "#E23A3A", direction: "horizontal" },
];

export const COLOUR_PRESETS: Array<{ name: string; hex: string }> = [
  { name: "Navy", hex: "#101B2D" },
  { name: "Lime", hex: "#C8F000" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Charcoal", hex: "#242B35" },
  { name: "Red", hex: "#E23A3A" },
  { name: "Royal blue", hex: "#2B6CB0" },
  { name: "Forest", hex: "#2F855A" },
  { name: "Gold", hex: "#D69E2E" },
  { name: "Orange", hex: "#ED8936" },
  { name: "Purple", hex: "#6B46C1" },
];

export const COLOUR_SLOTS: Array<{ key: keyof ColourSet; label: string }> = [
  { key: "primary", label: "Primary" },
  { key: "secondary", label: "Secondary" },
  { key: "sleeve", label: "Sleeves" },
  { key: "collar", label: "Collar" },
  { key: "sidePanel", label: "Side panels" },
  { key: "shoulder", label: "Shoulders" },
  { key: "frontPanel", label: "Front panel" },
  { key: "backPanel", label: "Back panel" },
];

export const FONTS: Array<{ id: string; name: string; css: string }> = [
  { id: "sans", name: "Sans", css: "700 96px Arial, Helvetica, sans-serif" },
  { id: "condensed", name: "Condensed", css: "700 96px 'Arial Narrow', Arial, sans-serif" },
  { id: "block", name: "Block", css: "900 96px 'Arial Black', Impact, sans-serif" },
  { id: "sport", name: "Sport", css: "700 96px Impact, 'Arial Black', sans-serif" },
  { id: "script", name: "Script", css: "700 96px Georgia, 'Times New Roman', serif" },
];

export const PLACEMENTS: Array<{ id: Placement; name: string }> = [
  { id: "left-chest", name: "Left chest" },
  { id: "right-chest", name: "Right chest" },
  { id: "centre-chest", name: "Centre chest" },
  { id: "upper-back", name: "Upper back" },
  { id: "lower-back", name: "Lower back" },
  { id: "left-sleeve", name: "Left sleeve" },
  { id: "right-sleeve", name: "Right sleeve" },
];

const NAVY: ColourSet = {
  primary: "#101B2D",
  secondary: "#C8F000",
  sleeve: "#101B2D",
  collar: "#C8F000",
  sidePanel: "#242B35",
  shoulder: "#101B2D",
  frontPanel: "#101B2D",
  backPanel: "#101B2D",
};

/**
 * Reference blue match kit: royal blue body, navy sleeves and shoulders, white print
 * and trim. Used as the default so the studio opens on the look the reference shows.
 */
const MATCH_BLUE: ColourSet = {
  primary: "#2E6FC0",
  secondary: "#FFFFFF",
  sleeve: "#16265C",
  collar: "#FFFFFF",
  sidePanel: "#16265C",
  shoulder: "#16265C",
  frontPanel: "#2E6FC0",
  backPanel: "#2E6FC0",
};

const ROYAL: ColourSet = {
  primary: "#2B6CB0",
  secondary: "#FFFFFF",
  sleeve: "#2B6CB0",
  collar: "#FFFFFF",
  sidePanel: "#1E4E8C",
  shoulder: "#2B6CB0",
  frontPanel: "#2B6CB0",
  backPanel: "#2B6CB0",
};

export const GARMENTS: GarmentDefinition[] = [
  {
    id: "sports-jersey",
    name: "Sports Jersey",
    modelUrl: "/models/football-jersey.glb",
    category: "Jersey",
    productSlug: "pro-cricket-jersey-navy",
    style: "jersey",
    defaultColours: NAVY,
    defaultFabric: "polyester",
    defaultPattern: "solid",
  },
  {
    id: "football-jersey",
    name: "Football Jersey",
    modelUrl: "/models/football-jersey.glb",
    category: "Football",
    productSlug: "action-football-kit-green",
    style: "jersey",
    // Body panels default to the primary colour, so the flat sheet and the 3D cloth start
    // from the same garment colour.
    defaultColours: {
      ...NAVY,
      primary: "#2F855A",
      secondary: "#FFFFFF",
      sleeve: "#2F855A",
      frontPanel: "#2F855A",
      backPanel: "#2F855A",
    },
    defaultFabric: "dry-fit",
    defaultPattern: "stripes",
  },
  {
    id: "cricket-jersey",
    name: "Cricket Jersey",
    modelUrl: "/models/football-jersey.glb",
    category: "Cricket",
    productSlug: "pro-cricket-jersey-navy",
    style: "jersey",
    defaultColours: MATCH_BLUE,
    defaultFabric: "micro-polyester",
    defaultPattern: "streaks",
  },
  {
    id: "basketball-jersey",
    name: "Basketball Jersey",
    modelUrl: "/models/basketball-jersey.glb",
    category: "Basketball",
    productSlug: "street-basketball-jersey-black",
    style: "jersey",
    defaultColours: {
      ...ROYAL,
      primary: "#E23A3A",
      secondary: "#FFFFFF",
      sleeve: "#E23A3A",
      frontPanel: "#E23A3A",
      backPanel: "#E23A3A",
    },
    defaultFabric: "mesh",
    defaultPattern: "geometric",
  },
  {
    id: "polo",
    name: "Polo T-shirt",
    modelUrl: "/models/polo.glb",
    category: "Polo",
    productSlug: "pro-cricket-jersey-navy",
    style: "polo",
    defaultColours: { ...NAVY, primary: "#FFFFFF", secondary: "#101B2D", collar: "#101B2D" },
    defaultFabric: "polyester",
    defaultPattern: "solid",
  },
  {
    id: "sports-tshirt",
    name: "Sports T-shirt",
    modelUrl: "/models/sports-tshirt.glb",
    category: "Activewear",
    productSlug: "volleyball-match-jersey-white",
    style: "tshirt",
    defaultColours: { ...ROYAL },
    defaultFabric: "dry-fit",
    defaultPattern: "gradient",
  },
  {
    id: "shorts",
    name: "Shorts",
    modelUrl: "/models/shorts.glb",
    category: "Shorts",
    productSlug: "kabaddi-competition-kit-blue",
    style: "shorts",
    defaultColours: { ...NAVY, primary: "#242B35", collar: "#242B35" },
    defaultFabric: "mesh",
    defaultPattern: "solid",
  },
];

export function garmentById(id: GarmentId): GarmentDefinition {
  return GARMENTS.find((g) => g.id === id) ?? GARMENTS[0];
}

export function defaultConfig(productId: GarmentId = "cricket-jersey"): DesignConfig {
  const garment = garmentById(productId);
  return {
    schema: 2,
    productId: garment.id,
    modelId: garment.id,
    colours: { ...garment.defaultColours },
    fabric: garment.defaultFabric,
    pattern: garment.defaultPattern,
    gradient: {
      enabled: false,
      from: garment.defaultColours.secondary,
      to: garment.defaultColours.primary,
      direction: "vertical",
    },
    logos: [],
    texts: [],
    view: "perspective",
    designName: "",
  };
}

/**
 * Maps a catalogue product back to the garment the studio should open.
 * Slug first, then category, then a name hint, then a safe default.
 */
export function garmentIdForProductSlug(slug: string, category?: string, name?: string): GarmentId {
  const bySlug = GARMENTS.find((g) => g.productSlug === slug)?.id;
  if (bySlug) return bySlug;
  // A shared config keeps its own garment when the slug is not in the catalogue.

  const byCategory = category ? garmentIdForCategory(category) : null;
  if (byCategory) return byCategory;
  const needle = `${name ?? ""} ${slug}`.toLowerCase();
  if (needle.includes("short")) return "shorts";
  if (needle.includes("polo")) return "polo";
  if (needle.includes("basketball")) return "basketball-jersey";
  if (needle.includes("football") || needle.includes("soccer")) return "football-jersey";
  if (needle.includes("cricket")) return "cricket-jersey";
  if (needle.includes("tee") || needle.includes("t-shirt")) return "sports-tshirt";
  return "cricket-jersey";
}

/** Maps a product category (e.g. "Football") to the closest studio garment. */
export function garmentIdForCategory(category: string): GarmentId | null {
  const needle = category.trim().toLowerCase();
  if (!needle) return null;
  return GARMENTS.find((g) => g.category.toLowerCase() === needle)?.id ?? null;
}

/** Shareable-link encoding: the config is base64url JSON so a link can reopen a draft. */
export function encodeConfig(config: DesignConfig): string {
  const json = JSON.stringify(config);
  if (typeof window === "undefined") return "";
  return window.btoa(unescape(encodeURIComponent(json))).replace(/\+/g, "-").replace(/\//g, "_");
}

export function decodeConfig(raw: string): DesignConfig | null {
  try {
    const padded = raw.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(escape(window.atob(padded)));
    const parsed = JSON.parse(json) as DesignConfig;
    if (!parsed || typeof parsed !== "object" || !parsed.colours) return null;
    return parsed;
  } catch {
    return null;
  }
}

/** Normalises older/partial configs coming back from the API into a full DesignConfig. */
export function normaliseConfig(input: any, fallbackProduct: GarmentId = "cricket-jersey"): DesignConfig {
  const base = defaultConfig(input?.productId ?? fallbackProduct);
  if (!input || typeof input !== "object") return base;
  return {
    schema: 2,
    productId: input.productId ?? base.productId,
    modelId: input.modelId ?? input.productId ?? base.modelId,
    colours: { ...base.colours, ...(input.colours ?? {}) },
    fabric: input.fabric ?? base.fabric,
    pattern: input.pattern ?? base.pattern,
    gradient: { ...base.gradient, ...(input.gradient ?? {}) },
    logos: Array.isArray(input.logos) ? input.logos.slice(0, 6) : [],
    texts: Array.isArray(input.texts) ? input.texts.slice(0, 8) : [],
    view: input.view ?? "perspective",
    designName: input.designName ?? "",
  };
}

export const MAX_LOGO_BYTES = 2 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
