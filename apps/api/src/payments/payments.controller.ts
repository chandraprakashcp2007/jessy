import { PersistentMap } from "../persistence/store";
import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Req,
  Headers,
  HttpCode,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
  ConflictException,
} from "@nestjs/common";
import { Request as ExpressRequest } from "express";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { PaymentsService } from "./payments.service";
import { OrdersService } from "../orders/orders.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles } from "../ai/roles.decorator";
import { RolesGuard } from "../ai/roles.guard";

type RawRequest = ExpressRequest & { rawBody?: Buffer };


const processedWebhookEvents = new PersistentMap<{ at: string; event: string }>("payment_webhook_events");

@ApiTags("payments")
@Controller("payments")
export class PaymentsController {
  constructor(
    private readonly payments: PaymentsService,
    private readonly orders: OrdersService
  ) {}

  @Get("status")
  @ApiOperation({ summary: "Whether online payment is live, in local test mode, or unavailable" })
  status() {
    return { success: true, data: this.payments.status() };
  }

  /** Step 1: create the gateway order for one of the caller's unpaid orders. */
  @Post("checkout")
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Start payment for an order the caller owns" })
  async startCheckout(@Req() req: ExpressRequest, @Body() body: { orderId: string }) {
    const order = await this.ownedOrder(req, body?.orderId);
    if (order.paymentStatus === "CAPTURED") throw new ConflictException("This order is already paid.");

    const gateway = await this.payments.createGatewayOrder({
      amountRupees: order.totalAmount,
      receipt: order.orderNumber,
      spizedOrderId: order.id,
    });
    if (gateway.providerOrderId) await this.orders.attachProviderOrder(order.id, gateway.providerOrderId);

    return {
      success: true,
      data: {
        ...gateway,
        orderId: order.id,
        orderNumber: order.orderNumber,
        prefill: { email: order.contactEmail, contact: order.contactPhone },
      },
    };
  }

  /** Step 2: the browser returns Razorpay's signed result; the server verifies it. */
  @Post("checkout/verify")
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  @ApiOperation({ summary: "Verify a completed payment and mark the order paid" })
  async verifyCheckout(
    @Req() req: ExpressRequest,
    @Body()
    body: {
      orderId: string;
      razorpay_order_id?: string;
      razorpay_payment_id?: string;
      razorpay_signature?: string;
      testPayment?: boolean;
    }
  ) {
    const order = await this.ownedOrder(req, body?.orderId);
    if (order.paymentStatus === "CAPTURED") return { success: true, data: order, message: "Already paid." };

    if (this.payments.mode === "test") {
      if (!body.testPayment) throw new BadRequestException("This server is in local test mode.");
      const paid = await this.orders.markPaid(order.id, {
        provider: "razorpay",
        providerPaymentId: `test_${Date.now()}`,
        mode: "TEST",
      });
      return { success: true, data: paid, message: "Test payment recorded. No money was charged." };
    }

    if (this.payments.mode !== "live") {
      throw new BadRequestException("Online payment is not configured on this server.");
    }
    if (!order.providerOrderId || body.razorpay_order_id !== order.providerOrderId) {
      throw new BadRequestException("This payment does not belong to this order.");
    }
    const valid = this.payments.verifyCheckoutSignature(
      body.razorpay_order_id ?? "",
      body.razorpay_payment_id ?? "",
      body.razorpay_signature ?? ""
    );
    if (!valid) throw new UnauthorizedException("Payment signature could not be verified. You have not been charged twice; please contact support if money left your account.");

    const paid = await this.orders.markPaid(order.id, {
      provider: "razorpay",
      providerPaymentId: body.razorpay_payment_id!,
      mode: "LIVE",
    });
    return { success: true, data: paid, message: "Payment verified." };
  }

  /**
   * Razorpay webhook. No JWT: Razorpay calls this server-to-server. Authenticity comes
   * from X-Razorpay-Signature over the raw body (main.ts enables rawBody).
   */
  @Post("webhook/razorpay")
  @HttpCode(200)
  @ApiOperation({ summary: "Razorpay webhook (signature verified)" })
  async razorpayWebhook(
    @Req() req: RawRequest,
    @Headers("x-razorpay-signature") signature?: string,
    @Headers("x-razorpay-event-id") eventId?: string,
  ) {
    if (!this.payments.verifyWebhook(req.rawBody, signature)) {
      throw new UnauthorizedException("Invalid webhook signature.");
    }
    // Razorpay retries deliveries; each event id is processed once (stored durably).
    if (eventId) {
      const key = String(eventId).slice(0, 80);
      if (processedWebhookEvents.has(key)) return { received: true, duplicate: true };
      processedWebhookEvents.set(key, { at: new Date().toISOString(), event: String((req.body as { event?: string })?.event ?? "") });
    }
    const event = req.body as {
      event?: string;
      payload?: { payment?: { entity?: { id?: string; order_id?: string } } };
    };
    const entity = event.payload?.payment?.entity;
    if ((event.event === "payment.captured" || event.event === "order.paid") && entity?.order_id && entity.id) {
      await this.orders.markPaidByProviderOrder(entity.order_id, entity.id);
    }
    return { received: true };
  }

  @Post("refund")
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPER_ADMIN")
  @ApiOperation({ summary: "Refund a payment (staff only; requires a live gateway)" })
  async refund(@Body() body: { provider: "razorpay" | "cashfree"; paymentId: string; amount?: number }) {
    return this.payments.refundPayment(body.provider, body.paymentId, body.amount);
  }

  private async ownedOrder(req: ExpressRequest, orderId?: string) {
    if (!orderId || typeof orderId !== "string") throw new BadRequestException("orderId is required.");
    const order = await this.orders.findOne(orderId);
    if (!order || order.userId !== (req.user as { id?: string } | undefined)?.id) {
      throw new NotFoundException("Order not found.");
    }
    return order;
  }
}
