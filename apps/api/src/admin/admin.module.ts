import { Module } from "@nestjs/common";
import { AdminController } from "./admin.controller";
import { AuthModule } from "../auth/auth.module";
import { OrdersModule } from "../orders/orders.module";
import { ProductsModule } from "../products/products.module";
import { TeamsModule } from "../teams/teams.module";
import { EnquiriesModule } from "../enquiries/enquiries.module";
import { PaymentsModule } from "../payments/payments.module";
import { CartModule } from "../cart/cart.module";

@Module({
  imports: [AuthModule, OrdersModule, ProductsModule, TeamsModule, EnquiriesModule, PaymentsModule, CartModule],
  controllers: [AdminController],
})
export class AdminModule {}
