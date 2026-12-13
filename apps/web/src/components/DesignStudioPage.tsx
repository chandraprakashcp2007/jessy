"use client";

// Spized India — 3D Sportswear Studio.
//
// Left rail: an icon tab strip (Design / Colour / Pattern / Gradient / Number /
// Name / Text / Logo) over a panel that edits one part of the design at a time.
// Centre: real React Three Fiber garment viewport (see components/studio).
// Right rail: live design summary, save, saved designs, cart handoff.
//
// All state lives in one DesignConfig (lib/studio/config.ts) managed by
// useDesignState, which is also exactly what is persisted as Design.configuration.

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  ChevronRight,
  Copy,
  Download,
  Droplets,
  FolderOpen,
  Hash,
  ImagePlus,
  LayoutGrid,
  Loader2,
  Palette,
  Redo2,
  RotateCcw,
  Save,
  Share2,
  ShoppingBag,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Upload,
  User,
  Wand2,
  X,
} from "lucide-react";
import { Badge, Button, Card, Input, Select, cn } from "@/lib/ui";
import { useAuth } from "@/lib/auth-context";
import {
  addCartItem,
  attachDesignPreview,
  deleteDesign,
  duplicateDesign,
  listDesigns,
  saveDesign,
  updateDesign,
  uploadDesignAsset,
  type ApiSavedDesign,
} from "@/lib/api-client";
import {
  ACCEPTED_IMAGE_TYPES,
  COLOUR_PRESETS,
  COLOUR_SLOTS,
  FABRICS,
  FONTS,
  GARMENTS,
  GRADIENT_DIRECTIONS,
  GRADIENT_PRESETS,
  MAX_LOGO_BYTES,
  PATTERNS,
  PLACEMENTS,
  decodeConfig,
  defaultConfig,
  encodeConfig,
  garmentById,
  garmentIdForProductSlug,
  normaliseConfig,
  type ColourSet,
  type DesignConfig,
  type GarmentId,
  type GradientDirection,
  type GradientSpec,
  type LogoEntry,
  type Placement,
  type TextEntry,
  type TextKind,
  type ViewPreset,
} from "@/lib/studio/config";
import { DESIGN_PRESETS, applyPreset, type DesignPreset, type PresetCollection } from "@/lib/studio/presets";
import { suggestDesigns } from "@/lib/studio/suggest";
import { PresetThumb } from "./studio/PresetThumb";
import { useDesignState } from "@/lib/studio/useDesignState";
import type { StudioApi } from "./studio/StudioCanvas";
import { CameraTryOn } from "./studio/CameraTryOn";
import { StudioMicButton } from "./studio/StudioMicButton";
import { JerseyFlat } from "./studio/JerseyFlat";

// Mic-language state lives on the AI tab. We keep it as a separate state so the language
// quality bar and the speech session restart cleanly when the user changes language.
const MIC_LANGUAGES = ["en-IN", "hi-IN", "ta-IN", "te-IN", "ml-IN", "kn-IN", "bn-IN", "pa-IN", "mr-IN", "gu-IN", "ur-IN", "as-IN", "or-IN"];
function firstMicLanguage() {
  return MIC_LANGUAGES.includes(navigator.language) ? navigator.language : "en-IN";
}

const StudioCanvas = dynamic(() => import("./studio/StudioCanvas").then((m) => m.StudioCanvas), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-2xl bg-[#0B1220] text-xs text-white/60">
      Loading 3D viewport…
    </div>
  ),
});

const TEXT_KINDS: Array<{ value: TextKind; label: string; placeholder: string }> = [
  { value: "team", label: "Team name", placeholder: "e.g. Sunrise Cricket Club" },
  { value: "player", label: "Player name", placeholder: "e.g. Rahul" },
  { value: "number", label: "Player number", placeholder: "e.g. 7" },
  { value: "sponsor", label: "Sponsor text", placeholder: "e.g. Metro Plumbing" },
  { value: "custom", label: "Custom text", placeholder: "Any text" },
];

type FreeTextKind = "team" | "sponsor" | "custom";

const FREE_TEXT_KINDS: Array<{ value: FreeTextKind; label: string; placeholder: string }> = [
  { value: "team", label: "Team name", placeholder: "e.g. Sunrise Cricket Club" },
  { value: "sponsor", label: "Sponsor", placeholder: "e.g. Metro Plumbing" },
  { value: "custom", label: "Custom", placeholder: "Any text" },
];

/** Default placement/size for each text kind — shared by the quick tabs and add buttons. */
const TEXT_DEFAULTS: Record<TextKind, Partial<TextEntry>> = {
  team: { placement: "centre-chest", sizePx: 72, offsetY: 0.28 },
  player: { placement: "upper-back", sizePx: 88, offsetY: 0.24 },
  number: { placement: "upper-back", sizePx: 190, offsetY: 0.86 },
  sponsor: { placement: "lower-back", sizePx: 64 },
  custom: { placement: "centre-chest", sizePx: 64 },
};

type StudioTab = "design" | "ai" | "colour" | "pattern" | "gradient" | "number" | "name" | "text" | "logo";

const STUDIO_TABS: Array<{ id: StudioTab; label: string; icon: typeof Palette }> = [
  { id: "design", label: "Design", icon: Sparkles },
  { id: "ai", label: "AI", icon: Wand2 },
  { id: "colour", label: "Colour", icon: Palette },
  { id: "pattern", label: "Pattern", icon: LayoutGrid },
  { id: "gradient", label: "Gradient", icon: Droplets },
  { id: "number", label: "Number", icon: Hash },
  { id: "name", label: "Name", icon: User },
  { id: "text", label: "Text", icon: Type },
  { id: "logo", label: "Logo", icon: ImagePlus },
];

/** Flat CSS swatch for a pattern family, matching what the 3D textures draw. */
function patternSwatch(pattern: DesignConfig["pattern"], primary: string, secondary: string): CSSProperties {
  switch (pattern) {
    case "stripes":
      return { background: `repeating-linear-gradient(90deg, ${primary} 0 8px, ${secondary} 8px 15px)` };
    case "pinstripe":
      return { background: `repeating-linear-gradient(90deg, ${primary} 0 6px, ${secondary} 6px 7px)` };
    case "hoops":
      return { background: `repeating-linear-gradient(180deg, ${primary} 0 9px, ${secondary} 9px 14px)` };
    case "diagonal":
      return { background: `repeating-linear-gradient(45deg, ${primary} 0 7px, ${secondary} 7px 13px)` };
    case "chevron":
      return {
        background: `linear-gradient(135deg, ${primary} 25%, transparent 25%) -8px 0, linear-gradient(225deg, ${primary} 25%, transparent 25%) -8px 0, linear-gradient(315deg, ${primary} 25%, transparent 25%), linear-gradient(45deg, ${primary} 25%, transparent 25%)`,
        backgroundColor: secondary,
        backgroundSize: "16px 16px",
      };
    case "sash":
      return { background: `linear-gradient(45deg, ${primary} 0 38%, ${secondary} 38% 58%, ${primary} 58%)` };
    case "dots":
      return {
        background: `radial-gradient(${secondary} 2px, transparent 2.5px) 0 0 / 8px 8px, ${primary}`,
      };
    case "gradient":
      return { background: `linear-gradient(180deg, ${primary}, ${secondary})` };
    case "geometric":
      return {
        background: `conic-gradient(${secondary} 25%, ${primary} 0 50%, ${secondary} 0 75%, ${primary} 0)`,
        backgroundSize: "14px 14px",
      };
    case "streaks":
      return {
        background: `repeating-linear-gradient(115deg, ${secondary} 0 3px, transparent 3px 9px), repeating-linear-gradient(100deg, #ffffff55 0 2px, transparent 2px 13px), ${primary}`,
      };
    case "abstract":
      return {
        background: `radial-gradient(circle at 30% 30%, ${secondary} 0 35%, transparent 36%), radial-gradient(circle at 72% 68%, ${secondary} 0 28%, transparent 29%), ${primary}`,
      };
    case "camouflage":
      return {
        background: `radial-gradient(ellipse at 25% 25%, ${secondary} 0 30%, transparent 31%), radial-gradient(ellipse at 75% 60%, #1B3A2B 0 32%, transparent 33%), ${primary}`,
      };
    case "solid":
    default:
      return { background: primary };
  }
}

/** White print on dark cloth, dark print on light cloth. */
function readableOn(hex: string) {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
  const n = parseInt(full.slice(0, 6), 16);
  if (!Number.isFinite(n)) return "#FFFFFF";
  const luminance = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  return luminance > 0.58 ? "#101B2D" : "#FFFFFF";
}

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.readAsDataURL(file);
  });
}

/** Browser-local autosave. Account saves still go to the API; this protects unsaved work. */
const AUTOSAVE_KEY = "spized.studio.autosave.v1";
const AUTOSAVE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

function readAutosave(): { config: DesignConfig; savedAt: number } | null {
  try {
    const raw = window.localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { config?: DesignConfig; savedAt?: number };
    if (!parsed.config || !parsed.savedAt || Date.now() - parsed.savedAt > AUTOSAVE_MAX_AGE_MS) return null;
    return { config: parsed.config, savedAt: parsed.savedAt };
  } catch {
    return null;
  }
}

function writeAutosave(config: DesignConfig): "saved" | "saved-without-artwork" | "failed" {
  const write = (value: DesignConfig) =>
    window.localStorage.setItem(AUTOSAVE_KEY, JSON.stringify({ config: value, savedAt: Date.now() }));
  try {
    write(config);
    return "saved";
  } catch {
    // Uploaded artwork is stored as data URLs and can exceed the browser quota.
    try {
      write({ ...config, logos: [] });
      return "saved-without-artwork";
    } catch {
      return "failed";
    }
  }
}

export function DesignStudioPage() {
  const router = useRouter();
  const { token } = useAuth();
  const { config, update, updateColour, undo, redo, load, canUndo, canRedo } = useDesignState(
    defaultConfig("cricket-jersey")
  );

  const apiRef = useRef<StudioApi | null>(null);
  const [viewNonce, setViewNonce] = useState(0);
  /** Autosave stays off until the starting design is settled, so it never overwrites a draft with the default kit. */
  const [autosaveReady, setAutosaveReady] = useState(false);
  const [autosaveState, setAutosaveState] = useState<"idle" | "saved" | "saved-without-artwork" | "failed">("idle");
  const [restoredAt, setRestoredAt] = useState<number | null>(null);
  const seededRef = useRef(false);
  const [modelStatus, setModelStatus] = useState<"glb" | "fallback">("fallback");
  // Catalogue product this design was opened from. It keeps the real product slug, name
  // and sizes for the cart handoff instead of the generic garment entry.
  const [sourceSlug, setSourceSlug] = useState<string | null>(null);
  const [sourceName, setSourceName] = useState<string | null>(null);
  const [sizes, setSizes] = useState<string[]>(["S", "M", "L", "XL", "XXL"]);
  const [size, setSize] = useState("M");
  const [quantity, setQuantity] = useState(1);

  const [savedDesigns, setSavedDesigns] = useState<ApiSavedDesign[]>([]);
  const [showSaved, setShowSaved] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [busy, setBusy] = useState<"save" | "cart" | "list" | "upload" | null>(null);
  const [notice, setNotice] = useState<{ kind: "success" | "error" | "info"; text: string } | null>(null);
  const [tab, setTab] = useState<StudioTab>("design");
  const [collection, setCollection] = useState<PresetCollection>("standard");
  const [aiPrompt, setAiPrompt] = useState("");
  const [languageForMic, setLanguageForMic] = useState<string>(() => firstMicLanguage());
  // Generated from the local ruleset, so the panel has real choices before the first click.
  const [aiResults, setAiResults] = useState<DesignPreset[]>(() => suggestDesigns("", 4));

  const garment = garmentById(config.productId);
  const numberEntry = config.texts.find((t) => t.kind === "number");
  const nameEntry = config.texts.find((t) => t.kind === "player");
  const freeTexts = config.texts.filter((t) => t.kind !== "number" && t.kind !== "player");

  // ---- URL seeding: ?product, shared ?design=<encoded config>, saved ?design=<id>,
  // and the AI concept handoff (?base&accent&pattern) ----
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const productParam = params.get("product");
    const sourceParam = params.get("source");
    const byId = GARMENTS.find((g) => g.id === productParam)?.id;
    const byCatalogueSlug = GARMENTS.find((g) => g.productSlug === productParam)?.id;
    const requested =
      byId ?? byCatalogueSlug ?? (productParam ? garmentIdForProductSlug(productParam) : undefined);
    const catalogueSlug = sourceParam || (!byId && productParam && !byCatalogueSlug ? productParam : null);
    if (catalogueSlug) {
      setSourceSlug(catalogueSlug);
      import("@/lib/api-client")
        .then(({ fetchProductBySlug }) => fetchProductBySlug(catalogueSlug))
        .then((product) => {
          if (!product) return;
          setSourceName(product.name);
          if (product.sizes?.length) {
            setSizes(product.sizes);
            setSize((current) => (product.sizes.includes(current) ? current : product.sizes[0]));
          }
        })
        .catch(() => undefined);
    }
    const designId = params.get("design");
    const fromAi = params.get("from") === "ai";

    if (designId) {
      // A shared link carries the whole config; a saved design carries an id.
      const shared = decodeConfig(designId);
      if (shared) {
        load(normaliseConfig(shared, requested ?? (shared.productId as GarmentId) ?? "cricket-jersey"));
        if (fromAi) {
          setNotice({
            kind: "info",
            text: "Your AI concept is loaded. Every tab on the left edits it — colours, pattern, team name and number are live.",
          });
        }
        return;
      }
    }

    if (designId && token) {
      import("@/lib/api-client").then(({ fetchDesign }) =>
        fetchDesign(token, designId)
          .then((design) => {
            load(normaliseConfig(design.configuration, (design.configuration.productId as GarmentId) ?? "cricket-jersey"));
            setSavedId(design.id);
          })
          .catch(() => setNotice({ kind: "error", text: "That saved design could not be opened." }))
      );
      return;
    }

    if (requested) {
      load(defaultConfig(requested));
      return;
    }

    const base = params.get("base");
    const accent = params.get("accent");
    const pattern = params.get("pattern");
    if (!base && !accent && !pattern) {
      // No link told us what to open: bring back the visitor's own unsaved draft.
      if (!seededRef.current) {
        const draft = readAutosave();
        if (draft) {
          load(normaliseConfig(draft.config, (draft.config.productId as GarmentId) ?? "cricket-jersey"));
          setRestoredAt(draft.savedAt);
        }
      }
      return;
    }
    const hex = /^#?[0-9a-fA-F]{6}$/;
    const seed = defaultConfig(requested ?? "cricket-jersey");
    load({
      ...seed,
      colours: {
        ...seed.colours,
        primary: base && hex.test(base) ? `#${base.replace("#", "")}` : seed.colours.primary,
        secondary: accent && hex.test(accent) ? `#${accent.replace("#", "")}` : seed.colours.secondary,
        frontPanel: base && hex.test(base) ? `#${base.replace("#", "")}` : seed.colours.frontPanel,
      },
      pattern: pattern && PATTERNS.some((p) => p.id === pattern) ? (pattern as DesignConfig["pattern"]) : seed.pattern,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Any URL seed above has run by the time this effect does; from here on, edits autosave.
  useEffect(() => {
    seededRef.current = true;
    const id = window.setTimeout(() => setAutosaveReady(true), 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!autosaveReady) return;
    const id = window.setTimeout(() => setAutosaveState(writeAutosave(config)), 700);
    return () => window.clearTimeout(id);
  }, [config, autosaveReady]);

  const startFresh = () => {
    load(defaultConfig(config.productId));
    setRestoredAt(null);
  };

  const setView = useCallback(
    (view: ViewPreset) => {
      update({ view });
      setViewNonce((n) => n + 1);
      apiRef.current?.setView(view);
    },
    [update]
  );

  const toast = (kind: "success" | "error" | "info", text: string) => {
    setNotice({ kind, text });
    window.setTimeout(() => setNotice(null), 5000);
  };

  // ---- Product / colour / fabric / pattern ----
  const selectProduct = (id: GarmentId) => {
    const next = garmentById(id);
    load({ ...config, productId: id, modelId: id, colours: { ...next.defaultColours }, fabric: next.defaultFabric, pattern: next.defaultPattern, logos: [], texts: [] });
    setSavedId(null);
    // The customer is now designing a different garment than the catalogue product.
    setSourceSlug(null);
    setSourceName(null);
  };

  const resetColours = () => {
    update({ colours: { ...garment.defaultColours } });
  };

  // ---- Logo upload ----
  // Accepts one or several photos at once. Signed-in users get the server-validated
  // asset URL (persisted); signed-out users still get the image placed on the garment
  // as a data URL so the upload itself always works.
  const handleLogoUpload = async (files: FileList | null, label: string) => {
    const list = Array.from(files ?? []).slice(0, 4);
    if (list.length === 0) return;
    setBusy("upload");
    const added: LogoEntry[] = [];
    const rejected: string[] = [];
    try {
      for (const file of list) {
        if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
          rejected.push(`${file.name}: not a PNG, JPEG or WebP`);
          continue;
        }
        if (file.size > MAX_LOGO_BYTES) {
          rejected.push(`${file.name}: larger than 2 MB`);
          continue;
        }
        const dataUrl = await fileToDataUrl(file);
        let url = dataUrl;
        if (token) {
          const asset = await uploadDesignAsset(token, { dataUrl, fileName: file.name, mimeType: file.type });
          url = asset.url;
        }
        added.push({
          id: uid("logo"),
          label: list.length > 1 ? `${label} ${added.length + 1}` : label,
          url,
          placement: "left-chest",
          offsetX: 0.5,
          offsetY: 0.5,
          scale: 1,
          rotation: 0,
        });
      }
      if (added.length > 0) {
        update({ logos: [...config.logos, ...added].slice(0, 6) });
        toast(
          "success",
          `${added.length} image${added.length > 1 ? "s" : ""} added to the garment.${
            token ? "" : " Sign in before saving to keep uploaded images."
          }`
        );
      }
      if (rejected.length > 0) toast("error", rejected.join(" · "));
    } catch (err) {
      toast("error", (err as Error).message || "Upload failed.");
    } finally {
      setBusy(null);
    }
  };

  const patchLogo = (id: string, patch: Partial<LogoEntry>) => {
    update({ logos: config.logos.map((l) => (l.id === id ? { ...l, ...patch } : l)) });
  };

  // ---- Text elements ----
  /** Edits the existing entry of a kind, or creates the first one for that kind. */
  const upsertText = (kind: TextKind, patch: Partial<TextEntry> = {}) => {
    const existing = config.texts.find((t) => t.kind === kind);
    if (existing) {
      update({ texts: config.texts.map((t) => (t.id === existing.id ? { ...t, ...patch } : t)) });
      return;
    }
    const entry: TextEntry = {
      id: uid("text"),
      kind,
      value: "",
      font: kind === "number" ? "block" : "sans",
      sizePx: 72,
      // Start with a print colour that reads against the cloth, so a new name or number is
      // never white on a white jersey.
      colour: readableOn(config.colours.frontPanel),
      align: "center",
      placement: "centre-chest",
      offsetX: 0.5,
      offsetY: 0.5,
      rotation: 0,
      ...TEXT_DEFAULTS[kind],
      ...patch,
    };
    update({ texts: [...config.texts, entry] });
  };

  const addText = (kind: TextKind) => upsertText(kind);

  const patchText = (id: string, patch: Partial<TextEntry>) => {
    update({ texts: config.texts.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
  };

  const removeText = (id: string) => update({ texts: config.texts.filter((t) => t.id !== id) });

  // ---- Design library / gradient ----
  const applyDesignPreset = (preset: DesignPreset) => {
    const next = applyPreset(preset, config);
    load(next);
    setSavedId(null);
    toast("info", `Applied “${preset.name}”. Adjust anything below to make it yours.`);
  };

  const isPresetActive = (preset: DesignPreset) =>
    preset.pattern === config.pattern &&
    preset.colours.primary === config.colours.primary &&
    preset.colours.secondary === config.colours.secondary &&
    Boolean(preset.gradient?.enabled) === config.gradient.enabled;

  const patchGradient = (patch: Partial<GradientSpec>) =>
    update({ gradient: { ...config.gradient, ...patch } });

  // ---- Share / duplicate ----
  const shareDesign = async () => {
    const url = `${window.location.origin}/design-studio?design=${encodeURIComponent(encodeConfig(config))}`;
    try {
      await navigator.clipboard.writeText(url);
      toast("success", "Share link copied. Anyone who opens it sees this exact design.");
    } catch {
      toast("info", "Copy this link to share the design: " + url);
    }
  };

  const duplicateCurrent = () => {
    load({ ...config, designName: config.designName ? `${config.designName} copy` : "" });
    setSavedId(null);
    toast("success", "Design duplicated. You are editing the copy.");
  };

  // ---- Save / load / duplicate / delete ----
  const persist = async (): Promise<ApiSavedDesign | null> => {
    if (!token) {
      toast("error", "Sign in to save designs and add them to your cart.");
      return null;
    }
    const preview = apiRef.current?.capture("front") ?? undefined;
    const payload = {
      name: config.designName.trim() || `${garment.name} design`,
      productId: config.productId,
      type: "JERSEY",
      configuration: config as unknown as Record<string, unknown>,
      previewUrl: preview,
    };
    if (savedId) {
      const updated = await updateDesign(token, savedId, {
        name: payload.name,
        configuration: payload.configuration,
        previewUrl: payload.previewUrl ?? null,
      });
      return updated;
    }
    const created = await saveDesign(token, payload);
    setSavedId(created.id);
    if (preview) {
      await attachDesignPreview(token, created.id, { dataUrl: preview, side: "front" }).catch(() => undefined);
    }
    return created;
  };

  const handleSave = async () => {
    setBusy("save");
    try {
      const saved = await persist();
      if (saved) {
        toast("success", `“${saved.name}” saved. You can reopen it from My designs.`);
        const list = await listDesigns(token!).catch(() => []);
        setSavedDesigns(list);
      }
    } catch (err) {
      toast("error", (err as Error).message || "Could not save the design.");
    } finally {
      setBusy(null);
    }
  };

  const handleAddToCart = async () => {
    if (!token) {
      toast("error", "Sign in to add your customised kit to the cart.");
      return;
    }
    setBusy("cart");
    try {
      const saved = await persist();
      if (!saved) return;
      await addCartItem(token, {
        productId: sourceSlug ?? garment.productSlug,
        productSlug: sourceSlug ?? garment.productSlug,
        name: `${sourceName ?? garment.name} — custom design`,
        colour: config.colours.primary,
        size,
        quantity,
        designId: saved.id,
        designData: {
          productId: config.productId,
          modelId: config.modelId,
          designName: saved.name,
          colours: config.colours,
          fabric: config.fabric,
          pattern: config.pattern,
          logos: config.logos.map((l) => ({ label: l.label, placement: l.placement })),
          logoCount: config.logos.length,
          texts: config.texts.filter((t) => t.value.trim()),
          size,
          quantity,
          catalogueProduct: sourceSlug ?? garment.productSlug,
          previewUrl: saved.previewUrl ?? null,
        },
      });
      toast("success", "Added to cart. The server calculated the price including your customisation.");
      router.push("/cart");
    } catch (err) {
      toast("error", (err as Error).message || "Could not add this design to the cart.");
    } finally {
      setBusy(null);
    }
  };

  const openSaved = () => {
    setShowSaved(true);
    if (!token) {
      setSavedDesigns([]);
      return;
    }
    setBusy("list");
    listDesigns(token)
      .then(setSavedDesigns)
      .catch(() => toast("error", "Could not load your saved designs."))
      .finally(() => setBusy(null));
  };

  const loadSaved = (design: ApiSavedDesign) => {
    load(normaliseConfig(design.configuration, (design.configuration.productId as GarmentId) ?? "cricket-jersey"));
    setSavedId(design.id);
    setShowSaved(false);
    toast("success", `Opened “${design.name}”.`);
  };

  const removeSaved = async (id: string) => {
    if (!token) return;
    try {
      await deleteDesign(token, id);
      setSavedDesigns((prev) => prev.filter((d) => d.id !== id));
      if (savedId === id) setSavedId(null);
      toast("success", "Design deleted.");
    } catch {
      toast("error", "Could not delete that design.");
    }
  };

  const copySaved = async (id: string) => {
    if (!token) return;
    try {
      const copy = await duplicateDesign(token, id);
      setSavedDesigns((prev) => [copy, ...prev]);
      toast("success", "Design duplicated.");
    } catch {
      toast("error", "Could not duplicate that design.");
    }
  };

  const [tryOnOpen, setTryOnOpen] = useState(false);

  const downloadPreview = () => {
    const dataUrl = apiRef.current?.capture("front");
    if (!dataUrl) {
      toast("error", "The 3D viewport is not ready yet.");
      return;
    }
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `${(config.designName || "spized-design").replace(/\s+/g, "-").toLowerCase()}-front.jpg`;
    link.click();
    toast("info", "Front preview downloaded. Viewport captures are for review, not production artwork.");
  };

  const colourSummary = useMemo(() => COLOUR_SLOTS.map((slot) => ({ ...slot, hex: config.colours[slot.key] })), [config.colours]);

  return (
    <main className="min-h-screen bg-ink-900 pb-16 pt-20 text-white">
      <div className="mx-auto max-w-[1500px] px-3 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="lime">3D Studio</Badge>
              <span className="text-sm text-steel">{garment.name}</span>
              <Badge variant="outline" className="text-[10px]">
                {modelStatus === "glb" ? "Real 3D model (GLB)" : "Procedural model"}
              </Badge>
            </div>
            <h1 className="mt-1 font-display text-2xl font-extrabold uppercase tracking-tight text-white sm:text-3xl">
              Design your kit in real time
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              value={config.designName}
              onChange={(e) => update({ designName: e.target.value })}
              placeholder="Design name"
              className="w-52"
              aria-label="Design name"
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={undo}
              disabled={!canUndo}
              aria-label="Undo"
              className="text-white/70 hover:bg-white/10 hover:text-white"
            >
              <Undo2 size={16} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={redo}
              disabled={!canRedo}
              aria-label="Redo"
              className="text-white/70 hover:bg-white/10 hover:text-white"
            >
              <Redo2 size={16} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => load(defaultConfig(config.productId))}
              className="text-white/70 hover:bg-white/10 hover:text-white"
            >
              <RotateCcw size={14} /> Reset
            </Button>
            <Button variant="secondary" size="sm" onClick={openSaved} leftIcon={<FolderOpen size={14} />}>
              My designs
            </Button>
          </div>
        </div>

        {notice && (
          <div
            className={cn(
              "mt-4 flex items-start gap-2 rounded-xl border px-3 py-2 text-sm",
              notice.kind === "success" && "border-green-200 bg-green-50 text-green-800",
              notice.kind === "error" && "border-red-200 bg-red-50 text-red-700",
              notice.kind === "info" && "border-navy/20 bg-navy/5 text-navy"
            )}
            role="status"
          >
            {notice.kind === "error" ? <AlertCircle size={16} className="mt-0.5" /> : <Check size={16} className="mt-0.5" />}
            <span className="flex-1">{notice.text}</span>
            <button onClick={() => setNotice(null)} aria-label="Dismiss message">
              <X size={14} />
            </button>
          </div>
        )}

        {restoredAt && (
          <div
            className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-navy/20 bg-navy/5 px-3 py-2 text-sm text-navy"
            role="status"
          >
            <Check size={16} />
            <span className="flex-1">
              Welcome back — your last design from{" "}
              {new Date(restoredAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })} was restored
              from this browser.
            </span>
            <Button variant="secondary" size="sm" onClick={startFresh}>
              Start fresh
            </Button>
            <button onClick={() => setRestoredAt(null)} aria-label="Dismiss message">
              <X size={14} />
            </button>
          </div>
        )}

        {/* Quiet autosave indicator: reassures without stealing attention. */}
        <p className="mt-2 text-right text-[11px] text-white/40" aria-live="polite">
          {autosaveState === "saved" && "Draft autosaved in this browser"}
          {autosaveState === "saved-without-artwork" &&
            "Draft autosaved (uploaded artwork is too large for browser storage — save to your account to keep it)"}
          {autosaveState === "failed" && "Autosave unavailable in this browser — use Save to keep your design"}
        </p>

        <div className="mt-4 grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)_300px]">
          {/* LEFT — tabbed design controls: Design / Colour / Pattern / Gradient /
              Number / Name / Text / Logo. Same icon-rail pattern as the reference
              configurator, but every tab writes into the real DesignConfig. */}
          <aside className="order-2 xl:order-1 xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:self-start">
            <Card className="overflow-hidden p-0">
              <div className="flex">
                <div className="flex w-[58px] shrink-0 flex-col gap-0.5 border-r border-grey/30 bg-grey/5 py-2">
                  {STUDIO_TABS.map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      onClick={() => setTab(id)}
                      className={cn(
                        "mx-1 flex flex-col items-center gap-0.5 rounded-lg px-1 py-1.5 text-[9px] font-medium transition-colors",
                        tab === id ? "bg-navy text-white" : "text-steel hover:bg-navy/5 hover:text-navy"
                      )}
                      aria-pressed={tab === id}
                    >
                      <Icon size={15} />
                      {label}
                    </button>
                  ))}
                </div>

                <div className="min-w-0 flex-1 p-3">
                  {tab === "design" && (
                    <div className="space-y-3">
                      <Select
                        label="Product"
                        value={config.productId}
                        onChange={(e) => selectProduct(e.target.value as GarmentId)}
                        options={GARMENTS.map((g) => ({ value: g.id, label: g.name }))}
                      />

                      <div>
                        <div className="mb-1.5 flex items-center justify-between">
                          <h2 className="text-xs font-semibold text-navy">Select design</h2>
                          <button
                            onClick={() => load(defaultConfig(config.productId))}
                            className="text-[10px] text-steel underline hover:text-navy"
                          >
                            Blank
                          </button>
                        </div>
                        <div className="mb-2 flex gap-0.5 rounded-lg bg-grey/10 p-0.5">
                          {(["standard", "customer"] as PresetCollection[]).map((c) => (
                            <button
                              key={c}
                              onClick={() => setCollection(c)}
                              className={cn(
                                "flex-1 rounded-md px-1 py-1 text-[10px] font-medium",
                                collection === c ? "bg-white text-navy shadow-sm" : "text-steel hover:text-navy"
                              )}
                              aria-pressed={collection === c}
                            >
                              {c === "standard" ? "Standard" : "Customer picks"}
                            </button>
                          ))}
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {DESIGN_PRESETS.filter((p) => p.collection === collection).map((preset) => (
                            <button
                              key={preset.id}
                              onClick={() => applyDesignPreset(preset)}
                              className={cn(
                                "rounded-xl border p-1 text-left transition-colors",
                                isPresetActive(preset)
                                  ? "border-navy ring-1 ring-navy/25"
                                  : "border-grey/40 hover:border-navy/50"
                              )}
                              aria-pressed={isPresetActive(preset)}
                            >
                              <PresetThumb preset={preset} className="h-16 w-full" />
                              <span className="mt-0.5 block truncate text-[9px] font-medium text-charcoal">
                                {preset.name}
                              </span>
                            </button>
                          ))}
                        </div>
                        <p className="mt-2 text-[10px] leading-snug text-steel">
                          A preset sets colours, pattern, gradient and number/name. Uploaded logos are kept.
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1.5 border-t border-grey/20 pt-2">
                        <Button variant="secondary" size="sm" onClick={shareDesign} leftIcon={<Share2 size={13} />}>
                          Share
                        </Button>
                        <Button variant="ghost" size="sm" onClick={duplicateCurrent} leftIcon={<Copy size={13} />}>
                          Duplicate
                        </Button>
                      </div>
                    </div>
                  )}

                  {tab === "ai" && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="text-xs font-semibold text-navy">Design assistant</h2>
                        <span className="rounded-full bg-lime/30 px-2 py-0.5 text-[9px] font-semibold uppercase text-navy">
                          On-device
                        </span>
                      </div>
                      <p className="text-[10px] leading-snug text-steel">
                        Describe the kit — sport, colours, mood — and get four complete designs you can apply and edit.
                      </p>
                      <textarea
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value.slice(0, 160))}
                        placeholder="e.g. aggressive navy cricket kit with lime trim"
                        rows={2}
                        className="w-full resize-none rounded-lg border border-grey/40 px-2 py-1.5 text-[11px] outline-none focus:border-navy"
                        aria-label="Describe the design you want"
                      />
                      <Button
                        variant="navy"
                        size="sm"
                        fullWidth
                        onClick={() => {
                          const next = suggestDesigns(aiPrompt, 4, numberEntry?.value || "7");
                          setAiResults(next);
                          toast("info", "Four suggestions ready. Tap one to put it on the 3D garment.");
                        }}
                        leftIcon={<Wand2 size={13} />}
                      >
                        Suggest 4 designs
                      </Button>

                      <div className="grid grid-cols-2 gap-1.5">
                        {aiResults.map((suggestion) => (
                          <button
                            key={suggestion.id}
                            onClick={() => applyDesignPreset(suggestion)}
                            className="rounded-xl border border-grey/40 p-1 text-left transition-colors hover:border-navy/60"
                          >
                            <PresetThumb preset={suggestion} className="h-16 w-full" />
                            <span className="mt-0.5 block truncate text-[9px] font-semibold text-charcoal">
                              {suggestion.name}
                            </span>
                            <span className="mt-0.5 block text-[8px] leading-tight text-steel">
                              {suggestion.rationale}
                            </span>
                          </button>
                        ))}
                      </div>

                      <p className="border-t border-grey/20 pt-2 text-[10px] leading-snug text-steel">
                        Suggestions come from an on-device colour, sport and pattern ruleset, so this works with no AI
                        key and no network. Applying one writes a real design config; every slider below still applies.
                      </p>

                      {/* Compact mic for the AI tab: speak a brief in a supported Indian language and
                          have it turned into a design hint (colour/pattern/sport/number) that feeds the same
                          on-device suggestion engine you already see above. Language quality bar is shown
                          before speech starts so the user can see what the device can actually do. */}
                      <StudioMicButton
                        key={languageForMic}
                        token={token}
                        defaultLanguage={languageForMic}
                        onSuggestion={(hint) => {
                          // The mic has already translated what was said (in Hindi, Tamil, …)
                          // into an English design brief — use that verbatim as the prompt so
                          // the same on-device suggestion engine understands it.
                          const prompt = (hint.text || "").trim();
                          setAiPrompt(prompt);
                          const next = suggestDesigns(prompt, 4, hint.number || numberEntry?.value || "7");
                          setAiResults(next);
                          if (prompt) toast("info", `Voice brief used: “${prompt}”. Tap a card to apply it.`);
                        }}
                      />
                    </div>
                  )}

                  {tab === "colour" && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="text-xs font-semibold text-navy">Colours</h2>
                        <button onClick={resetColours} className="text-[10px] text-steel underline hover:text-navy">
                          Reset
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {COLOUR_SLOTS.map((slot) => (
                          <div key={slot.key} className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={config.colours[slot.key]}
                              onChange={(e) => updateColour(slot.key as keyof ColourSet, e.target.value)}
                              className="h-7 w-7 cursor-pointer rounded-md border border-grey/40 bg-white p-0.5"
                              aria-label={`${slot.label} colour`}
                            />
                            <span className="flex-1 truncate text-[10px] text-charcoal">{slot.label}</span>
                            <input
                              value={config.colours[slot.key]}
                              onChange={(e) => {
                                const value = e.target.value;
                                if (/^#[0-9a-fA-F]{0,6}$/.test(value)) updateColour(slot.key as keyof ColourSet, value);
                              }}
                              className="w-[72px] rounded-md border border-grey/40 px-1.5 py-0.5 text-[10px] uppercase outline-none focus:border-navy"
                              aria-label={`${slot.label} hex value`}
                              maxLength={7}
                            />
                          </div>
                        ))}
                      </div>
                      <div className="border-t border-grey/20 pt-2">
                        <p className="mb-1 text-[10px] text-steel">Apply to primary</p>
                        <div className="flex flex-wrap gap-1.5">
                          {COLOUR_PRESETS.map((preset) => (
                            <button
                              key={preset.hex}
                              onClick={() => updateColour("primary", preset.hex)}
                              className="h-6 w-6 rounded-full border border-grey/50"
                              style={{ backgroundColor: preset.hex }}
                              title={`${preset.name} → primary colour`}
                              aria-label={`Apply ${preset.name} to the primary colour`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {tab === "pattern" && (
                    <div className="space-y-3">
                      <h2 className="text-xs font-semibold text-navy">Pattern</h2>
                      <div className="grid grid-cols-3 gap-1.5">
                        {PATTERNS.map((p) => (
                          <button
                            key={p.id}
                            onClick={() => update({ pattern: p.id })}
                            className={cn(
                              "rounded-lg border p-1 transition-colors",
                              config.pattern === p.id ? "border-navy ring-1 ring-navy/25" : "border-grey/40 hover:border-navy/50"
                            )}
                            aria-pressed={config.pattern === p.id}
                          >
                            <span
                              className="block h-9 w-full rounded-md border border-black/10"
                              style={patternSwatch(p.id, config.colours.primary, config.colours.secondary)}
                            />
                            <span className="mt-0.5 block text-[9px] font-medium text-charcoal">{p.name}</span>
                          </button>
                        ))}
                      </div>
                      <Select
                        label="Fabric"
                        value={config.fabric}
                        onChange={(e) => update({ fabric: e.target.value as DesignConfig["fabric"] })}
                        options={FABRICS.map((f) => ({ value: f.id, label: f.name }))}
                      />
                      <p className="text-[10px] leading-snug text-steel">
                        {FABRICS.find((f) => f.id === config.fabric)?.note}. Fabric changes the rendered surface finish;
                        it is a visual preview, not a verified fabric specification.
                      </p>
                    </div>
                  )}

                  {tab === "gradient" && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="text-xs font-semibold text-navy">Gradient</h2>
                        <button
                          onClick={() => patchGradient({ enabled: !config.gradient.enabled })}
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                            config.gradient.enabled ? "bg-navy text-white" : "bg-grey/15 text-steel"
                          )}
                          aria-pressed={config.gradient.enabled}
                        >
                          {config.gradient.enabled ? "On" : "Off"}
                        </button>
                      </div>
                      <div className="flex gap-2">
                        <label className="flex-1 text-[10px] text-steel">
                          From
                          <input
                            type="color"
                            value={config.gradient.from}
                            onChange={(e) => patchGradient({ from: e.target.value, enabled: true })}
                            className="mt-0.5 h-8 w-full cursor-pointer rounded-lg border border-grey/40 bg-white p-0.5"
                            aria-label="Gradient start colour"
                          />
                        </label>
                        <label className="flex-1 text-[10px] text-steel">
                          To
                          <input
                            type="color"
                            value={config.gradient.to}
                            onChange={(e) => patchGradient({ to: e.target.value, enabled: true })}
                            className="mt-0.5 h-8 w-full cursor-pointer rounded-lg border border-grey/40 bg-white p-0.5"
                            aria-label="Gradient end colour"
                          />
                        </label>
                      </div>
                      <Select
                        label="Direction"
                        value={config.gradient.direction}
                        onChange={(e) => patchGradient({ direction: e.target.value as GradientDirection })}
                        options={GRADIENT_DIRECTIONS.map((d) => ({ value: d.id, label: d.name }))}
                      />
                      <div>
                        <p className="mb-1 text-[10px] text-steel">Blends</p>
                        <div className="grid grid-cols-3 gap-1.5">
                          {GRADIENT_PRESETS.map((g) => (
                            <button
                              key={g.name}
                              onClick={() => patchGradient({ ...g, enabled: true })}
                              className="rounded-lg border border-grey/40 p-0.5"
                              title={g.name}
                              aria-label={`Apply ${g.name} gradient`}
                            >
                              <span
                                className="block h-7 w-full rounded"
                                style={{ background: `linear-gradient(135deg, ${g.from}, ${g.to})` }}
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                      <p className="text-[10px] leading-snug text-steel">
                        The gradient is blended over the selected pattern on every panel and sleeve.
                      </p>
                    </div>
                  )}

                  {tab === "number" && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="text-xs font-semibold text-navy">Player number</h2>
                        {numberEntry && (
                          <button
                            onClick={() => removeText(numberEntry.id)}
                            className="text-[10px] text-red-500 hover:underline"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <input
                        value={numberEntry?.value ?? ""}
                        onChange={(e) =>
                          upsertText("number", { value: e.target.value.replace(/[^0-9]/g, "").slice(0, 3) })
                        }
                        placeholder="10"
                        inputMode="numeric"
                        className="w-full rounded-lg border border-grey/40 px-3 py-2 text-center text-2xl font-bold tracking-widest text-navy outline-none focus:border-navy"
                        aria-label="Player number"
                      />
                      <Select
                        label="Font"
                        value={numberEntry?.font ?? "block"}
                        onChange={(e) => upsertText("number", { font: e.target.value })}
                        options={FONTS.map((f) => ({ value: f.id, label: f.name }))}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <label className="text-[10px] text-steel">
                          Colour
                          <input
                            type="color"
                            value={numberEntry?.colour ?? "#FFFFFF"}
                            onChange={(e) => upsertText("number", { colour: e.target.value })}
                            className="mt-0.5 h-8 w-full cursor-pointer rounded-lg border border-grey/40 bg-white p-0.5"
                            aria-label="Number colour"
                          />
                        </label>
                        <label className="text-[10px] text-steel">
                          Size {numberEntry?.sizePx ?? 190}px
                          <input
                            type="range"
                            min={80}
                            max={240}
                            step={5}
                            value={numberEntry?.sizePx ?? 190}
                            onChange={(e) => upsertText("number", { sizePx: Number(e.target.value) })}
                            className="w-full accent-navy"
                            aria-label="Number size"
                          />
                        </label>
                      </div>
                      <Select
                        label="Placement"
                        value={numberEntry?.placement ?? "upper-back"}
                        onChange={(e) => upsertText("number", { placement: e.target.value as Placement })}
                        options={PLACEMENTS.map((p) => ({ value: p.id, label: p.name }))}
                      />
                      <p className="text-[10px] leading-snug text-steel">
                        Numbers default to the upper back. Use the Text tab for extra text elements.
                      </p>
                    </div>
                  )}

                  {tab === "name" && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="text-xs font-semibold text-navy">Player name</h2>
                        {nameEntry && (
                          <button
                            onClick={() => removeText(nameEntry.id)}
                            className="text-[10px] text-red-500 hover:underline"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <input
                        value={nameEntry?.value ?? ""}
                        onChange={(e) => upsertText("player", { value: e.target.value.slice(0, 20) })}
                        placeholder="e.g. RAHUL"
                        className="w-full rounded-lg border border-grey/40 px-3 py-2 text-center text-base font-semibold uppercase tracking-wide text-navy outline-none focus:border-navy"
                        aria-label="Player name"
                      />
                      <Select
                        label="Font"
                        value={nameEntry?.font ?? "sans"}
                        onChange={(e) => upsertText("player", { font: e.target.value })}
                        options={FONTS.map((f) => ({ value: f.id, label: f.name }))}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <label className="text-[10px] text-steel">
                          Colour
                          <input
                            type="color"
                            value={nameEntry?.colour ?? "#FFFFFF"}
                            onChange={(e) => upsertText("player", { colour: e.target.value })}
                            className="mt-0.5 h-8 w-full cursor-pointer rounded-lg border border-grey/40 bg-white p-0.5"
                            aria-label="Name colour"
                          />
                        </label>
                        <label className="text-[10px] text-steel">
                          Size {nameEntry?.sizePx ?? 88}px
                          <input
                            type="range"
                            min={40}
                            max={160}
                            step={4}
                            value={nameEntry?.sizePx ?? 88}
                            onChange={(e) => upsertText("player", { sizePx: Number(e.target.value) })}
                            className="w-full accent-navy"
                            aria-label="Name size"
                          />
                        </label>
                      </div>
                      <Select
                        label="Placement"
                        value={nameEntry?.placement ?? "upper-back"}
                        onChange={(e) => upsertText("player", { placement: e.target.value as Placement })}
                        options={PLACEMENTS.map((p) => ({ value: p.id, label: p.name }))}
                      />
                      <p className="text-[10px] leading-snug text-steel">
                        Names sit above the number on the back by default.
                      </p>
                    </div>
                  )}

                  {tab === "text" && (
                    <div className="space-y-3">
                      <h2 className="text-xs font-semibold text-navy">Text</h2>
                      <div className="flex flex-wrap gap-1.5">
                        {FREE_TEXT_KINDS.map((kind) => (
                          <button
                            key={kind.value}
                            onClick={() => addText(kind.value)}
                            className="rounded-full border border-grey/40 bg-white px-2 py-0.5 text-[10px] font-medium text-charcoal hover:border-navy hover:text-navy"
                          >
                            + {kind.label}
                          </button>
                        ))}
                      </div>

                      {freeTexts.length === 0 && (
                        <p className="text-[10px] text-steel">Add a team name, sponsor logo text or any custom text.</p>
                      )}

                      <div className="space-y-2">
                        {freeTexts.map((entry) => (
                          <div key={entry.id} className="rounded-lg border border-grey/40 p-2">
                            <div className="flex items-center gap-1.5">
                              <input
                                value={entry.value}
                                onChange={(e) => patchText(entry.id, { value: e.target.value.slice(0, 24) })}
                                placeholder={TEXT_KINDS.find((k) => k.value === entry.kind)?.placeholder}
                                className="min-w-0 flex-1 rounded-md border border-grey/40 px-2 py-1 text-[11px] outline-none focus:border-navy"
                                aria-label="Text value"
                              />
                              <button
                                onClick={() => removeText(entry.id)}
                                className="rounded p-1 text-red-500 hover:bg-red-50"
                                aria-label="Remove text element"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                              <Select
                                value={entry.placement}
                                onChange={(e) => patchText(entry.id, { placement: e.target.value as Placement })}
                                options={PLACEMENTS.map((p) => ({ value: p.id, label: p.name }))}
                              />
                              <Select
                                value={entry.font}
                                onChange={(e) => patchText(entry.id, { font: e.target.value })}
                                options={FONTS.map((f) => ({ value: f.id, label: f.name }))}
                              />
                            </div>
                            <div className="mt-1.5 flex items-center gap-2">
                              <input
                                type="color"
                                value={entry.colour}
                                onChange={(e) => patchText(entry.id, { colour: e.target.value })}
                                className="h-6 w-6 cursor-pointer rounded border border-grey/40 bg-white p-0.5"
                                aria-label="Text colour"
                              />
                              <input
                                type="range"
                                min={32}
                                max={200}
                                step={4}
                                value={entry.sizePx}
                                onChange={(e) => patchText(entry.id, { sizePx: Number(e.target.value) })}
                                className="flex-1 accent-navy"
                                aria-label="Text size"
                              />
                              <span className="w-9 text-right text-[9px] text-steel">{entry.sizePx}px</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {tab === "logo" && (
                    <div className="space-y-3">
                      <h2 className="text-xs font-semibold text-navy">Logos &amp; images</h2>
                      <p className="text-[10px] text-steel">
                        PNG, JPEG or WebP · max 2 MB each · transparency preserved. You can pick several files at once.
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="cursor-pointer">
                          <span className="flex items-center justify-center gap-1.5 rounded-lg bg-navy/5 px-2 py-2 text-[11px] font-medium text-navy hover:bg-navy/10">
                            {busy === "upload" ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                            Team logo
                          </span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            multiple
                            className="hidden"
                            onChange={(e) => {
                              void handleLogoUpload(e.target.files, "Team logo");
                              e.target.value = "";
                            }}
                          />
                        </label>
                        <label className="cursor-pointer">
                          <span className="flex items-center justify-center gap-1.5 rounded-lg bg-navy/5 px-2 py-2 text-[11px] font-medium text-navy hover:bg-navy/10">
                            {busy === "upload" ? <Loader2 size={13} className="animate-spin" /> : <ImagePlus size={13} />}
                            Sponsor
                          </span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            multiple
                            className="hidden"
                            onChange={(e) => {
                              void handleLogoUpload(e.target.files, "Sponsor logo");
                              e.target.value = "";
                            }}
                          />
                        </label>
                        <label className="col-span-2 cursor-pointer">
                          <span className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-navy/25 bg-white px-2 py-2 text-[11px] font-medium text-navy hover:bg-navy/5">
                            {busy === "upload" ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                            Upload photos from device / camera
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            onChange={(e) => {
                              void handleLogoUpload(e.target.files, "Photo");
                              e.target.value = "";
                            }}
                          />
                        </label>
                      </div>

                      <div className="space-y-2">
                        {config.logos.length === 0 && <p className="text-[10px] text-steel">No images placed yet.</p>}
                        {config.logos.map((logo) => (
                          <div key={logo.id} className="rounded-lg border border-grey/40 p-2">
                            <div className="flex items-center gap-2">
                              <img
                                src={logo.url}
                                alt={logo.label}
                                className="h-8 w-8 rounded-md border border-grey/30 object-contain"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[10px] font-medium text-charcoal">{logo.label}</p>
                                <p className="text-[9px] text-steel">
                                  {PLACEMENTS.find((p) => p.id === logo.placement)?.name}
                                </p>
                              </div>
                              <button
                                onClick={() => update({ logos: config.logos.filter((l) => l.id !== logo.id) })}
                                className="rounded-md p-1 text-red-500 hover:bg-red-50"
                                aria-label={`Remove ${logo.label}`}
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                            <Select
                              className="mt-1.5"
                              value={logo.placement}
                              onChange={(e) => patchLogo(logo.id, { placement: e.target.value as Placement })}
                              options={PLACEMENTS.map((p) => ({ value: p.id, label: p.name }))}
                            />
                            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                              <label className="text-[9px] text-steel">
                                Size
                                <input
                                  type="range"
                                  min={0.4}
                                  max={2.4}
                                  step={0.1}
                                  value={logo.scale}
                                  onChange={(e) => patchLogo(logo.id, { scale: Number(e.target.value) })}
                                  className="w-full accent-navy"
                                  aria-label="Logo size"
                                />
                              </label>
                              <label className="text-[9px] text-steel">
                                Rotate {Math.round(logo.rotation)}°
                                <input
                                  type="range"
                                  min={-180}
                                  max={180}
                                  step={5}
                                  value={logo.rotation}
                                  onChange={(e) => patchLogo(logo.id, { rotation: Number(e.target.value) })}
                                  className="w-full accent-navy"
                                  aria-label="Logo rotation"
                                />
                              </label>
                              <label className="text-[9px] text-steel">
                                Move X
                                <input
                                  type="range"
                                  min={0}
                                  max={1}
                                  step={0.02}
                                  value={logo.offsetX}
                                  onChange={(e) => patchLogo(logo.id, { offsetX: Number(e.target.value) })}
                                  className="w-full accent-navy"
                                  aria-label="Logo horizontal position"
                                />
                              </label>
                              <label className="text-[9px] text-steel">
                                Move Y
                                <input
                                  type="range"
                                  min={0}
                                  max={1}
                                  step={0.02}
                                  value={logo.offsetY}
                                  onChange={(e) => patchLogo(logo.id, { offsetY: Number(e.target.value) })}
                                  className="w-full accent-navy"
                                  aria-label="Logo vertical position"
                                />
                              </label>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </aside>

          {/* CENTRE — viewport. Sticky on desktop so the garment stays in view while the
              control rail scrolls. */}
          <div className="order-1 min-w-0 xl:order-2 xl:sticky xl:top-20 xl:self-start">
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0A0C10] shadow-lift ring-1 ring-volt/10">
              <div className="h-[60vh] min-h-[380px] sm:h-[62vh] xl:h-[calc(100vh-11rem)] xl:min-h-[520px]">
                <StudioCanvas
                  config={config}
                  view={config.view}
                  viewNonce={viewNonce}
                  apiRef={apiRef}
                  onModelStatus={setModelStatus}
                  onViewChange={setView}
                />
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/40">
              <span>
                Camera: <strong className="capitalize text-white/80">{config.view}</strong> ·{" "}
                {modelStatus === "glb" ? "GLB garment model" : "Parametric garment geometry"}
              </span>
              <div className="flex gap-2">
                <button onClick={() => setTryOnOpen(true)} className="underline decoration-white/20 hover:text-white">
                  Camera preview (2D)
                </button>
                <button onClick={downloadPreview} className="underline decoration-white/20 hover:text-white">
                  Download front preview
                </button>
              </div>
              {tryOnOpen && (
                <CameraTryOn
                  onClose={() => setTryOnOpen(false)}
                  getOverlay={() => apiRef.current?.capture("front", { cutout: true }) ?? null}
                />
              )}
            </div>
          </div>

          {/* RIGHT — summary & actions */}
          <aside className="order-3 space-y-4 xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:self-start xl:overflow-y-auto xl:pl-1">
            {/* Flat front/back sheets from the same design data as the 3D cloth. */}
            <Card className="p-3">
              <JerseyFlat config={config} />
            </Card>

            <Card className="p-4">
              <h2 className="text-sm font-semibold text-navy">Design summary</h2>
              <dl className="mt-2 space-y-1.5 text-[11px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-steel">Product</dt>
                  <dd className="text-right font-medium text-charcoal">
                    {sourceName ?? garment.name}
                    <span className="block text-[9px] font-normal text-steel">
                      {sourceSlug ?? garment.category}
                    </span>
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-steel">Fabric</dt>
                  <dd className="font-medium text-charcoal">{FABRICS.find((f) => f.id === config.fabric)?.name}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-steel">Pattern</dt>
                  <dd className="font-medium capitalize text-charcoal">{config.pattern}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-steel">Gradient</dt>
                  <dd className="font-medium capitalize text-charcoal">
                    {config.gradient.enabled ? config.gradient.direction : "Off"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-steel">Images</dt>
                  <dd className="font-medium text-charcoal">{config.logos.length}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-steel">Text elements</dt>
                  <dd className="font-medium text-charcoal">{config.texts.filter((t) => t.value.trim()).length}</dd>
                </div>
              </dl>

              <p className="mt-2 border-t border-grey/20 pt-2 text-[9px] leading-snug text-steel">
                3D garment: “Sports Jersey” by vinish.dev, CC BY 4.0.
              </p>

              <div className="mt-3 grid grid-cols-4 gap-1.5">
                {colourSummary.map((slot) => (
                  <div key={slot.key} className="text-center">
                    <div
                      className="mx-auto h-7 w-7 rounded-full border border-grey/40"
                      style={{ backgroundColor: slot.hex }}
                      title={`${slot.label}: ${slot.hex}`}
                    />
                    <p className="mt-0.5 text-[9px] leading-tight text-steel">{slot.label.split(" ")[0]}</p>
                  </div>
                ))}
              </div>

              {config.texts.filter((t) => t.value.trim()).length > 0 && (
                <ul className="mt-3 space-y-1 border-t border-grey/20 pt-2 text-[11px] text-charcoal">
                  {config.texts
                    .filter((t) => t.value.trim())
                    .map((t) => (
                      <li key={t.id} className="flex items-center justify-between gap-2">
                        <span className="truncate">{t.value}</span>
                        <span className="shrink-0 text-[10px] text-steel">
                          {PLACEMENTS.find((p) => p.id === t.placement)?.name}
                        </span>
                      </li>
                    ))}
                </ul>
              )}
            </Card>

            <Card className="p-4 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <Select
                  label="Size"
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  options={sizes.map((s) => ({ value: s, label: s }))}
                />
                <Select
                  label="Quantity"
                  value={String(quantity)}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  options={Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))}
                />
              </div>
              <Button
                variant="navy"
                fullWidth
                onClick={handleAddToCart}
                isLoading={busy === "cart"}
                leftIcon={<ShoppingBag size={15} />}
              >
                Add to cart
              </Button>
              <Button
                variant="primary"
                fullWidth
                onClick={handleSave}
                isLoading={busy === "save"}
                leftIcon={<Save size={15} />}
              >
                {savedId ? "Update saved design" : "Save design"}
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" fullWidth onClick={shareDesign} leftIcon={<Share2 size={14} />}>
                  Share
                </Button>
                <Button variant="secondary" fullWidth onClick={duplicateCurrent} leftIcon={<Copy size={14} />}>
                  Duplicate
                </Button>
              </div>
              <Button variant="secondary" fullWidth onClick={downloadPreview} leftIcon={<Download size={15} />}>
                Download preview
              </Button>
              <p className="pt-1 text-[10px] leading-snug text-steel">
                Final price, including customisation charges, is calculated by the backend when the item enters your
                cart. Viewport captures are review images, not print-ready production files.
              </p>
              {!token && (
                <p className="text-[11px] text-amber-700">
                  <Link href="/account" className="underline">
                    Sign in
                  </Link>{" "}
                  to save designs, upload images for storage, and add this kit to your cart.
                </p>
              )}
            </Card>

            {showSaved && (
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-navy">My designs</h2>
                  <button onClick={() => setShowSaved(false)} aria-label="Close saved designs">
                    <X size={14} className="text-steel" />
                  </button>
                </div>
                {busy === "list" && <p className="mt-2 text-[11px] text-steel">Loading…</p>}
                {busy !== "list" && savedDesigns.length === 0 && (
                  <p className="mt-2 text-[11px] text-steel">
                    No saved designs yet. Save one to reopen and edit it later.
                  </p>
                )}
                <ul className="mt-2 space-y-2">
                  {savedDesigns.map((design) => (
                    <li key={design.id} className="rounded-xl border border-grey/40 p-2">
                      <div className="flex items-center gap-2">
                        {design.previewUrl ? (
                          <img src={design.previewUrl} alt="" className="h-10 w-10 rounded-md object-cover" />
                        ) : (
                          <div className="h-10 w-10 rounded-md bg-grey/20" />
                        )}
                        <button onClick={() => loadSaved(design)} className="min-w-0 flex-1 text-left">
                          <p className="truncate text-[11px] font-medium text-charcoal">{design.name}</p>
                          <p className="text-[10px] text-steel">
                            {new Date(design.updatedAt).toLocaleDateString("en-IN")}
                          </p>
                        </button>
                        <button
                          onClick={() => void copySaved(design.id)}
                          className="rounded p-1 text-steel hover:text-navy"
                          aria-label={`Duplicate ${design.name}`}
                        >
                          <Copy size={12} />
                        </button>
                        <button
                          onClick={() => void removeSaved(design.id)}
                          className="rounded p-1 text-red-500 hover:bg-red-50"
                          aria-label={`Delete ${design.name}`}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            <Card className="p-4">
              <details>
                <summary className="flex cursor-pointer list-none items-center justify-between text-[11px] font-medium text-steel">
                  Configuration JSON
                  <ChevronRight size={12} />
                </summary>
                <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-grey/5 p-2 font-mono text-[9px] text-charcoal">
                  {JSON.stringify(config, null, 2)}
                </pre>
              </details>
            </Card>
          </aside>
        </div>
      </div>
    </main>
  );
}
