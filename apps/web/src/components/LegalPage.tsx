"use client";

import { Badge } from "@/lib/ui";
import { BRAND } from "@shared/index";

interface LegalPageProps {
  title: string;
}

const CONTACT_SECTION = {
  email: "support@spized.in",
  phone: "+91 98765 43210",
  address: "Bengaluru, Karnataka, India",
};

function renderPrivacy() {
  return (
    <>
      <h2 className="text-xl font-bold text-navy">1. Information we collect</h2>
      <p className="mt-3 text-steel text-balance">
        We collect information you provide directly to us, such as your name, email address, phone
        number, shipping address, and payment details when you place an order, create an account, or
        contact us. We may also collect information automatically when you use our website, including
        browser type, device information, and usage data.
      </p>

      <h2 className="text-xl font-bold text-navy mt-8">2. How we use your information</h2>
      <p className="mt-3 text-steel text-balance">
        We use your information to process orders, communicate about your account and orders, improve
        our website and services, and comply with legal obligations. We do not sell your personal
        information to third parties for their marketing purposes.
      </p>

      <h2 className="text-xl font-bold text-navy mt-8">3. Sharing your information</h2>
      <p className="mt-3 text-steel text-balance">
        We share your information only where necessary to process your order, such as with payment
        providers, delivery partners, and production teams. We may also share information when required
        by law or to protect our rights and safety.
      </p>

      <h2 className="text-xl font-bold text-navy mt-8">4. Cookies and tracking</h2>
      <p className="mt-3 text-steel text-balance">
        We use cookies and similar technologies to keep our website working, remember your preferences,
        and understand how our website is used. You can set your browser to refuse cookies, but some
        parts of the website may not work as a result.
      </p>

      <h2 className="text-xl font-bold text-navy mt-8">5. Data security</h2>
      <p className="mt-3 text-steel text-balance">
        We take reasonable steps to protect your personal information from unauthorised access, loss,
        or misuse. Payment information is handled securely by our payment providers and is not stored
        in full by us.
      </p>

      <h2 className="text-xl font-bold text-navy mt-8">6. Your rights</h2>
      <p className="mt-3 text-steel text-balance">
        Depending on your location, you may have the right to access, correct, or request deletion of
        your personal information. If you have any questions about your rights, please contact us using
        the details below.
      </p>

      <h2 className="text-xl font-bold text-navy mt-8">7. Changes to this policy</h2>
      <p className="mt-3 text-steel text-balance">
        We may update this privacy policy from time to time. We will notify you of significant changes
        by posting the updated policy on this page. You should review this page regularly.
      </p>
    </>
  );
}

function renderTerms() {
  return (
    <>
      <h2 className="text-xl font-bold text-navy">1. About these terms</h2>
      <p className="mt-3 text-steel text-balance">
        These terms govern your use of the Spized India website and the purchase of sportswear and
        related services from us. By using our website or placing an order, you agree to these terms.
      </p>

      <h2 className="text-xl font-bold text-navy mt-8">2. Products and pricing</h2>
      <p className="mt-3 text-steel text-balance">
        Product descriptions, colours, prices, and availability are provided in good faith but may change
        without notice. Final pricing is confirmed at checkout and may include GST, shipping, and other
        applicable charges where relevant.
      </p>

      <h2 className="text-xl font-bold text-navy mt-8">3. Custom orders</h2>
      <p className="mt-3 text-steel text-balance">
        Customised items are made to your specifications. We review each design before production.
        Customised items may follow different return and cancellation terms from standard products.
        Please review your design carefully before placing a custom order.
      </p>

      <h2 className="text-xl font-bold text-navy mt-8">4. Orders and acceptance</h2>
      <p className="mt-3 text-steel text-balance">
        Placing an order is an offer to buy. We reserve the right to accept or decline an order, or to
        cancel an order, where there is an error in pricing or availability, or where we cannot fulfull
        the order. If we cannot fulfull your order, we will notify you and, where applicable, refund
        payments received.
      </p>

      <h2 className="text-xl font-bold text-navy mt-8">5. Delivery</h2>
      <p className="mt-3 text-steel text-balance">
        Delivery timelines depend on your location and order type. You can check delivery availability
        for your address using the PIN code checker on the product page. We will use reasonable efforts
        to deliver within the estimated timeline, but we do not guarantee delivery on a specific date
        unless expressly stated.
      </p>

      <h2 className="text-xl font-bold text-navy mt-8">6. Returns and refunds</h2>
      <p className="mt-3 text-steel text-balance">
        Standard items may be returned as per our returns policy. Customised items may not be eligible
        for return except where required by law or where the item is faulty. Refunds, where applicable,
        are processed back to the original payment method.
      </p>

      <h2 className="text-xl font-bold text-navy mt-8">7. Intellectual property</h2>
      <p className="mt-3 text-steel text-balance">
        The content on this website, including text, graphics, logos, and design elements, is owned by
        or licensed to us and is protected by intellectual property laws. You may not copy, reproduce,
        or misuse our content without permission.
      </p>

      <h2 className="text-xl font-bold text-navy mt-8">8. Responsibility of users</h2>
      <p className="mt-3 text-steel text-balance">
        You are responsible for ensuring that any information you provide is accurate and complete, and
        for complying with these terms and any applicable laws when using our website or placing an
        order.
      </p>

      <h2 className="text-xl font-bold text-navy mt-8">9. Limitation of liability</h2>
      <p className="mt-3 text-steel text-balance">
        To the fullest extent permitted by law, we are not liable for any indirect or consequential loss
        arising from your use of our website or any product or service obtained through it. Our
        liability for any claim is limited to the amount paid by you for the relevant product or service,
        where applicable.
      </p>

      <h2 className="text-xl font-bold text-navy mt-8">10. Contact</h2>
      <p className="mt-3 text-steel text-balance">
        If you have questions about these terms, contact us at {CONTACT_SECTION.email} or by phone at{" "}
        {CONTACT_SECTION.phone}. Our head office is located in {CONTACT_SECTION.address}.
      </p>
    </>
  );
}

const HAIRDCARE_SECTIONS = [
  { title: "Fabric & performance", items: ["Moisture-wicking fabric helps keep players comfortable.", "Reinforced seams support regular training and match use.", "Performance finish varies by product and fabric type."] },
  { title: "Washing", items: ["Machine wash cold where the care label allows.", "Wash inside out when possible to protect the print.", "Use a mild detergent and avoid bleach unless the care label permits."] },
  { title: "Drying", items: ["Tumble dry low where the care label allows.", "Do not dry in direct strong sunlight for long periods.", "Avoid high heat, which can affect fit and print longevity."] },
  { title: "Storage", items: ["Store in a clean, dry place away from direct heat.", "Avoid folding sharply along printed areas for long periods.", "Keep away from sharp objects that could snag the fabric."] },
];

export function LegalPage({ title }: LegalPageProps) {
  const isPrivacy = title === "Privacy Policy";

  return (
    <main className="pt-20 pb-16 bg-white">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Badge variant="lime" className="mb-3">Legal</Badge>
        <h1 className="text-3xl font-bold text-navy">{title}</h1>
        <p className="mt-2 text-steel text-balance">
          Last updated: {new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })}.
        </p>

        <div className="mt-8 space-y-3 text-steel leading-relaxed text-balance">
          {isPrivacy ? renderPrivacy() : renderTerms()}
        </div>

        <div className="mt-10 border-t border-grey/20 pt-8">
          <h2 className="text-xl font-bold text-navy">Contact us</h2>
          <div className="mt-3 space-y-2 text-sm text-steel">
            <p>Email: {CONTACT_SECTION.email}</p>
            <p>Phone: {CONTACT_SECTION.phone}</p>
            <p> office: {CONTACT_SECTION.address}</p>
          </div>
        </div>
      </div>

      {/* Footer snippet */}
      <footer className="bg-navy text-white border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-white/60">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg text-sm" style={{ backgroundColor: BRAND.navy }}>
                S
              </span>
              <span className="font-extrabold tracking-tight">Spized India</span>
            </div>
            <p>© {new Date().getFullYear()} Spized India. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
