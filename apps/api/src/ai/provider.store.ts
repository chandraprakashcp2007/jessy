import { PersistentMap } from "../persistence/store";
import { Injectable } from "@nestjs/common";
import * as crypto from "crypto";
import { v4 as uuidv4 } from "uuid";
import type {
  AiCapability,
  AiProviderRecord,
  AiRequestRecord,
  CostTier,
  GeneratedPatternRecord,
  GatewaySettings,
} from "./ai.types";

// ----------------------------------------------------------------------
// Provider registry
//
// Mirrors the rest of this API: state lives in memory (see AuthService,
// OrdersService and DesignsService) while `database/prisma/schema.prisma`
// carries the matching tables for a PostgreSQL deployment.
//
// API keys are NEVER stored in plain text. `encryptSecret()` produces
// v1:<iv>:<tag>:<ciphertext> with AES-256-GCM and a key derived from
// AI_CREDENTIAL_SECRET (falls back to JWT_SECRET in development). A key is
// only decrypted inside the outgoing fetch, never returned by an endpoint.
// ----------------------------------------------------------------------

const ALGORITHM = "aes-256-gcm";
const MAX_REQUEST_LOG = 400;

function secretKey(): Buffer {
  const secret =
    process.env["AI_CREDENTIAL_SECRET"] ||
    process.env["JWT_SECRET"] ||
    "spized-dev-only-credential-secret";
  return crypto.createHash("sha256").update(secret).digest();
}

export function encryptSecret(plain: string): string {
  if (!plain) return "";
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, secretKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return `v1:${iv.toString("base64")}:${cipher.getAuthTag().toString("base64")}:${encrypted.toString("base64")}`;
}

export function decryptSecret(payload: string): string {
  if (!payload) return "";
  const parts = payload.split(":");
  if (parts.length !== 4 || parts[0] !== "v1") return "";
  try {
    const iv = Buffer.from(parts[1], "base64");
    const tag = Buffer.from(parts[2], "base64");
    const data = Buffer.from(parts[3], "base64");
    const decipher = crypto.createDecipheriv(ALGORITHM, secretKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return "";
  }
}

/** Last four characters only — enough for an administrator to tell keys apart. */
export function maskKey(plain: string): string | null {
  if (!plain) return null;
  return `••••••••${plain.slice(-4)}`;
}

@Injectable()
export class ProviderStore {
  private providers = new Map<string, AiProviderRecord>();
  /** provider id → AES-GCM encrypted API key. */
  private credentials = new Map<string, string>();
  private requests: AiRequestRecord[] = [];
  private patterns = new PersistentMap<GeneratedPatternRecord>("ai_patterns");
  private userDailyCounts = new PersistentMap<{ day: string; image: number; text: number }>("ai_daily_usage");

  settings: GatewaySettings = {
    primary: { image: null, text: null },
    allowPaidFailover: false,
    maxAttempts: parseInt(process.env["AI_MAX_PROVIDER_ATTEMPTS"] ?? "3", 10) || 3,
    requestTimeoutMs: 75000,
    dailyImageLimit: parseInt(process.env["AI_DAILY_IMAGE_LIMIT"] ?? "25", 10) || 25,
    dailyTextLimit: parseInt(process.env["AI_DAILY_TEXT_LIMIT"] ?? "100", 10) || 100,
    updatedAt: new Date().toISOString(),
  };

  constructor() {
    this.seed();
  }

  // ------------------------------------------------------------------
  // Seeding from the environment
  // ------------------------------------------------------------------
  private seed() {
    const now = new Date().toISOString();
    const provider = (process.env["AI_API_PROVIDER"] || "pollinations").toLowerCase();
    const baseUrl = (process.env["AI_API_BASE_URL"] || "").trim();
    const model = (process.env["AI_DESIGN_MODEL"] || "").trim();
    const key = (process.env["AI_API_KEY"] || "").trim();

    // Keyless free image provider — works without an account, rate limited.
    const pollinations: AiProviderRecord = {
      id: "prov_pollinations",
      name: "Pollinations (free, keyless)",
      protocol: "pollinations",
      baseUrl: baseUrl && provider === "pollinations" ? baseUrl : "https://image.pollinations.ai",
      defaultModel: model && provider === "pollinations" ? model : "flux",
      models: ["flux", "turbo"],
      capabilities: ["image"],
      enabled: provider === "pollinations" || !key,
      priority: 5,
      costTier: "free",
      requiresKey: false,
      quotaNote:
        "Keyless free tier: about one image every 45 seconds per IP and often saturated. " +
        "Add a free API key from enter.pollinations.ai to switch to the token endpoint.",
      estimatedCostPerImageUsd: 0,
      verified: false,
      createdAt: now,
      updatedAt: now,
    };
    this.providers.set(pollinations.id, pollinations);

    // OpenAI-compatible provider. Seeded from .env when a key is present, so an
    // existing deployment keeps working; otherwise it waits for admin config.
    const openai: AiProviderRecord = {
      id: "prov_openai",
      name: "OpenAI (GPT Image)",
      protocol: "openai",
      baseUrl: baseUrl && provider === "openai" ? baseUrl : "https://api.openai.com/v1",
      defaultModel: model && provider === "openai" ? model : "gpt-image-2",
      models: ["gpt-image-2", "gpt-image-1", "gpt-4o-mini"],
      capabilities: ["image", "text"],
      enabled: Boolean(key) && provider === "openai",
      priority: 10,
      costTier: "paid",
      requiresKey: true,
      quotaNote: "Prepaid account; billed per image and per token.",
      estimatedCostPerImageUsd: 0.05,
      estimatedCostPer1kTokensUsd: 0.0006,
      verified: false,
      createdAt: now,
      updatedAt: now,
    };
    if (key) this.credentials.set(openai.id, encryptSecret(key));
    this.providers.set(openai.id, openai);

    // Freebuff2API is an OpenAI-compatible gateway. It ships disabled with no
    // endpoint or key: the administrator supplies both, and it is only marked
    // connected after a real /models test succeeds.
    const freebuff: AiProviderRecord = {
      id: "prov_freebuff2api",
      name: "Freebuff2API",
      protocol: "openai",
      baseUrl: "",
      defaultModel: "",
      models: [],
      capabilities: ["text", "image"],
      enabled: false,
      priority: 20,
      costTier: "free",
      requiresKey: true,
      quotaNote: "Endpoint and key come from your Freebuff2API deployment.",
      verified: false,
      createdAt: now,
      updatedAt: now,
    };
    this.providers.set(freebuff.id, freebuff);

    // Primary selection: the configured AI_API_PROVIDER wins for image work.
    if (provider === "openai" && openai.enabled) {
      this.settings.primary.image = openai.id;
    } else if (pollinations.enabled) {
      this.settings.primary.image = pollinations.id;
    }
  }

  // ------------------------------------------------------------------
  // Providers
  // ------------------------------------------------------------------
  list(): AiProviderRecord[] {
    return Array.from(this.providers.values()).sort((a, b) => a.priority - b.priority);
  }

  get(id: string): AiProviderRecord | undefined {
    return this.providers.get(id);
  }

  private uniqueId(name: string): string {
    const base = `prov_${name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 24) || "custom"}`;
    let id = base;
    let n = 2;
    while (this.providers.has(id)) id = `${base}-${n++}`;
    return id;
  }

  create(input: {
    name: string;
    protocol: "openai" | "pollinations";
    baseUrl: string;
    defaultModel?: string;
    models?: string[];
    capabilities?: AiCapability[];
    enabled?: boolean;
    priority?: number;
    costTier?: CostTier;
    requiresKey?: boolean;
    quotaNote?: string;
    apiKey?: string;
    estimatedCostPerImageUsd?: number;
    estimatedCostPer1kTokensUsd?: number;
  }): AiProviderRecord {
    const now = new Date().toISOString();
    const record: AiProviderRecord = {
      id: this.uniqueId(input.name),
      name: input.name,
      protocol: input.protocol,
      baseUrl: input.baseUrl.replace(/\/+$/, ""),
      defaultModel: input.defaultModel ?? "",
      models: input.models ?? (input.defaultModel ? [input.defaultModel] : []),
      capabilities: input.capabilities ?? ["text"],
      enabled: input.enabled ?? true,
      priority: input.priority ?? 50,
      costTier: input.costTier ?? "free",
      requiresKey: input.requiresKey ?? true,
      quotaNote: input.quotaNote,
      estimatedCostPerImageUsd: input.estimatedCostPerImageUsd,
      estimatedCostPer1kTokensUsd: input.estimatedCostPer1kTokensUsd,
      verified: false,
      createdAt: now,
      updatedAt: now,
    };
    this.providers.set(record.id, record);
    if (input.apiKey) this.credentials.set(record.id, encryptSecret(input.apiKey));
    return record;
  }

  update(
    id: string,
    patch: Partial<Omit<AiProviderRecord, "id" | "createdAt" | "verified">> & { apiKey?: string }
  ): AiProviderRecord | undefined {
    const existing = this.providers.get(id);
    if (!existing) return undefined;

    const { apiKey, ...fields } = patch;
    const next: AiProviderRecord = { ...existing, updatedAt: new Date().toISOString() };

    for (const [key, value] of Object.entries(fields)) {
      if (value === undefined) continue;
      (next as unknown as Record<string, unknown>)[key] = value;
    }
    if (fields.baseUrl) next.baseUrl = fields.baseUrl.replace(/\/+$/, "");

    // Any change to endpoint, protocol or key invalidates an earlier test.
    if (apiKey !== undefined || fields.baseUrl !== undefined || fields.protocol !== undefined) {
      next.verified = false;
      next.lastTestMessage = "Configuration changed — test the connection again.";
      next.lastTestedAt = undefined;
    }

    this.providers.set(id, next);
    if (apiKey !== undefined) {
      if (apiKey) this.credentials.set(id, encryptSecret(apiKey));
      else this.credentials.delete(id);
    }
    return next;
  }

  remove(id: string): boolean {
    if (!this.providers.delete(id)) return false;
    this.credentials.delete(id);
    if (this.settings.primary.image === id) this.settings.primary.image = null;
    if (this.settings.primary.text === id) this.settings.primary.text = null;
    return true;
  }

  markVerified(id: string, ok: boolean, message: string, latencyMs: number) {
    const provider = this.providers.get(id);
    if (!provider) return;
    provider.verified = ok;
    provider.lastTestedAt = new Date().toISOString();
    provider.lastTestMessage = message;
    provider.lastLatencyMs = latencyMs;
    provider.updatedAt = provider.lastTestedAt;
  }

  setPrimary(capability: AiCapability, id: string | null) {
    this.settings.primary[capability] = id;
    this.settings.updatedAt = new Date().toISOString();
  }

  // ------------------------------------------------------------------
  // Credentials
  // ------------------------------------------------------------------
  getApiKey(id: string): string {
    const encrypted = this.credentials.get(id);
    return encrypted ? decryptSecret(encrypted) : "";
  }

  hasKey(id: string): boolean {
    return Boolean(this.credentials.get(id));
  }

  // ------------------------------------------------------------------
  // Request log + quotas
  // ------------------------------------------------------------------
  logRequest(record: AiRequestRecord) {
    this.requests.unshift(record);
    if (this.requests.length > MAX_REQUEST_LOG) this.requests.length = MAX_REQUEST_LOG;
  }

  recentRequests(limit = 50): AiRequestRecord[] {
    return this.requests.slice(0, Math.min(limit, MAX_REQUEST_LOG));
  }

  requestStats() {
    const since = Date.now() - 24 * 60 * 60 * 1000;
    const rows = this.requests.filter((r) => new Date(r.createdAt).getTime() >= since);
    const errors = rows.filter((r) => r.status === "error");
    const totalLatency = rows.reduce((sum, r) => sum + r.latencyMs, 0);
    return {
      rows,
      requests24h: rows.length,
      errors24h: errors.length,
      successRate: rows.length ? Math.round(((rows.length - errors.length) / rows.length) * 100) : 0,
      avgLatencyMs: rows.length ? Math.round(totalLatency / rows.length) : 0,
      estimatedCostUsd24h: Number(rows.reduce((sum, r) => sum + r.estimatedCostUsd, 0).toFixed(4)),
      freeRequests: rows.filter((r) => r.costTier === "free").length,
      paidRequests: rows.filter((r) => r.costTier === "paid").length,
    };
  }

  /** Rolling per-user daily counters. Returns allowed=false when a limit is hit. */
  consumeQuota(userId: string, capability: AiCapability): { allowed: boolean; used: number; limit: number } {
    const day = new Date().toISOString().slice(0, 10);
    const current = this.userDailyCounts.get(userId);
    const counters = current && current.day === day ? current : { day, image: 0, text: 0 };
    const limit = capability === "image" ? this.settings.dailyImageLimit : this.settings.dailyTextLimit;
    const used = capability === "image" ? counters.image : counters.text;
    if (used >= limit) return { allowed: false, used, limit };
    if (capability === "image") counters.image += 1;
    else counters.text += 1;
    this.userDailyCounts.set(userId, counters);
    return { allowed: true, used: used + 1, limit };
  }

  userUsage(userId: string) {
    const day = new Date().toISOString().slice(0, 10);
    const counters = this.userDailyCounts.get(userId);
    const image = counters && counters.day === day ? counters.image : 0;
    const text = counters && counters.day === day ? counters.text : 0;
    return {
      image,
      text,
      imageLimit: this.settings.dailyImageLimit,
      textLimit: this.settings.dailyTextLimit,
    };
  }

  // ------------------------------------------------------------------
  // Pattern library
  // ------------------------------------------------------------------
  savePattern(record: GeneratedPatternRecord) {
    this.patterns.set(record.id, record);
  }

  listPatterns(): GeneratedPatternRecord[] {
    return Array.from(this.patterns.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  removePattern(id: string): boolean {
    return this.patterns.delete(id);
  }

  newId(prefix: string): string {
    return `${prefix}_${uuidv4().replace(/-/g, "").slice(0, 12)}`;
  }
}
