import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { AiGatewayService, type ProviderDto } from "./ai-gateway.service";
import { AiGenerationService } from "./ai-generation.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard } from "./roles.guard";
import { Roles } from "./roles.decorator";
import type { AiCapability, GatewaySettings } from "./ai.types";

// Administration API for the AI gateway. Keys are write-only: the response only
// ever contains `keyMask`, `hasKey` and connection status.
@ApiTags("ai-admin")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("SUPER_ADMIN")
@Controller("ai/admin")
export class AiAdminController {
  constructor(
    private readonly gateway: AiGatewayService,
    private readonly generation: AiGenerationService
  ) {}

  @Get("overview")
  @ApiOperation({ summary: "Provider counts, usage statistics, error logs and settings" })
  overview() {
    return {
      success: true,
      data: {
        stats: this.gateway.stats(),
        providers: this.gateway.listProviders(),
        requests: this.gateway.requestHistory(25),
        errors: this.gateway.errorLogs(10),
        patterns: this.generation.listPatterns(),
      },
    };
  }

  @Get("providers")
  providers() {
    return { success: true, data: this.gateway.listProviders() };
  }

  @Post("providers")
  @ApiOperation({ summary: "Add an AI provider" })
  createProvider(@Body() dto: ProviderDto) {
    return { success: true, data: this.gateway.createProvider(dto), message: "Provider added. Test it to confirm the connection." };
  }

  @Put("providers/:id")
  @ApiOperation({ summary: "Edit provider configuration (API key is optional and write-only)" })
  updateProvider(@Param("id") id: string, @Body() dto: ProviderDto) {
    return {
      success: true,
      data: this.gateway.updateProvider(id, dto),
      message: "Provider updated. Connection status resets until it is tested again.",
    };
  }

  @Delete("providers/:id")
  removeProvider(@Param("id") id: string) {
    return { success: true, data: this.gateway.deleteProvider(id), message: "Provider deleted." };
  }

  @Post("providers/:id/test")
  @ApiOperation({ summary: "Run a real connection test against the provider" })
  async test(@Param("id") id: string) {
    const result = await this.gateway.testProvider(id);
    return {
      success: result.ok,
      data: result,
      message: result.message,
    };
  }

  @Post("providers/:id/enabled")
  @ApiOperation({ summary: "Enable or disable a provider" })
  setEnabled(@Param("id") id: string, @Body() body: { enabled: boolean }) {
    return {
      success: true,
      data: this.gateway.setEnabled(id, Boolean(body.enabled)),
      message: body.enabled ? "Provider enabled." : "Provider disabled.",
    };
  }

  @Post("providers/:id/primary")
  @ApiOperation({ summary: "Make this the primary provider for a capability" })
  setPrimary(@Param("id") id: string, @Body() body: { capability: AiCapability }) {
    return {
      success: true,
      data: this.gateway.setPrimary(id, body.capability ?? "image"),
      message: `Primary ${body.capability ?? "image"} provider updated.`,
    };
  }

  @Delete("providers/:id/primary/:capability")
  @ApiOperation({ summary: "Clear the primary provider so priority order decides" })
  clearPrimary(@Param("capability") capability: AiCapability) {
    return { success: true, data: this.gateway.clearPrimary(capability) };
  }

  @Get("providers/:id/models")
  @ApiOperation({ summary: "List models reported by the provider" })
  async models(@Param("id") id: string) {
    const result = await this.gateway.discoverModels(id);
    return { success: true, data: result };
  }

  @Get("requests")
  requests(@Query("limit") limit?: string) {
    const parsed = Math.max(1, Math.min(200, parseInt(limit ?? "50", 10) || 50));
    return { success: true, data: this.gateway.requestHistory(parsed) };
  }

  @Get("errors")
  errors(@Query("limit") limit?: string) {
    const parsed = Math.max(1, Math.min(100, parseInt(limit ?? "50", 10) || 50));
    return { success: true, data: this.gateway.errorLogs(parsed) };
  }

  @Patch("settings")
  @ApiOperation({ summary: "Update failover policy, timeouts and per-user daily limits" })
  settings(@Body() body: Partial<GatewaySettings>) {
    return { success: true, data: this.gateway.updateSettings(body), message: "AI gateway settings saved." };
  }

  @Get("patterns")
  patterns() {
    return { success: true, data: this.generation.listPatterns() };
  }

  @Delete("patterns/:id")
  removePattern(@Param("id") id: string) {
    return { success: true, data: this.generation.deletePattern(id), message: "Pattern removed from the library." };
  }
}
