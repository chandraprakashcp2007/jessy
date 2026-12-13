// Shared types for the centralized AI gateway.
//
// One gateway routes every AI feature (jersey concepts, patterns, the design
// assistant and prompt-to-design) through configurable providers. Nothing here
// reaches the browser with credentials attached — see toPublic().

/** What a provider can produce. Text and image are tracked separately. */
export type AiCapability = "image" | "text";

/** How to talk to the provider. "pollinations" is a keyless public image API. */
export type ProviderProtocol = "openai" | "pollinations";

/** Free providers are preferred and never blocked by the paid-failover guard. */
export type CostTier = "free" | "paid";

export type ProviderStatus = "connected" | "untested" | "error" | "missing_key" | "disabled";

export interface AiProviderRecord {
  id: string;
  name: string;
  protocol: ProviderProtocol;
  baseUrl: string;
  defaultModel: string;
  models: string[];
  capabilities: AiCapability[];
  enabled: boolean;
  /** Lower number = tried earlier among backups. */
  priority: number;
  costTier: CostTier;
  /** Keyless providers (Pollinations) set this to false. */
  requiresKey: boolean;
  quotaNote?: string;
  estimatedCostPerImageUsd?: number;
  estimatedCostPer1kTokensUsd?: number;
  /** Set only by a successful connection test. */
  verified: boolean;
  lastTestedAt?: string;
  lastTestMessage?: string;
  lastLatencyMs?: number;
  createdAt: string;
  updatedAt: string;
}

/** Provider shape safe to send to the browser: the key is replaced by a mask. */
export interface PublicAiProvider extends Omit<AiProviderRecord, "verified"> {
  hasKey: boolean;
  keyMask: string | null;
  status: ProviderStatus;
  isPrimary: Record<AiCapability, boolean>;
}

export interface AiRequestRecord {
  id: string;
  providerId: string;
  providerName: string;
  capability: AiCapability;
  feature: "design" | "pattern" | "assistant" | "prompt-to-design" | "connection-test";
  model: string;
  userId?: string;
  status: "success" | "error";
  httpStatus?: number;
  errorType?: "temporary" | "auth" | "config" | "quota" | "unknown";
  message?: string;
  latencyMs: number;
  costTier: CostTier;
  estimatedCostUsd: number;
  createdAt: string;
}

export interface GeneratedPatternRecord {
  id: string;
  name: string;
  prompt: string;
  category: "geometric" | "abstract" | "gradient" | "camouflage" | "wave" | "stripes" | "chevron" | "hoops";
  patternId: string;
  colours: string[];
  imageUrl: string;
  createdBy: string;
  createdAt: string;
}

export interface GeneratedDesignRecord {
  id: string;
  userId: string;
  prompt: string;
  imageUrl: string;
  properties: DesignProperties;
  providerId: string;
  createdAt: string;
}

/** Structured design properties — these map onto the 3D studio's configuration. */
export interface DesignProperties {
  primaryColour: string;
  secondaryColour: string;
  accentColour: string;
  patternType: string;
  collarStyle: "crew" | "v-neck" | "polo" | "collar-less";
  sleeveStyle: "short" | "long" | "sleeveless" | "raglan";
  frontDesign: string;
  backDesign: string;
  gradient: { enabled: boolean; from: string; to: string; direction: "vertical" | "horizontal" | "diagonal" };
  sport?: string;
  source: "ai" | "rules";
}

export interface GatewaySettings {
  /** Primary provider id per capability; null = pick by priority. */
  primary: Record<AiCapability, string | null>;
  /** Administrator approval required before falling back to a paid provider. */
  allowPaidFailover: boolean;
  /** Total attempts across providers. Bounded so a request can never loop. */
  maxAttempts: number;
  requestTimeoutMs: number;
  dailyImageLimit: number;
  dailyTextLimit: number;
  updatedAt: string;
}

export interface GatewayStats {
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
  quota: Array<{ providerId: string; providerName: string; note: string; costTier: CostTier }>;
  settings: GatewaySettings;
  generatedPatterns: number;
}
