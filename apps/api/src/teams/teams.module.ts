import { Module } from "@nestjs/common";
import { SizeCollectionController, TeamsController } from "./teams.controller";
import { TeamsService } from "./teams.service";
import { AuthModule } from "../auth/auth.module";

@Module({
  imports: [AuthModule],
  controllers: [TeamsController, SizeCollectionController],
  providers: [TeamsService],
  exports: [TeamsService],
})
export class TeamsModule {}
