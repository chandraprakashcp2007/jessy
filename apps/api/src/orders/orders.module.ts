import { Module } from "@nestjs/common";
import { OrdersController, TrackingController } from "./orders.controller";
import { OrdersService } from "./orders.service";
import { AuthModule } from "../auth/auth.module";
import { CartModule } from "../cart/cart.module";

@Module({
  imports: [AuthModule, CartModule],
  controllers: [OrdersController, TrackingController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
