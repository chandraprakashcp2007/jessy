import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module";
import { UsersModule } from "./users/users.module";
import { ProductsModule } from "./products/products.module";
import { DesignsModule } from "./designs/designs.module";
import { AiModule } from "./ai/ai.module";
import { VoiceModule } from "./voice/voice.module";
import { TeamsModule } from "./teams/teams.module";
import { OrganisationsModule } from "./organisations/organisations.module";
import { CartModule } from "./cart/cart.module";
import { OrdersModule } from "./orders/orders.module";
import { PaymentsModule } from "./payments/payments.module";
import { DesignStudioModule } from "./design-studio/design-studio.module";
import { EnquiriesModule } from "./enquiries/enquiries.module";
import { AdminModule } from "./admin/admin.module";

@Module({
  imports: [
    AuthModule,
    UsersModule,
    ProductsModule,
    DesignsModule,
    AiModule,
    VoiceModule,
    TeamsModule,
    OrganisationsModule,
    CartModule,
    OrdersModule,
    PaymentsModule,
    DesignStudioModule,
    EnquiriesModule,
    AdminModule,
  ],
})
export class AppModule {}
