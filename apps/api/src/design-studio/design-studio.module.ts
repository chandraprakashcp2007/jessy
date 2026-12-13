import { Module } from "@nestjs/common";
import { DesignStudioController } from "./design-studio.controller";
import { DesignStudioService } from "./design-studio.service";
import { AuthModule } from "../auth/auth.module";
import { DesignsModule } from "../designs/designs.module";

@Module({
  imports: [AuthModule, DesignsModule],
  controllers: [DesignStudioController],
  providers: [DesignStudioService],
  exports: [DesignStudioService],
})
export class DesignStudioModule {}
