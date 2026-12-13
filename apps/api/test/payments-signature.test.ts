// Unit check of Razorpay signature verification, independent of a running server.
// Run: npx ts-node --transpile-only test/payments-signature.test.ts   (from apps/api)
import "reflect-metadata";
import { createHmac } from "crypto";

process.env["PAYMENT_PROVIDER"] = "razorpay";
process.env["RAZORPAY_KEY_ID"] = "rzp_test_unit";
process.env["RAZORPAY_KEY_SECRET"] = "unit_test_secret";
process.env["RAZORPAY_WEBHOOK_SECRET"] = "unit_webhook_secret";

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { PaymentsService } = require("../src/payments/payments.service");

let failures = 0;
function check(name: string, ok: boolean) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok) failures++;
}

const live = new PaymentsService();
check("live mode with keys", live.mode === "live");

const sig = createHmac("sha256", "unit_test_secret").update("order_123|pay_456").digest("hex");
check("valid checkout signature accepted", live.verifyCheckoutSignature("order_123", "pay_456", sig));
check("signature for another payment rejected", !live.verifyCheckoutSignature("order_123", "pay_999", sig));
check("tampered signature rejected", !live.verifyCheckoutSignature("order_123", "pay_456", sig.replace(/.$/, "0")));
check("empty signature rejected", !live.verifyCheckoutSignature("order_123", "pay_456", ""));

const raw = Buffer.from('{"event":"payment.captured","payload":{}}');
const hook = createHmac("sha256", "unit_webhook_secret").update(raw).digest("hex");
check("valid webhook accepted", live.verifyWebhook(raw, hook));
check("webhook with modified body rejected", !live.verifyWebhook(Buffer.from(raw.toString() + " "), hook));
check("webhook without signature rejected", !live.verifyWebhook(raw, undefined));

for (const key of ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "PAYMENTS_TEST_MODE"]) delete process.env[key];
const none = new PaymentsService();
check("no keys → unavailable (never silently 'paid')", none.mode === "unavailable");
check("unavailable mode rejects any signature", !none.verifyCheckoutSignature("order_123", "pay_456", sig));

process.env["PAYMENTS_TEST_MODE"] = "true";
process.env["NODE_ENV"] = "production";
check("test mode is refused in production", new PaymentsService().mode === "unavailable");
process.env["NODE_ENV"] = "development";
check("test mode allowed in development", new PaymentsService().mode === "test");

console.log(failures ? `\n${failures} failed` : "\nall passed");
process.exit(failures ? 1 : 0);
