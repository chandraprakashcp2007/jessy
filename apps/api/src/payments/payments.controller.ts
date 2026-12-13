import { Controller, Post, Get, Body, Param, UseGuards, Req, Headers, Query } from "@nestjs/common";
import { Request as ExpressRequest } from "express";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from "@nestjs/swagger";
import { PaymentsService } from "./payments.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@ApiTags("payments")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("payments")
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post("intent")
  @ApiOperation({ summary: "Create a payment intent for the current order" })
  async createIntent(
    @Req() req: ExpressRequest,
    @Body() body: { amount: number; currency?: string; receipt?: string; customerEmail: string; customerPhone?: string; paymentMethod?: string }
  ) {
    const result = await this.payments.createIntent((req.user as any).id, body);
    return {
      success: true,
      data: result,
      message:
        result.provider === "razorpay" || result.provider === "cashfree"
          ? "Payment intent created. In production, this returns a real provider client secret and payment URL."
          : "Payment intent created in demo mode.",
    };
  }

  @Post("verify")
  @ApiOperation({ summary: "Verify a payment webhook signature" })
  async verify(
    @Headers("x-razorpay-signature") razorpaySignature?: string,
    @Headers("cf-webhook-signature") cashfreeSignature?: string,
    @Body() body?: any,
    @Query("provider") provider?: string
  ) {
    const providerType = (provider || this.normalizeProviderFromBody(body) || "razorpay") as "razorpay" | "cashfree";
    const signature = razorpaySignature ?? cashfreeSignature;
    if (!signature) {
      return { success: false, message: "No signature header provided." };
    }
    const payload = JSON.stringify(body);
    const valid = await this.payments.verifyPaymentSignature(providerType, payload, signature);
    return { success: true, data: { provider: providerType, valid } };
  }

  @Post("capture")
  @ApiOperation({ summary: "Capture a payment (production only, requires credentials)" })
  async capture(@Body() body: { provider: "razorpay" | "cashfree"; paymentId: string; amount?: number }) {
    const result = await this.payments.capturePayment(body.provider, body.paymentId, body.amount);
    return { success: true, data: result };
  }

  @Post("refund")
  @ApiOperation({ summary: "Refund a payment (production only, requires credentials)" })
  async refund(@Body() body: { provider: "razorpay" | "cashfree"; paymentId: string; amount?: number }) {
    const result = await this.payments.refundPayment(body.provider, body.paymentId, body.amount);
    return { success: true, data: result };
  }

  @Get("webhook/:webhookId")
  @ApiOperation({ summary: "Check webhook processing status" })
  async webhookStatus(@Param("webhookId") webhookId: string) {
    return this.payments.webhookStatus(webhookId);
  }

  private normalizeProviderFromBody(body: any): string | undefined {
    if (body.entity?.startsWith("payment_order")) return "razorpay";
    if (body.order_id || body.payment_link_id) return "cashfree";
    return undefined;
  }
}
