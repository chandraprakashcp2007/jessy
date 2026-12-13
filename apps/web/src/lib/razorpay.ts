"use client";

// Razorpay Checkout in the browser.
//
// Card, UPI, net banking and wallet details are entered in Razorpay's own secure window.
// This site never sees them. The handler result (order id, payment id, signature) is sent
// to the API, which verifies the signature before the order is marked paid.

const SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

export interface RazorpaySuccess {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, handler: (response: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let loading: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("Payments run in the browser."));
  if (window.Razorpay) return Promise.resolve();
  if (loading) return loading;
  loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loading = null;
      reject(new Error("The secure payment window could not be loaded. Check your connection and try again."));
    };
    document.body.appendChild(script);
  });
  return loading;
}

export class PaymentCancelledError extends Error {
  constructor() {
    super("Payment was cancelled. Your order is saved; you can pay for it again.");
    this.name = "PaymentCancelledError";
  }
}

/** Opens Razorpay Checkout and resolves with the signed result, or rejects on cancel/failure. */
export async function openRazorpayCheckout(options: {
  keyId: string;
  providerOrderId: string;
  amount: number;
  currency: string;
  orderNumber: string;
  prefill?: { name?: string; email?: string; contact?: string; method?: string };
}): Promise<RazorpaySuccess> {
  await loadScript();
  const Razorpay = window.Razorpay;
  if (!Razorpay) throw new Error("The secure payment window is unavailable.");

  return new Promise<RazorpaySuccess>((resolve, reject) => {
    let settled = false;
    const checkout = new Razorpay({
      key: options.keyId,
      order_id: options.providerOrderId,
      amount: options.amount,
      currency: options.currency,
      name: "Spized India",
      description: `Order ${options.orderNumber}`,
      prefill: options.prefill,
      theme: { color: "#101B2D" },
      handler: (response: RazorpaySuccess) => {
        settled = true;
        resolve(response);
      },
      modal: {
        ondismiss: () => {
          if (!settled) reject(new PaymentCancelledError());
        },
      },
    });
    checkout.on("payment.failed", (response) => {
      settled = true;
      reject(new Error(response.error?.description || "The payment did not go through. You have not been charged."));
    });
    checkout.open();
  });
}
