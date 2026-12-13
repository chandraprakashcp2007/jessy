// Frontend AI services.
//
// Every request goes to this project's own backend (/ai/...), never to an AI
// provider. The backend owns provider selection, credentials, quotas and
// failover; these wrappers only shape calls and errors for the UI.

import { refreshAccessToken } from "./session";
import type { DesignConfig } from "@/lib/studio/config";

const proxy = (path: string) => `/api/proxy?path=${encodeURIComponent(path)}`;

export class AiServiceError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = "AiServiceError";
  }
}

async function call<T>(
  path: string,
  options: { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown; auth?: string } = {}
): Promise<T> {
  const send = (auth?: string) =>
    fetch(proxy(path), {
      method: options.method ?? "GET",
      headers: {
        "Content-Type": "application/json",
        ...(auth ? { Authorization: `Bearer ${auth.replace(/^Bearer\s+/i, "")}` } : {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });

  let res = await send(options.auth);
  if (res.status === 401 && options.auth) {
    const fresh = await refreshAccessToken();
    if (fresh) res = await send(fresh);
  }

  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || json.success === false) {
    throw new AiServiceError((json.message as string) || `Request failed: ${res.status}`, res.status);
  }
  return (json.data ?? json) as T;
}

// ----------------------------------------------------------------------
// Types shared with the pages
// ----------------------------------------------------------------------

export interface AiDesignProperties {
  primaryColour: string;
  secondaryColour: string;
  accentColour: string;
  patternType: string;
  collarStyle: string;
  sleeveStyle: string;
  frontDesign: string;
  backDesign: string;
  gradient: { enabled: boolean; from: string; to: string; direction: string };
  sport?: string;
  source: "ai" | "rules";
}

export interface AiDesignConcept {
  id: string;
  title: string;
  description: string;
  colours: string[];
  pattern: string;
  imageUrl: string;
  prompt: string;
  provider?: string;
  /** Full 3D-studio configuration for this concept, when the backend supplies one. */
  config?: DesignConfig | null;
}

export interface AiUsageInfo {
  used: number;
  limit: number;
  remaining: number;
  textUsed?: number;
  textLimit?: number;
  window?: "daily";
  live?: boolean;
  provider?: string;
  model?: string;
  mode?: "live" | "unavailable";
  freeTier?: boolean;
  imageProviders?: number;
  textProviders?: number;
}

export interface AiDesignResult {
  concepts: AiDesignConcept[];
  live: boolean;
  provider?: string;
  freeTier?: boolean;
}

export interface AiPattern {
  id: string;
  name: string;
  prompt: string;
  category: string;
  patternId: string;
  colours: string[];
  imageUrl: string;
  createdAt: string;
}

export interface AiAssistantReply {
  reply: string;
  source: "ai" | "rules";
  provider?: string;
  suggestions: string[];
}

export interface AiPromptToDesignResult {
  properties: AiDesignProperties;
  explanation: string;
  source: "ai" | "rules";
  provider?: string;
}

export type AiProviderStatus = "connected" | "untested" | "error" | "missing_key" | "disabled";

export interface AiProviderAdmin {
  id: string;
  name: string;
  protocol: "openai" | "pollinations";
  baseUrl: string;
  defaultModel: string;
  models: string[];
  capabilities: Array<"image" | "text">;
  enabled: boolean;
  priority: number;
  costTier: "free" | "paid";
  requiresKey: boolean;
  quotaNote?: string;
  hasKey: boolean;
  keyMask: string | null;
  status: AiProviderStatus;
  isPrimary: Record<"image" | "text", boolean>;
  lastTestedAt?: string;
  lastTestMessage?: string;
  lastLatencyMs?: number;
}

export interface AiRequestRow {
  id: string;
  providerName: string;
  capability: string;
  feature: string;
  model: string;
  status: "success" | "error";
  errorType?: string;
  message?: string;
  latencyMs: number;
  costTier: "free" | "paid";
  estimatedCostUsd: number;
  createdAt: string;
}

export interface AiGatewaySettings {
  primary: { image: string | null; text: string | null };
  allowPaidFailover: boolean;
  maxAttempts: number;
  requestTimeoutMs: number;
  dailyImageLimit: number;
  dailyTextLimit: number;
  updatedAt: string;
}

export interface AiGatewayStats {
  providers: {
    total: number;
    connected: number;
    disconnected: number;
    enabled: number;
    activeModels: number;
    free: number;
    paid: number;
  };
  usage: {
    requests24h: number;
    errors24h: number;
    successRate: number;
    avgLatencyMs: number;
    estimatedCostUsd24h: number;
    freeRequests: number;
    paidRequests: number;
  };
  perProvider: Array<{
    providerId: string;
    providerName: string;
    requests: number;
    errors: number;
    avgLatencyMs: number;
    estimatedCostUsd: number;
    lastUsedAt?: string;
  }>;
  quota: Array<{ providerId: string; providerName: string; note: string; costTier: "free" | "paid" }>;
  settings: AiGatewaySettings;
  generatedPatterns: number;
}

export interface AiAdminOverview {
  stats: AiGatewayStats;
  providers: AiProviderAdmin[];
  requests: AiRequestRow[];
  errors: AiRequestRow[];
  patterns: AiPattern[];
}

export interface AiProviderInput {
  name: string;
  protocol: "openai" | "pollinations";
  baseUrl: string;
  apiKey?: string;
  defaultModel?: string;
  capabilities: Array<"image" | "text">;
  enabled: boolean;
  priority: number;
  costTier: "free" | "paid";
  requiresKey: boolean;
  quotaNote?: string;
}

// ----------------------------------------------------------------------
// aiTextService — assistant and prompt improvement
// ----------------------------------------------------------------------

export const aiTextService = {
  assistant(
    auth: string,
    input: { message: string; sport?: string; history?: Array<{ role: "user" | "assistant"; content: string }> }
  ): Promise<AiAssistantReply> {
    return call<AiAssistantReply>("/ai/assistant", { method: "POST", body: input, auth });
  },

  /** Rewrites a rough brief into a specific, production-friendly prompt. */
  async improvePrompt(auth: string, prompt: string): Promise<AiAssistantReply> {
    return call<AiAssistantReply>("/ai/assistant", {
      method: "POST",
      auth,
      body: {
        message:
          `Improve this jersey design brief so an image model can use it. Keep it under 60 words, ` +
          `mention sport, colours, pattern and collar. Reply with the improved brief only.\n\nBrief: ${prompt}`,
      },
    });
  },

  capabilities(auth: string) {
    return call<{ image: Array<{ id: string; name: string }>; text: Array<{ id: string; name: string }>; live: boolean; provider: string }>(
      "/ai/capabilities",
      { auth }
    );
  },
};

// ----------------------------------------------------------------------
// aiImageService — raw pattern images and the pattern library
// ----------------------------------------------------------------------

export const aiImageService = {
  /** Generates a pattern image; the backend adds it to the library by default. */
  async generatePattern(
    auth: string,
    input: { prompt?: string; category?: string; colours?: string[]; save?: boolean; name?: string }
  ): Promise<{ patterns: AiPattern[]; provider: string; saved: number }> {
    return call<{ patterns: AiPattern[]; provider: string; saved: number }>("/ai/patterns", {
      method: "POST",
      body: input,
      auth,
    });
  },

  listPatterns(auth: string): Promise<AiPattern[]> {
    return call<AiPattern[]>("/ai/patterns", { auth });
  },

  removePattern(auth: string, id: string): Promise<{ deleted: boolean }> {
    return call<{ deleted: boolean }>(`/ai/admin/patterns/${encodeURIComponent(id)}`, {
      method: "DELETE",
      auth,
    });
  },
};

// ----------------------------------------------------------------------
// aiDesignService — concepts and prompt-to-design
// ----------------------------------------------------------------------

export const aiDesignService = {
  async generate(
    auth: string,
    input: { prompt: string; referenceImage?: string }
  ): Promise<AiDesignResult> {
    const res = await fetch(proxy("/ai/designs"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${auth}` },
      body: JSON.stringify(input),
    });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok || json.success === false) {
      throw new AiServiceError((json.message as string) || `Request failed: ${res.status}`, res.status);
    }
    const meta = (json.meta ?? {}) as {
      live?: boolean;
      provider?: string;
      freeTier?: boolean;
      usage?: AiUsageInfo;
    };
    return {
      concepts: (json.data as AiDesignConcept[]) ?? [],
      live: Boolean(meta.live),
      provider: meta.provider,
      freeTier: meta.freeTier,
    };
  },

  promptToDesign(auth: string, prompt: string): Promise<AiPromptToDesignResult> {
    return call<AiPromptToDesignResult>("/ai/prompt-to-design", {
      method: "POST",
      body: { prompt },
      auth,
    });
  },

  usage(auth: string): Promise<AiUsageInfo> {
    return call<AiUsageInfo>("/ai/usage", { auth });
  },
};

// ----------------------------------------------------------------------
// aiPatternService — the pattern library used by the AI page
// ----------------------------------------------------------------------

export const aiPatternService = {
  generate: aiImageService.generatePattern,
  list: aiImageService.listPatterns,
  remove: aiImageService.removePattern,
};

// ----------------------------------------------------------------------
// Administration (SUPER_ADMIN only)
// ----------------------------------------------------------------------

export const aiAdminService = {
  overview(auth: string): Promise<AiAdminOverview> {
    return call<AiAdminOverview>("/ai/admin/overview", { auth });
  },

  providers(auth: string): Promise<AiProviderAdmin[]> {
    return call<AiProviderAdmin[]>("/ai/admin/providers", { auth });
  },

  createProvider(auth: string, input: AiProviderInput): Promise<AiProviderAdmin> {
    return call<AiProviderAdmin>("/ai/admin/providers", { method: "POST", body: input, auth });
  },

  updateProvider(auth: string, id: string, input: Partial<AiProviderInput>): Promise<AiProviderAdmin> {
    return call<AiProviderAdmin>(`/ai/admin/providers/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: input,
      auth,
    });
  },

  deleteProvider(auth: string, id: string): Promise<{ deleted: boolean }> {
    return call<{ deleted: boolean }>(`/ai/admin/providers/${encodeURIComponent(id)}`, {
      method: "DELETE",
      auth,
    });
  },

  testProvider(
    auth: string,
    id: string
  ): Promise<{ ok: boolean; status: AiProviderStatus; message: string; latencyMs: number; models: string[] }> {
    return call<{ ok: boolean; status: AiProviderStatus; message: string; latencyMs: number; models: string[] }>(
      `/ai/admin/providers/${encodeURIComponent(id)}/test`,
      { method: "POST", body: {}, auth }
    );
  },

  setEnabled(auth: string, id: string, enabled: boolean): Promise<AiProviderAdmin> {
    return call<AiProviderAdmin>(`/ai/admin/providers/${encodeURIComponent(id)}/enabled`, {
      method: "POST",
      body: { enabled },
      auth,
    });
  },

  setPrimary(auth: string, id: string, capability: "image" | "text"): Promise<AiProviderAdmin> {
    return call<AiProviderAdmin>(`/ai/admin/providers/${encodeURIComponent(id)}/primary`, {
      method: "POST",
      body: { capability },
      auth,
    });
  },

  discoverModels(auth: string, id: string): Promise<{ models: string[]; source: "provider" | "stored" }> {
    return call<{ models: string[]; source: "provider" | "stored" }>(
      `/ai/admin/providers/${encodeURIComponent(id)}/models`,
      { auth }
    );
  },

  requests(auth: string, limit = 50): Promise<AiRequestRow[]> {
    return call<AiRequestRow[]>(`/ai/admin/requests?limit=${limit}`, { auth });
  },

  errors(auth: string, limit = 50): Promise<AiRequestRow[]> {
    return call<AiRequestRow[]>(`/ai/admin/errors?limit=${limit}`, { auth });
  },

  updateSettings(auth: string, patch: Partial<AiGatewaySettings>): Promise<AiGatewaySettings> {
    return call<AiGatewaySettings>("/ai/admin/settings", { method: "PATCH", body: patch, auth });
  },

  patterns(auth: string): Promise<AiPattern[]> {
    return call<AiPattern[]>("/ai/admin/patterns", { auth });
  },

  removePattern(auth: string, id: string): Promise<{ deleted: boolean }> {
    return call<{ deleted: boolean }>(`/ai/admin/patterns/${encodeURIComponent(id)}`, {
      method: "DELETE",
      auth,
    });
  },
};
