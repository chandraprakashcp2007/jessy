import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ProviderStore, maskKey } from "./provider.store";
import type {
  AiCapability,
  AiProviderRecord,
  AiRequestRecord,
  CostTier,
  GatewaySettings,
  GatewayStats,
  PublicAiProvider,
  ProviderProtocol,
} from "./ai.types";

/** Error raised by a provider adapter, already classified for routing. */
export class ProviderError extends Error {
  constructor(
    message: string,
    readonly type: "temporary" | "auth" | "config" | "quota" | "unknown",
    readonly status?: number
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

export interface ProviderDto {
  name?: string;
  protocol?: ProviderProtocol;
  baseUrl?: string;
  apiKey?: string;
  defaultModel?: string;
  models?: string[];
  capabilities?: AiCapability[];
  enabled?: boolean;
  priority?: number;
  costTier?: CostTier;
  requiresKey?: boolean;
  quotaNote?: string;
  estimatedCostPerImageUsd?: number;
  estimatedCostPer1kTokensUsd?: number;
}

/** All cost tiers, for the summary endpoint. */
const CAPABILITIES: AiCapability[] = ["image", "text"];

@Injectable()
export class AiGatewayService {
  private readonly logger = new Logger(AiGatewayService.name);

  constructor(private readonly store: ProviderStore) {}

  // ------------------------------------------------------------------
  // Read models
  // ------------------------------------------------------------------
  toPublic(provider: AiProviderRecord): PublicAiProvider {
    const apiKey = this.store.getApiKey(provider.id);
    const hasKey = Boolean(apiKey);
    let status: PublicAiProvider["status"] = "untested";
    if (!provider.enabled) status = "disabled";
    else if (provider.requiresKey && !hasKey) status = "missing_key";
    else if (provider.verified) status = "connected";
    else if (provider.lastTestedAt) status = "error";

    return {
      ...provider,
      hasKey,
      keyMask: maskKey(apiKey),
      status,
      isPrimary: {
        image: this.store.settings.primary.image === provider.id,
        text: this.store.settings.primary.text === provider.id,
      },
    };
  }

  listProviders(): PublicAiProvider[] {
    return this.store.list().map((p) => this.toPublic(p));
  }

  getProvider(id: string): PublicAiProvider {
    const provider = this.store.get(id);
    if (!provider) throw new NotFoundException("AI provider not found.");
    return this.toPublic(provider);
  }

  settings(): GatewaySettings {
    return { ...this.store.settings, primary: { ...this.store.settings.primary } };
  }

  updateSettings(patch: Partial<GatewaySettings>): GatewaySettings {
    const next = this.store.settings;
    if (patch.allowPaidFailover !== undefined) next.allowPaidFailover = Boolean(patch.allowPaidFailover);
    if (patch.maxAttempts !== undefined) next.maxAttempts = Math.max(1, Math.min(5, Number(patch.maxAttempts)));
    if (patch.requestTimeoutMs !== undefined) {
      next.requestTimeoutMs = Math.max(5000, Math.min(120000, Number(patch.requestTimeoutMs)));
    }
    if (patch.dailyImageLimit !== undefined) next.dailyImageLimit = Math.max(1, Number(patch.dailyImageLimit));
    if (patch.dailyTextLimit !== undefined) next.dailyTextLimit = Math.max(1, Number(patch.dailyTextLimit));
    next.updatedAt = new Date().toISOString();
    return this.settings();
  }

  // ------------------------------------------------------------------
  // CRUD
  // ------------------------------------------------------------------
  createProvider(dto: ProviderDto): PublicAiProvider {
    const name = (dto.name ?? "").trim();
    const baseUrl = (dto.baseUrl ?? "").trim();
    if (!name) throw new BadRequestException("Provider name is required.");
    if (!baseUrl) throw new BadRequestException("API endpoint is required.");
    if (!/^https?:\/\//i.test(baseUrl)) {
      throw new BadRequestException("API endpoint must start with http:// or https://");
    }

    const protocol: ProviderProtocol = dto.protocol ?? "openai";
    const capabilities = (dto.capabilities ?? ["text"]).filter((c) => CAPABILITIES.includes(c));
    if (capabilities.length === 0) {
      throw new BadRequestException("Select at least one capability (image or text).");
    }
    if (protocol === "pollinations" && !capabilities.includes("image")) {
      throw new BadRequestException("The Pollinations adapter only supports image generation.");
    }

    const created = this.store.create({
      name,
      protocol,
      baseUrl,
      defaultModel: dto.defaultModel?.trim(),
      models: dto.models?.filter(Boolean),
      capabilities,
      enabled: dto.enabled,
      priority: dto.priority,
      costTier: dto.costTier,
      requiresKey: dto.requiresKey ?? protocol !== "pollinations",
      quotaNote: dto.quotaNote,
      apiKey: dto.apiKey?.trim(),
      estimatedCostPerImageUsd: dto.estimatedCostPerImageUsd,
      estimatedCostPer1kTokensUsd: dto.estimatedCostPer1kTokensUsd,
    });
    return this.toPublic(created);
  }

  updateProvider(id: string, dto: ProviderDto): PublicAiProvider {
    this.getProvider(id);
    if (dto.baseUrl !== undefined && dto.baseUrl && !/^https?:\/\//i.test(dto.baseUrl)) {
      throw new BadRequestException("API endpoint must start with http:// or https://");
    }
    if (dto.capabilities !== undefined) {
      const valid = dto.capabilities.filter((c) => CAPABILITIES.includes(c));
      if (valid.length === 0) throw new BadRequestException("Select at least one capability (image or text).");
      dto.capabilities = valid;
    }
    const updated = this.store.update(id, {
      name: dto.name?.trim(),
      baseUrl: dto.baseUrl?.trim(),
      protocol: dto.protocol,
      apiKey: dto.apiKey?.trim(),
      defaultModel: dto.defaultModel?.trim(),
      models: dto.models?.filter(Boolean),
      capabilities: dto.capabilities,
      enabled: dto.enabled,
      priority: dto.priority,
      costTier: dto.costTier,
      requiresKey: dto.requiresKey,
      quotaNote: dto.quotaNote,
      estimatedCostPerImageUsd: dto.estimatedCostPerImageUsd,
      estimatedCostPer1kTokensUsd: dto.estimatedCostPer1kTokensUsd,
    });
    if (!updated) throw new NotFoundException("AI provider not found.");
    return this.toPublic(updated);
  }

  deleteProvider(id: string): { deleted: boolean } {
    const provider = this.store.get(id);
    if (!provider) throw new NotFoundException("AI provider not found.");
    if (provider.id === "prov_pollinations" && this.store.list().length === 1) {
      throw new BadRequestException("Keep at least one provider so AI features stay available.");
    }
    return { deleted: this.store.remove(id) };
  }

  setEnabled(id: string, enabled: boolean): PublicAiProvider {
    const updated = this.store.update(id, { enabled });
    if (!updated) throw new NotFoundException("AI provider not found.");
    return this.toPublic(updated);
  }

  setPrimary(id: string, capability: AiCapability): PublicAiProvider {
    const provider = this.store.get(id);
    if (!provider) throw new NotFoundException("AI provider not found.");
    if (!provider.capabilities.includes(capability)) {
      throw new BadRequestException(`This provider does not support ${capability} generation.`);
    }
    this.store.setPrimary(capability, id);
    return this.toPublic(provider);
  }

  clearPrimary(capability: AiCapability) {
    this.store.setPrimary(capability, null);
    return this.settings();
  }

  // ------------------------------------------------------------------
  // Connection test + model discovery
  // ------------------------------------------------------------------
  async testProvider(id: string): Promise<{
    ok: boolean;
    status: PublicAiProvider["status"];
    message: string;
    latencyMs: number;
    models: string[];
  }> {
    const provider = this.store.get(id);
    if (!provider) throw new NotFoundException("AI provider not found.");
    if (!provider.baseUrl) {
      throw new BadRequestException("Add an API endpoint before testing this provider.");
    }
    const apiKey = this.store.getApiKey(id);
    if (provider.requiresKey && !apiKey) {
      const message = "No API key stored. Save a key, then test again.";
      this.store.markVerified(id, false, message, 0);
      this.store.logRequest(this.logRow(provider, "connection-test", "error", 0, message, "auth"));
      return { ok: false, status: "missing_key", message, latencyMs: 0, models: [] };
    }

    const started = Date.now();
    try {
      if (provider.protocol === "pollinations") {
        // A stored key means the token-authenticated gen endpoint, which renders
        // at /image/ instead of the keyless classic /prompt/ route.
        const keyed = Boolean(apiKey) || /gen\.pollinations\.ai/i.test(provider.baseUrl);
        const base = provider.baseUrl.replace(/\/(prompt|image)\/?$/, "").replace(/\/+$/, "");
        const host = keyed && !/gen\.pollinations\.ai/i.test(base) ? "https://gen.pollinations.ai" : base;
        const url = `${host}/${keyed ? "image" : "prompt"}/${encodeURIComponent("plain fabric swatch")}` +
          `?width=64&height=64&nologo=true&model=${encodeURIComponent(provider.defaultModel || "flux")}&seed=7`;
        const res = await fetch(url, {
          ...(keyed && apiKey ? { headers: { Authorization: `Bearer ${apiKey}` } } : {}),
          signal: AbortSignal.timeout(60000),
        });
        const contentType = res.headers.get("content-type") ?? "";
        if (!res.ok || !contentType.startsWith("image/")) {
          await res.body?.cancel().catch(() => undefined);
          throw new ProviderError(
            `Image endpoint answered ${res.status} ${contentType || "(no content type)"}.`,
            res.status === 429 ? "quota" : "config",
            res.status
          );
        }
        await res.body?.cancel().catch(() => undefined);
        const latencyMs = Date.now() - started;
        const message = `Connected — rendered a test image in ${latencyMs} ms (${keyed ? "token" : "keyless free tier"}).`;
        this.store.markVerified(id, true, message, latencyMs);
        this.store.logRequest(this.logRow(provider, "connection-test", "success", latencyMs, message));
        return { ok: true, status: "connected", message, latencyMs, models: provider.models };
      }

      // OpenAI-compatible: GET /models is a real authenticated round trip.
      const res = await fetch(`${provider.baseUrl.replace(/\/+$/, "")}/models`, {
        headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
        signal: AbortSignal.timeout(20000),
      });
      const latencyMs = Date.now() - started;
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        const type = res.status === 401 || res.status === 403 ? "auth" : res.status === 429 ? "quota" : "config";
        const message = `Endpoint answered ${res.status}. ${text.slice(0, 180)}`.trim();
        this.store.markVerified(id, false, message, latencyMs);
        this.store.logRequest(this.logRow(provider, "connection-test", "error", latencyMs, message, type));
        return {
          ok: false,
          status: type === "auth" ? "missing_key" : "error",
          message,
          latencyMs,
          models: [],
        };
      }

      const json = (await res.json().catch(() => null)) as { data?: Array<{ id?: string }> } | null;
      const models = (json?.data ?? [])
        .map((m) => m.id)
        .filter((m): m is string => typeof m === "string" && m.length > 0)
        .slice(0, 60);
      if (models.length) this.store.update(id, { models });
      const message = `Connected — ${models.length || "no"} model(s) reported in ${latencyMs} ms.`;
      this.store.markVerified(id, true, message, latencyMs);
      this.store.logRequest(this.logRow(provider, "connection-test", "success", latencyMs, message));
      return { ok: true, status: "connected", message, latencyMs, models: models.length ? models : provider.models };
    } catch (err) {
      const latencyMs = Date.now() - started;
      const message =
        err instanceof ProviderError
          ? err.message
          : `Connection failed: ${(err as Error).message || "unknown error"}`;
      this.store.markVerified(id, false, message, latencyMs);
      this.store.logRequest(
        this.logRow(provider, "connection-test", "error", latencyMs, message, this.classify(err).type)
      );
      return { ok: false, status: "error", message, latencyMs, models: [] };
    }
  }

  async discoverModels(id: string): Promise<{ models: string[]; source: "provider" | "stored" }> {
    const provider = this.store.get(id);
    if (!provider) throw new NotFoundException("AI provider not found.");
    if (provider.protocol === "pollinations") {
      return { models: provider.models, source: "stored" };
    }
    const apiKey = this.store.getApiKey(id);
    if (provider.requiresKey && !apiKey) {
      throw new BadRequestException("This provider needs an API key before its models can be listed.");
    }
    const res = await fetch(`${provider.baseUrl.replace(/\/+$/, "")}/models`, {
      headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) {
      throw new BadRequestException(`Provider returned ${res.status} when listing models.`);
    }
    const json = (await res.json().catch(() => null)) as { data?: Array<{ id?: string }> } | null;
    const models = (json?.data ?? [])
      .map((m) => m.id)
      .filter((m): m is string => typeof m === "string" && m.length > 0)
      .slice(0, 60);
    if (models.length) this.store.update(id, { models });
    return { models: models.length ? models : provider.models, source: models.length ? "provider" : "stored" };
  }

  // ------------------------------------------------------------------
  // Routing
  // ------------------------------------------------------------------
  /** Enabled providers that can serve a capability, in the order they are tried. */
  candidateProviders(capability: AiCapability): AiProviderRecord[] {
    const primaryId = this.store.settings.primary[capability];
    const eligible = this.store
      .list()
      .filter((p) => p.enabled && p.capabilities.includes(capability))
      .filter((p) => !p.requiresKey || this.store.hasKey(p.id) || p.protocol === "pollinations")
      .filter((p) => p.baseUrl.length > 0);

    const ordered = eligible.sort((a, b) => {
      if (a.id === primaryId) return -1;
      if (b.id === primaryId) return 1;
      return a.priority - b.priority;
    });

    // Paid providers are only reachable as an explicit primary or with admin
    // approval for failover — never silently while a free option exists.
    return ordered.filter(
      (p) => p.costTier !== "paid" || p.id === primaryId || this.store.settings.allowPaidFailover
    );
  }

  /**
   * Runs `execute` against providers in order until one succeeds.
   * Bounded by settings.maxAttempts: a request can never retry forever.
   */
  async runWithFailover<T>(
    capability: AiCapability,
    feature: AiRequestRecord["feature"],
    execute: (provider: AiProviderRecord, apiKey: string) => Promise<T>,
    userId?: string
  ): Promise<{ result: T; provider: AiProviderRecord }> {
    const candidates = this.candidateProviders(capability);
    if (candidates.length === 0) {
      throw new ServiceUnavailableException(
        `No ${capability} provider is enabled and configured. Add one in Admin → AI Providers.`
      );
    }

    const attempts: string[] = [];
    const limit = Math.min(this.store.settings.maxAttempts, candidates.length);

    for (let i = 0; i < limit; i++) {
      const provider = candidates[i];
      const apiKey = this.store.getApiKey(provider.id);
      const started = Date.now();
      try {
        const result = await execute(provider, apiKey);
        const latencyMs = Date.now() - started;
        // A real request just succeeded, so the provider is proven reachable.
        this.store.markVerified(
          provider.id,
          true,
          `Live ${feature} request succeeded in ${latencyMs} ms.`,
          latencyMs
        );
        this.store.logRequest(
          this.logRow(provider, feature, "success", latencyMs, undefined, undefined, userId)
        );
        return { result, provider };
      } catch (err) {
        const latencyMs = Date.now() - started;
        const classified = this.classify(err);
        this.store.logRequest(
          this.logRow(provider, feature, "error", latencyMs, classified.message, classified.type, userId, classified.status)
        );
        this.logger.warn(
          `[ai-gateway] ${provider.name} failed for ${feature} (${classified.type}): ${classified.message}`
        );
        attempts.push(`${provider.name}: ${classified.message}`);

        // Invalid credentials are a configuration problem for this provider;
        // the next provider is still worth trying.
        if (err instanceof BadRequestException) throw err;
      }
    }

    throw new ServiceUnavailableException(
      `All ${capability} providers failed after ${Math.min(limit, candidates.length)} attempt(s). ${attempts.join(" | ")}`
    );
  }

  private classify(err: unknown): { type: AiRequestRecord["errorType"]; message: string; status?: number } {
    if (err instanceof ProviderError) {
      return { type: err.type, message: err.message, status: err.status };
    }
    const message = (err as Error)?.message ?? "Unknown provider error";
    if (/401|403|unauthori[sz]ed|invalid api key|incorrect api key/i.test(message)) {
      return { type: "auth", message };
    }
    if (/429|rate limit|quota|too many requests/i.test(message)) {
      return { type: "quota", message };
    }
    if (/timeout|aborted|ETIMEDOUT|ECONNRESET|fetch failed|network/i.test(message)) {
      return { type: "temporary", message };
    }
    return { type: "unknown", message };
  }

  private logRow(
    provider: AiProviderRecord,
    feature: AiRequestRecord["feature"],
    status: "success" | "error",
    latencyMs: number,
    message?: string,
    errorType?: AiRequestRecord["errorType"],
    userId?: string,
    httpStatus?: number
  ): AiRequestRecord {
    const estimated =
      status === "success" && provider.costTier === "paid"
        ? feature === "design" || feature === "pattern"
          ? provider.estimatedCostPerImageUsd ?? 0
          : provider.estimatedCostPer1kTokensUsd ?? 0
        : 0;
    return {
      id: this.store.newId("req"),
      providerId: provider.id,
      providerName: provider.name,
      capability: feature === "design" || feature === "pattern" ? "image" : "text",
      feature,
      model: provider.defaultModel || "(default)",
      userId,
      status,
      httpStatus,
      errorType,
      message,
      latencyMs,
      costTier: provider.costTier,
      estimatedCostUsd: Number(estimated.toFixed(4)),
      createdAt: new Date().toISOString(),
    };
  }

  // ------------------------------------------------------------------
  // Dashboard
  // ------------------------------------------------------------------
  stats(): GatewayStats {
    const providers = this.store.list();
    const usage = this.store.requestStats();
    const publicProviders = providers.map((p) => this.toPublic(p));

    const perProvider = providers.map((p) => {
      const rows = usage.rows.filter((r) => r.providerId === p.id);
      const errors = rows.filter((r) => r.status === "error");
      return {
        providerId: p.id,
        providerName: p.name,
        requests: rows.length,
        errors: errors.length,
        avgLatencyMs: rows.length
          ? Math.round(rows.reduce((sum, r) => sum + r.latencyMs, 0) / rows.length)
          : 0,
        estimatedCostUsd: Number(rows.reduce((sum, r) => sum + r.estimatedCostUsd, 0).toFixed(4)),
        lastUsedAt: rows[0]?.createdAt,
      };
    });

    return {
      providers: {
        total: providers.length,
        connected: publicProviders.filter((p) => p.status === "connected").length,
        disconnected: publicProviders.filter((p) => p.status !== "connected").length,
        enabled: providers.filter((p) => p.enabled).length,
        activeModels: new Set(providers.flatMap((p) => p.models)).size,
        free: providers.filter((p) => p.costTier === "free").length,
        paid: providers.filter((p) => p.costTier === "paid").length,
      },
      usage: {
        requests24h: usage.requests24h,
        errors24h: usage.errors24h,
        successRate: usage.successRate,
        avgLatencyMs: usage.avgLatencyMs,
        estimatedCostUsd24h: usage.estimatedCostUsd24h,
        freeRequests: usage.freeRequests,
        paidRequests: usage.paidRequests,
      },
      perProvider,
      quota: providers.map((p) => ({
        providerId: p.id,
        providerName: p.name,
        note: p.quotaNote ?? "Not published by this provider.",
        costTier: p.costTier,
      })),
      settings: this.settings(),
      generatedPatterns: this.store.listPatterns().length,
    };
  }

  requestHistory(limit = 50): AiRequestRecord[] {
    return this.store.recentRequests(limit);
  }

  errorLogs(limit = 50): AiRequestRecord[] {
    return this.store.recentRequests(200).filter((r) => r.status === "error").slice(0, limit);
  }
}
