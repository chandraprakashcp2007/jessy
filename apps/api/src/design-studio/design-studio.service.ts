import { Injectable } from "@nestjs/common";

// Design Studio API — the 3D configurator and AI design endpoints are served here.
// The actual 3D scene (React Three Fiber, GLB models, texture mapping) is client-side.
// This service provides:
//   - Design configuration CRUD (delegated to DesignsModule in production)
//   - Preview generation (placeholder in demo)
//   - Export (placeholder in demo)
//   - Product/asset metadata for the studio

export interface DesignConfig {
  jerseyType?: string;
  side?: "front" | "back" | "left" | "right";
  baseColour?: string;
  accentColour?: string;
  pattern?: string;
  fabric?: string;
  playerName?: string;
  playerNumber?: string;
  textColour?: string;
  fontFamily?: string;
  logoUrl?: string | null;
  logoPlacement?: { x: number; y: number; scale: number };
  sponsorUrl?: string | null;
  sponsorPlacement?: { x: number; y: number; scale: number };
  sponsorName?: string;
}

export interface ProductForStudio {
  id: string;
  name: string;
  slug: string;
  category: string;
  isCustomisable: boolean;
  colours: Array<{ name: string; hex: string }>;
  sizes: string[];
}

const STUDIO_PRODUCTS: ProductForStudio[] = [
  { id: "1", name: "Pro Cricket Jersey — Navy", slug: "pro-cricket-jersey-navy", category: "Cricket", isCustomisable: true, colours: [{ name: "Navy", hex: "#101B2D" }, { name: "Lime", hex: "#C8F000" }, { name: "White", hex: "#FFFFFF" }], sizes: ["XS", "S", "M", "L", "XL", "XXL"] },
  { id: "2", name: "Action Football Kit — Green", slug: "action-football-kit-green", category: "Football", isCustomisable: true, colours: [{ name: "Green", hex: "#38A169" }], sizes: ["XS", "S", "M", "L", "XL", "XXL"] },
  { id: "3", name: "Street Basketball Jersey — Black", slug: "street-basketball-jersey-black", category: "Basketball", isCustomisable: true, colours: [{ name: "Black", hex: "#242B35" }], sizes: ["XS", "S", "M", "L", "XL", "XXL"] },
  { id: "4", name: "Volleyball Match Jersey — White", slug: "volleyball-match-jersey-white", category: "Volleyball", isCustomisable: true, colours: [{ name: "White", hex: "#FFFFFF" }], sizes: ["XS", "S", "M", "L", "XL", "XXL"] },
  { id: "5", name: "Kabaddi Competition Kit — Blue", slug: "kabaddi-competition-kit-blue", category: "Kabaddi", isCustomisable: true, colours: [{ name: "Blue", hex: "#2B6CB0" }], sizes: ["XS", "S", "M", "L", "XL", "XXL"] },
];

@Injectable()
export class DesignStudioService {
  async products() {
    return { data: STUDIO_PRODUCTS };
  }

  async product(slug: string) {
    const p = STUDIO_PRODUCTS.find((x) => x.slug === slug);
    if (!p) return null;
    return { data: p };
  }

  async saveDesign(userId: string, productId: string, config: DesignConfig, name?: string) {
    const { DesignsService } = await import("../designs/designs.service");
    // In production, import the real DesignsService and persist.
    // Stub: echo back a saved-design-shaped response.
    const id = `des_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    return {
      success: true,
      data: {
        id,
        userId,
        productId,
        name: name || "Untitled design",
        description: undefined,
        type: "JERSEY",
        configuration: config,
        previewUrl: null,
        status: "SAVED",
        isPublic: false,
        isTemplate: false,
        usesAI: false,
        createdAt: now,
        updatedAt: now,
      },
      message: "Design saved. In production, this persists to the Designs table and uploads a preview image.",
    };
  }

  async preview(config: DesignConfig) {
    // In production: render the 3D scene to a PNG on the server (or return a client-rendered image).
    // Demo: return a placeholder preview URL derived from the config.
    const hash = Buffer.from(JSON.stringify(config)).toString("base64url").slice(0, 12);
    return {
      success: true,
      data: {
        previewUrl: `https://picsum.photos/seed/studio-preview-${hash}/800/1000`,
        note: "Preview is a placeholder. In production this returns a rendered 3D preview image.",
      },
    };
  }

  async export(config: DesignConfig, format: "png" | "json") {
    // In production: generate and deliver the export.
    if (format === "json") {
      return {
        success: true,
        data: {
          config,
          exportedAt: new Date().toISOString(),
          note: "JSON export of the current design configuration.",
        },
      };
    }
    return {
      success: true,
      data: {
        downloadUrl: `https://picsum.photos/seed/studio-export-${Buffer.from(JSON.stringify(config)).toString("base64url").slice(0, 12)}/800/1000`,
        note: "PNG export is a placeholder. In production this returns a rendered 3D preview image or a downloadable asset.",
      },
    };
  }

  async defaultConfig(productId: string) {
    return {
      jerseyType: productId === "1" ? "cricket" : productId === "2" ? "football" : productId === "3" ? "basketball" : "custom",
      side: "front",
      baseColour: "#101B2D",
      accentColour: "#C8F000",
      pattern: "none",
      fabric: "standard",
      playerName: "",
      playerNumber: "",
      textColour: "#FFFFFF",
      fontFamily: "sans",
      logoUrl: null,
      logoPlacement: { x: 0.5, y: 0.25, scale: 1 },
      sponsorUrl: null,
      sponsorPlacement: { x: 0.5, y: 0.75, scale: 1 },
      sponsorName: "",
    };
  }
}
