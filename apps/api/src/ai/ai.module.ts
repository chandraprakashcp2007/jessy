import { Module } from "@nestjs/common";
import { AiController } from "./ai.controller";
import { AiAdminController } from "./ai-admin.controller";
import { AiService } from "./ai.service";
import { AiGatewayService } from "./ai-gateway.service";
import { AiGenerationService } from "./ai-generation.service";
import { ProviderStore } from "./provider.store";
import { AiRateLimitGuard } from "./ai-rate-limit.guard";
import { RolesGuard } from "./roles.guard";
import { AuthModule } from "../auth/auth.module";

@Module({
  imports: [AuthModule],
  controllers: [AiAdminController, AiController],
  providers: [
    ProviderStore,
    AiGatewayService,
    AiGenerationService,
    AiService,
    AiRateLimitGuard,
    RolesGuard,
  ],
  exports: [AiService, AiGatewayService, AiGenerationService, ProviderStore],
})
export class AiModule {}
