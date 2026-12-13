import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { AiService } from "./ai.service";
import { AiGenerationService } from "./ai-generation.service";
import { AiGatewayService } from "./ai-gateway.service";
import { ProviderStore } from "./provider.store";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { AiRateLimitGuard } from "./ai-rate-limit.guard";
import { Request as ExpressRequest } from "express";

// Customer-facing AI endpoints. Every call is proxied through the provider
// gateway on the server: the browser never sees a provider endpoint or key.
@ApiTags("ai")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AiRateLimitGuard)
@Controller("ai")
export class AiController {
  constructor(
    private readonly ai: AiService,
    private readonly generation: AiGenerationService,
    private readonly gateway: AiGatewayService,
    private readonly store: ProviderStore
  ) {}

  @Post("designs")
  @ApiOperation({ summary: "Generate jersey design concepts from a text prompt" })
  @ApiResponse({ status: 200, description: "Design concepts with colours, pattern and image previews." })
  async generateDesigns(
    @Req() req: ExpressRequest,
    @Body() body: { prompt: string; referenceImage?: string }
  ) {
    const userId = (req.user as { id: string }).id;
    const result = await this.ai.generateConcepts(userId, body.prompt, body.referenceImage);
    const status = this.ai.status();
    return {
      success: true,
      data: result.concepts,
      meta: {
        usage: await this.ai.usageInfo(userId),
        live: status.live,
        mode: status.mode,
        provider: result.provider,
        freeTier: status.freeTier,
        referenceImageReceived: result.referenceImageReceived,
      },
      message: `Design concepts generated with ${result.provider}.`,
    };
  }

  @Post("patterns")
  @ApiOperation({ summary: "Generate a jersey pattern and add it to the pattern library" })
  async generatePatterns(
    @Req() req: ExpressRequest,
    @Body()
    body: { prompt?: string; category?: string; colours?: string[]; save?: boolean; name?: string }
  ) {
    const userId = (req.user as { id: string }).id;
    const result = await this.generation.generatePatterns(userId, body);
    return {
      success: true,
      data: result.patterns,
      meta: { provider: result.provider, saved: result.saved.length },
      message: `Pattern generated with ${result.provider}.`,
    };
  }

  @Get("patterns")
  @ApiOperation({ summary: "List the saved pattern library" })
  patterns() {
    return { success: true, data: this.generation.listPatterns() };
  }

  @Post("assistant")
  @ApiOperation({ summary: "Ask the design assistant for advice or a prompt improvement" })
  async assistant(
    @Req() req: ExpressRequest,
    @Body() body: { message: string; sport?: string; history?: Array<{ role: "user" | "assistant"; content: string }> }
  ) {
    const userId = (req.user as { id: string }).id;
    const result = await this.generation.assist(userId, body);
    return {
      success: true,
      data: result,
      message:
        result.source === "ai"
          ? `Answer from ${result.provider}.`
          : "Answer from the local design rules (no text provider is connected).",
    };
  }

  @Post("prompt-to-design")
  @ApiOperation({ summary: "Convert a prompt into structured, editable design properties" })
  async promptToDesign(@Req() req: ExpressRequest, @Body() body: { prompt: string }) {
    const userId = (req.user as { id: string }).id;
    const result = await this.generation.promptToDesign(userId, body.prompt);
    return { success: true, data: result };
  }

  @Post("designs/apply")
  @ApiOperation({ summary: "Apply a selected AI concept as a starting design configuration" })
  async applyConcept(
    @Body() body: { conceptId: string; concept?: { colours?: string[]; pattern?: string } }
  ) {
    const configuration = {
      baseColour: body.concept?.colours?.[0] || "#101B2D",
      accentColour: body.concept?.colours?.[1] || "#C8F000",
      pattern: body.concept?.pattern || "none",
      fabric: "standard",
    };
    return {
      success: true,
      data: { configuration, conceptId: body.conceptId },
      message: "Concept applied as starting configuration. Open the design studio to refine it.",
    };
  }

  @Get("usage")
  @ApiOperation({ summary: "Get the current user's AI usage and provider mode" })
  async usage(@Req() req: ExpressRequest) {
    const usage = await this.ai.usageInfo((req.user as { id: string }).id);
    return { success: true, data: { ...usage, ...this.ai.status() } };
  }

  @Get("capabilities")
  @ApiOperation({ summary: "Which AI capabilities currently have a working provider" })
  capabilities() {
    return {
      success: true,
      data: {
        image: this.gateway.candidateProviders("image").map((p) => ({ id: p.id, name: p.name, costTier: p.costTier })),
        text: this.gateway.candidateProviders("text").map((p) => ({ id: p.id, name: p.name, costTier: p.costTier })),
        patterns: this.store.listPatterns().length,
        ...this.ai.status(),
      },
    };
  }
}
