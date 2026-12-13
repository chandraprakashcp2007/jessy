import { Navigation } from "@/components/Navigation";
import { CheckoutPage } from "@/components/CheckoutPage";

// Dedicated payment page: same checkout engine, opened straight on the payment step.
export default function CheckoutPaymentPage() {
  return (
    <>
      <Navigation />
      <CheckoutPage initialStep="payment" />
    </>
  );
}
