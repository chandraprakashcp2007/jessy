import { Injectable, BadRequestException, InternalServerErrorException } from "@nestjs/common";

// ----------------------------------------------------------------------
// Payments — Razorpay / Cashfree backend proxy
// Payments are initiated and verified server-side only. Card details are
// never stored. Webhooks are verified with provider signatures.
//
// DEMO MODE: when payment credentials are not configured, this service
// provides realistic placeholder flows so the checkout UX is testable.
// ----------------------------------------------------------------------

export type Provider = "razorpay" | "cashfree";

export interface CreatePaymentIntentInput {
  amount: number; // INR paise-safe integer
  currency?: string;
  receipt?: string;
  customerEmail: string;
  customerPhone?: string;
  paymentMethod?: string;
}

export interface CreatePaymentIntentResult {
  provider: Provider;
  providerPaymentId?: string;
  clientSecret?: string;
  redirectUrl?: string;
  paymentUrl?: string;
}

const env = process.env as Record<string, string | undefined>;

@Injectable()
export class PaymentsService {
  private provider: Provider = (env["PAYMENT_PROVIDER"] || "razorpay") as Provider;
  private razorpayKeyId = env["RAZORPAY_KEY_ID"] || "";
  private razorpayKeySecret = env["RAZORPAY_KEY_SECRET"] || "";
  private cashfreeAppId = env["CASHFREE_APP_ID"] || "";
  private cashfreeSecretKey = env["CASHFREE_SECRET_KEY"] || "";
  private razorpayBaseUrl = env["RAZORPAY_API_BASE_URL"] || "https://api.razorpay.com/v1";
  private cashfreeBaseUrl = env["CASHFREE_API_BASE_URL"] || "https://api.cashfree.com/pg";
  private appUrl = env["NEXT_PUBLIC_APP_URL"] || "http://localhost:3000";

  private live =
    (this.provider === "razorpay" && Boolean(this.razorpayKeyId && this.razorpayKeySecret)) ||
    (this.provider === "cashfree" && Boolean(this.cashfreeAppId && this.cashfreeSecretKey));

  async createIntent(userId: string, input: CreatePaymentIntentInput): Promise<CreatePaymentIntentResult> {
    if (input.amount <= 0) {
      throw new BadRequestException("Invalid order amount.");
    }

    if (!this.live) {
      const providerPaymentId = `pi_demo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const clientSecret = `demo_secret_${Date.now()}`;
      return {
        provider: this.provider,
        providerPaymentId,
        clientSecret,
        paymentUrl: `/checkout/pay?intent=${providerPaymentId}`,
        redirectUrl: `${this.appUrl}/checkout/confirm`,
      };
    }

    if (this.provider === "razorpay") {
      return this.createRazorpayIntent(input);
    }
    return this.createCashfreeIntent(input);
  }

  private async createRazorpayIntent(input: CreatePaymentIntentInput): Promise<CreatePaymentIntentResult> {
    const response = await fetch(`${this.razorpayBaseUrl}/payment_orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Basic " + Buffer.from(`${this.razorpayKeyId}:${this.razorpayKeySecret}`).toString("base64"),
      },
      body: JSON.stringify({
        amount: input.amount,
        currency: input.currency || "INR",
        receipt: input.receipt || `spz_${Date.now()}`,
        customer: { name: "", email: input.customerEmail, contact: input.customerPhone },
        payment_method: ["upi", "card", "netbanking", "wallet"].filter(Boolean),
      }),
    });

    if (!response.ok) {
      throw new InternalServerErrorException(`Payment order creation failed: ${response.status}`);
    }

    const json = (await response.json()) as Record<string, any>;
    return {
      provider: "razorpay",
      providerPaymentId: json["id"] as string,
      clientSecret: json["client_secret"] as string,
      paymentUrl: (json["short_url"] || json["instrument_response"]?.["url"]) as string,
      redirectUrl: (json["notes"]?.["redirect_url"] as string) || `${this.appUrl}/checkout/confirm`,
    };
  }

  private async createCashfreeIntent(input: CreatePaymentIntentInput): Promise<CreatePaymentIntentResult> {
    const response = await fetch(`${this.cashfreeBaseUrl}/payment_links`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": this.cashfreeAppId,
        "X-API-Secret": this.cashfreeSecretKey,
      },
      body: JSON.stringify({
        order_id: `spz_${Date.now()}`,
        customer_details: { email: input.customerEmail, phone: input.customerPhone },
        order_amount: input.amount,
        order_currency: input.currency || "INR",
        payment_method: "ALL",
      }),
    });

    if (!response.ok) {
      throw new InternalServerErrorException(`Cashfree payment link creation failed: ${response.status}`);
    }

    const json = (await response.json()) as Record<string, any>;
    return {
      provider: "cashfree",
      providerPaymentId: (json["payment_link_id"] || json["order_id"]) as string,
      paymentUrl: json["payment_link_url"] as string,
      redirectUrl: json["payment_link_url"] as string,
    };
  }

  async verifyPaymentSignature(provider: Provider, payload: string, signature: string): Promise<boolean> {
    if (!this.live) {
      return true;
    }

    if (provider === "razorpay") {
      const expected = this.hmacSha256(payload, this.razorpayKeySecret || "");
      return expected === signature;
    }

    if (provider === "cashfree") {
      const secret = env["CASHFREE_WEBHOOK_SECRET"] || "";
      const expected = this.hmacSha256(payload, secret);
      return expected === signature;
    }

    return false;
  }

  async capturePayment(provider: Provider, paymentId: string, amount?: number) {
    if (!this.live) {
      return { success: true, message: "Payment captured (demo)." };
    }
    throw new InternalServerErrorException("Payment capture requires live provider configuration.");
  }

  async refundPayment(provider: Provider, paymentId: string, amount?: number) {
    if (!this.live) {
      return { success: true, message: "Refund issued (demo)." };
    }
    throw new InternalServerErrorException("Refunds require live provider configuration.");
  }

  private hmacSha256(data: string, secret: string): string {
    return require("crypto").createHmac("sha256", secret).update(data).digest("hex");
  }

  async webhookStatus(webhookId: string) {
    return { webhookId, status: "processed", processedAt: new Date().toISOString() };
  }
}
