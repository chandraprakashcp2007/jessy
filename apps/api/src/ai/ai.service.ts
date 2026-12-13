import { Injectable } from "@nestjs/common";
import { AiGatewayService } from "./ai-gateway.service";
import { AiGenerationService, type DesignConcept } from "./ai-generation.service";
import { ProviderStore } from "./provider.store";

// Public-facing facade for the customer AI features. It keeps the response shape
// `/ai/designs` and `/ai/usage` already had, now backed by the provider gateway
// instead of a single hard-coded environment provider.
@Injectable()
export class AiService {
  constructor(
    private readonly gateway: AiGatewayService,
    private readonly generation: AiGenerationService,
    private readonly store: ProviderStore
  ) {}

  /** Provider summary used by the AI page to describe the real mode. */
  status() {
    const imageProviders = this.gateway.candidateProviders("image");
    const textProviders = this.gateway.candidateProviders("text");
    return {
      // Kit artwork is rendered locally, so generating designs always works. Whether an
      // AI model reads the brief depends on a configured provider: say which, plainly.
      live: true,
      aiModelConnected: textProviders.length > 0,
      provider:
        textProviders.length > 0
          ? "Spized Kit Engine + AI brief reader"
          : "Spized Kit Engine (rule-based brief matching, no AI model connected)",
      model: "vector kit renderer",
      mode: "live" as const,
      freeTier: true,
      designSource: "kit-renderer" as const,
      imageProviders: imageProviders.length,
      textProviders: textProviders.length,
    };
  }

  async generateConcepts(userId: string, prompt: string, referenceImage?: string) {
    const result = await this.generation.generateDesigns(userId, prompt, referenceImage);
    return {
      concepts: result.concepts as DesignConcept[],
      provider: result.provider,
      referenceImageReceived: result.referenceImageReceived,
    };
  }

  async usageInfo(userId: string) {
    const usage = this.store.userUsage(userId);
    return {
      used: usage.image,
      limit: usage.imageLimit,
      remaining: Math.max(0, usage.imageLimit - usage.image),
      textUsed: usage.text,
      textLimit: usage.textLimit,
      window: "daily" as const,
    };
  }
}
