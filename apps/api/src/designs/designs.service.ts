import { PersistentMap } from "../persistence/store";
import { BadRequestException, Injectable } from "@nestjs/common";

// IMPORTANT — PERSISTENCE
// This service keeps designs in an in-memory Map because no PostgreSQL instance is
// configured for this workspace (see database/README). The payload shape, ownership
// checks and JSON configuration are exactly the Prisma `Design` model fields, so moving
// to Prisma is a drop-in change:
//
//   const design = await this.prisma.design.create({ data: { ... } });
//
// Every response reports persistence: "memory" so no caller can mistake this for durable storage.

export interface DesignConfig {
  schema?: number;
  productId?: string;
  modelId?: string;
  colours?: Record<string, string>;
  fabric?: string;
  pattern?: string;
  logos?: unknown[];
  texts?: unknown[];
  view?: string;
  designName?: string;
  [key: string]: unknown;
}

export interface Design {
  id: string;
  userId: string;
  productId?: string;
  name: string;
  description?: string;
  type: string;
  configuration: DesignConfig;
  previewUrl?: string | null;
  previewUpdatedAt?: string | null;
  status: string;
  isPublic: boolean;
  isTemplate: boolean;
  usesAI: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoredAsset {
  id: string;
  userId: string;
  mimeType: string;
  bytes: number;
  url: string;
}

const designs = new PersistentMap<Design>("designs");
const assets = new PersistentMap<StoredAsset>("design_assets");

const MAX_ASSET_BYTES = 2 * 1024 * 1024; // 2 MB per uploaded image

const MAGIC: Array<{ mime: string; test: (b: Buffer) => boolean }> = [
  { mime: "image/png", test: (b) => b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { mime: "image/jpeg", test: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    mime: "image/webp",
    test: (b) => b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP",
  },
];

@Injectable()
export class DesignsService {
  constructor() {
    if (process.env["NODE_ENV"] !== "production") this.seedDemoDesigns();
  }

  /** Saved designs for the demo customer (usr_customer) so /account/saved-designs is not empty. */
  private seedDemoDesigns() {
    const seeds: Design[] = [
      {
        id: "des_demo_1001",
        userId: "usr_customer",
        productId: "pro-cricket-jersey-navy",
        name: "Metros CC home kit",
        description: "Club navy with lime trim, crest on the left chest.",
        type: "JERSEY",
        configuration: {
          schema: 1,
          productId: "pro-cricket-jersey-navy",
          colours: { primary: "#10233f", secondary: "#c6f24e" },
          fabric: "Dry-Fit",
          pattern: "sash",
          texts: [
            { id: "t1", text: "METROS CC", placement: "front", fontSize: 26 },
            { id: "t2", text: "07", placement: "back", fontSize: 48 },
          ],
          logos: [],
          view: "front",
          designName: "Metros CC home kit",
        },
        previewUrl: null,
        previewUpdatedAt: null,
        status: "SAVED",
        isPublic: false,
        isTemplate: false,
        usesAI: false,
        createdAt: "2026-11-07T10:15:00.000Z",
        updatedAt: "2026-11-07T10:15:00.000Z",
      },
      {
        id: "des_demo_1002",
        userId: "usr_customer",
        productId: "action-football-kit-green",
        name: "Academy training kit",
        description: "AI-assisted concept: green and white vertical stripes.",
        type: "JERSEY",
        configuration: {
          schema: 1,
          productId: "action-football-kit-green",
          colours: { primary: "#0f7a4a", secondary: "#ffffff" },
          fabric: "Dry-Fit",
          pattern: "stripes",
          texts: [{ id: "t1", text: "ACADEMY", placement: "front", fontSize: 22 }],
          logos: [],
          view: "front",
          designName: "Academy training kit",
        },
        previewUrl: null,
        previewUpdatedAt: null,
        status: "SAVED",
        isPublic: false,
        isTemplate: false,
        usesAI: true,
        createdAt: "2026-11-21T07:40:00.000Z",
        updatedAt: "2026-11-22T09:05:00.000Z",
      },
    ];

    for (const design of seeds) {
      designs.set(design.id, design);
    }
  }

  /** Validates a base64 image payload by decoding it and checking the real magic bytes. */
  private validateImage(dataUrl: string, declaredMime?: string) {
    if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:")) {
      throw new BadRequestException("Image must be a base64 data URL.");
    }
    const match = /^data:([a-z/+.-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl);
    if (!match) {
      throw new BadRequestException("Malformed image payload.");
    }
    const [, headerMime, base64] = match;
    const buffer = Buffer.from(base64.replace(/\s/g, ""), "base64");
    if (buffer.length === 0) throw new BadRequestException("Image payload is empty.");
    if (buffer.length > MAX_ASSET_BYTES) {
      throw new BadRequestException("Image must be 2 MB or smaller.");
    }
    const detected = MAGIC.find((m) => m.test(buffer));
    if (!detected) {
      throw new BadRequestException("Only PNG, JPEG or WebP images are accepted.");
    }
    if (declaredMime && declaredMime !== detected.mime) {
      throw new BadRequestException("Declared image type does not match the file contents.");
    }
    if (headerMime !== detected.mime) {
      throw new BadRequestException("Image data URL type does not match the file contents.");
    }
    return { mimeType: detected.mime, bytes: buffer.length };
  }

  /**
   * Stores an uploaded logo/sponsor image and returns a URL the studio can render.
   * The image bytes are validated server-side; the client filename is never trusted.
   */
  async storeAsset(userId: string, input: { dataUrl: string; fileName?: string; mimeType?: string }) {
    const { mimeType, bytes } = this.validateImage(input.dataUrl, input.mimeType);
    const id = `ast_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const asset: StoredAsset = { id, userId, mimeType, bytes, url: input.dataUrl };
    assets.set(id, asset);
    return {
      success: true,
      data: {
        id,
        url: asset.url,
        mimeType,
        bytes,
        persistence: "memory" as const,
        note:
          "Validated and stored in memory. Production must upload the bytes to object storage (S3/R2) " +
          "and return the public URL, with the same magic-byte validation.",
      },
    };
  }

  async list(userId: string, options?: { productId?: string; status?: string }) {
    const items = Array.from(designs.values())
      .filter((d) => d.userId === userId)
      .filter((d) => (options?.productId ? d.productId === options.productId : true))
      .filter((d) => (options?.status ? d.status === options.status : true))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    return { data: items, meta: { total: items.length, persistence: "memory" as const } };
  }

  async create(
    userId: string,
    input: {
      productId?: string;
      name: string;
      description?: string;
      type?: string;
      configuration: DesignConfig;
      previewUrl?: string | null;
      isPublic?: boolean;
      usesAI?: boolean;
    }
  ) {
    if (!input.configuration || typeof input.configuration !== "object") {
      throw new BadRequestException("A design configuration object is required.");
    }
    let previewUrl: string | null = null;
    if (input.previewUrl) {
      // Previews may be a JPEG capture or a PNG export; both are validated by magic bytes.
      this.validateImage(input.previewUrl);
      previewUrl = input.previewUrl;
    }
    const id = `des_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    const design: Design = {
      id,
      userId,
      productId: input.productId ?? (input.configuration.productId as string | undefined),
      name: (input.name || "Untitled design").slice(0, 120),
      description: input.description,
      type: input.type || "JERSEY",
      configuration: input.configuration,
      previewUrl,
      previewUpdatedAt: previewUrl ? now : null,
      status: "SAVED",
      isPublic: input.isPublic ?? false,
      isTemplate: false,
      usesAI: input.usesAI ?? false,
      createdAt: now,
      updatedAt: now,
    };
    designs.set(id, design);
    return { success: true, data: design, message: "Design saved.", persistence: "memory" as const };
  }

  async findOne(id: string, userId: string) {
    const design = designs.get(id);
    // Ownership check: a design is only visible to the customer who created it.
    if (!design || design.userId !== userId) return null;
    return { data: design };
  }

  async update(
    id: string,
    userId: string,
    input: {
      name?: string;
      description?: string;
      configuration?: DesignConfig;
      status?: string;
      previewUrl?: string | null;
    }
  ) {
    const design = designs.get(id);
    if (!design || design.userId !== userId) return null;
    const now = new Date().toISOString();
    if (input.name !== undefined) design.name = input.name.slice(0, 120);
    if (input.description !== undefined) design.description = input.description;
    if (input.configuration !== undefined) {
      if (typeof input.configuration !== "object") {
        throw new BadRequestException("Configuration must be an object.");
      }
      design.configuration = { ...design.configuration, ...input.configuration };
      if (design.configuration.productId) design.productId = design.configuration.productId as string;
    }
    if (input.previewUrl !== undefined) {
      if (input.previewUrl) this.validateImage(input.previewUrl);
      design.previewUrl = input.previewUrl;
      design.previewUpdatedAt = input.previewUrl ? now : null;
    }
    if (input.status !== undefined) design.status = input.status;
    design.updatedAt = now;
    designs.set(id, design);
    return { success: true, data: design };
  }

  /** Attaches a captured viewport preview to a saved design. */
  async attachPreview(id: string, userId: string, dataUrl: string, side: "front" | "back" | "combined" = "front") {
    const design = designs.get(id);
    if (!design || design.userId !== userId) return null;
    const { bytes } = this.validateImage(dataUrl);
    const now = new Date().toISOString();
    design.previewUrl = dataUrl;
    design.previewUpdatedAt = now;
    design.updatedAt = now;
    design.configuration = {
      ...design.configuration,
      previewSide: side,
    };
    designs.set(id, design);
    return {
      success: true,
      data: { id, previewUrl: design.previewUrl, bytes, side },
      note: "Preview is a viewport capture for design review — not a print-ready production file.",
    };
  }

  async delete(id: string, userId: string) {
    const design = designs.get(id);
    if (!design || design.userId !== userId) return null;
    designs.delete(id);
    return { success: true, message: "Design deleted." };
  }

  async duplicate(id: string, userId: string) {
    const design = designs.get(id);
    if (!design || design.userId !== userId) return null;
    const now = new Date().toISOString();
    const newId = `des_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const copy: Design = {
      ...design,
      id: newId,
      name: `${design.name} (copy)`.slice(0, 120),
      createdAt: now,
      updatedAt: now,
    };
    designs.set(newId, copy);
    return { success: true, data: copy };
  }
}
