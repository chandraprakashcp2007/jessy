import { Injectable, BadRequestException, BadGatewayException, ServiceUnavailableException } from "@nestjs/common";
import { createHmac, timingSafeEqual } from "crypto";

// ----------------------------------------------------------------------
// Payments — Razorpay (server-verified)
//
// An order is marked paid only after one of these server-side checks:
//   1. Razorpay Checkout returns { order_id, payment_id, signature } and the signature
//      HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET) matches (constant-time).
//   2. A Razorpay webhook arrives whose raw body matches X-Razorpay-Signature computed
//      with RAZORPAY_WEBHOOK_SECRET.
//
// Modes:
//   live        — RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are set.
//   test        — no keys, PAYMENTS_TEST_MODE=true, and NODE_ENV is not "production".
//                 For local development only. Orders are flagged paymentMode "TEST" and
//                 the UI says no money was charged.
//   unavailable — anything else. Checkout refuses to take payment instead of faking it.
//
// Cashfree keys are recognised but its checkout is not wired; it reports unavailable.
// ----------------------------------------------------------------------

export type Provider = "razorpay" | "cashfree";
export type PaymentMode = "live" | "test" | "unavailable";

export interface GatewayOrder {
  mode: PaymentMode;
  provider: Provider;
  /** Public key id for Razorpay Checkout. Never the secret. */
  keyId?: string;
  providerOrderId?: string;
  amount: number; // paise
  currency: string;
}

const env = process.env as Record<string, string | undefined>;

function safeEqualHex(expected: string, received: string): boolean {
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(received, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

@Injectable()
export class PaymentsService {
  private provider: Provider = (env["PAYMENT_PROVIDER"] || "razorpay") as Provider;
  private razorpayKeyId = env["RAZORPAY_KEY_ID"] || "";
  private razorpayKeySecret = env["RAZORPAY_KEY_SECRET"] || "";
  private razorpayWebhookSecret = env["RAZORPAY_WEBHOOK_SECRET"] || "";
  private razorpayBaseUrl = env["RAZORPAY_API_BASE_URL"] || "https://api.razorpay.com/v1";

  readonly mode: PaymentMode = (() => {
    if (this.provider === "razorpay" && this.razorpayKeyId && this.razorpayKeySecret) return "live";
    if (env["PAYMENTS_TEST_MODE"] === "true" && env["NODE_ENV"] !== "production") return "test";
    return "unavailable";
  })();

  status() {
    return {
      mode: this.mode,
      provider: this.provider,
      webhookConfigured: Boolean(this.razorpayWebhookSecret),
      message:
        this.mode === "live"
          ? "Online payment is live."
          : this.mode === "test"
            ? "Local test mode: payments are simulated and no money is charged."
            : "Online payment is not configured on this server.",
    };
  }

  /** Creates the gateway-side order that Razorpay Checkout pays against. */
  async createGatewayOrder(input: { amountRupees: number; receipt: string; spizedOrderId: string }): Promise<GatewayOrder> {
    const amount = Math.round(input.amountRupees * 100);
    if (!Number.isFinite(amount) || amount <= 0) throw new BadRequestException("Invalid order amount.");

    if (this.mode === "unavailable") {
      throw new ServiceUnavailableException(
        "Online payment is not configured yet, so this order cannot be paid here. Your order is saved; please contact us to complete payment."
      );
    }
    if (this.mode === "test") {
      return { mode: "test", provider: "razorpay", amount, currency: "INR" };
    }

    const response = await fetch(`${this.razorpayBaseUrl}/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Basic " + Buffer.from(`${this.razorpayKeyId}:${this.razorpayKeySecret}`).toString("base64"),
      },
      body: JSON.stringify({
        amount,
        currency: "INR",
        receipt: input.receipt.slice(0, 40),
        notes: { spized_order_id: input.spizedOrderId },
      }),
    });
    if (!response.ok) {
      throw new BadGatewayException(`The payment gateway did not create the payment (HTTP ${response.status}).`);
    }
    const json = (await response.json()) as { id?: string; amount?: number; currency?: string };
    if (!json.id) throw new BadGatewayException("The payment gateway returned no order id.");
    return {
      mode: "live",
      provider: "razorpay",
      keyId: this.razorpayKeyId,
      providerOrderId: json.id,
      amount: json.amount ?? amount,
      currency: json.currency ?? "INR",
    };
  }

  /** Verifies the signature Razorpay Checkout hands to the browser after payment. */
  verifyCheckoutSignature(providerOrderId: string, providerPaymentId: string, signature: string): boolean {
    if (this.mode !== "live" || !providerOrderId || !providerPaymentId || !signature) return false;
    const expected = createHmac("sha256", this.razorpayKeySecret)
      .update(`${providerOrderId}|${providerPaymentId}`)
      .digest("hex");
    return safeEqualHex(expected, signature);
  }

  /** Verifies a webhook against the exact raw request bytes. */
  verifyWebhook(rawBody: Buffer | undefined, signature: string | undefined): boolean {
    if (!this.razorpayWebhookSecret || !rawBody || !signature) return false;
    const expected = createHmac("sha256", this.razorpayWebhookSecret).update(rawBody).digest("hex");
    return safeEqualHex(expected, signature);
  }

  async refundPayment(_provider: Provider, _paymentId: string, _amount?: number): Promise<never> {
    throw new ServiceUnavailableException(
      this.mode === "live"
        ? "Refunds are issued from the Razorpay dashboard; API refunds are not wired yet."
        : "Refunds need a live payment gateway."
    );
  }
}
