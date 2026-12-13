// End-to-end checks for the 3D studio backend: asset validation, design CRUD with
// ownership isolation, server-side cart pricing, and design preservation into orders.
// Run with the API on :4000 — `node test/studio-e2e.mjs`.

const BASE = process.env.API_BASE ?? "http://localhost:4000";

const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

// 1x1 transparent PNG.
const PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const pngDataUrl = `data:image/png;base64,${PNG}`;

async function api(path, { method = "GET", token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

async function login(email, password) {
  const { json } = await api("/auth/login", { method: "POST", body: { email, password } });
  return json.data?.accessToken;
}

const customer = await login("vijay@sportsclub.in", "customer123");
const other = await login("admin@spized.in", "admin123");
check("login for two accounts", Boolean(customer && other));

if (!customer || !other) {
  console.log("\nCannot continue without auth tokens.");
  process.exit(1);
}

// ---- Uploaded asset validation -------------------------------------------
const good = await api("/designs/assets", {
  method: "POST",
  token: customer,
  body: { dataUrl: pngDataUrl, fileName: "../../etc/passwd", mimeType: "image/png" },
});
check(
  "valid PNG asset accepted",
  good.status === 201 && good.json.data?.mimeType === "image/png" && good.json.data?.bytes > 0,
  `status ${good.status}, bytes ${good.json.data?.bytes}`
);

const mislabelled = await api("/designs/assets", {
  method: "POST",
  token: customer,
  body: { dataUrl: pngDataUrl, fileName: "logo.jpg", mimeType: "image/jpeg" },
});
check("mislabelled MIME rejected", mislabelled.status === 400, mislabelled.json.message ?? "");

const notImage = await api("/designs/assets", {
  method: "POST",
  token: customer,
  body: { dataUrl: "data:image/png;base64,SGVsbG8sIHRoaXMgaXMgbm90IGFuIGltYWdl", mimeType: "image/png" },
});
check("non-image payload rejected", notImage.status === 400, notImage.json.message ?? "");

const oversized = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(3 * 1024 * 1024, 1)]);
const oversizedRes = await api("/designs/assets", {
  method: "POST",
  token: customer,
  body: { dataUrl: `data:image/png;base64,${oversized.toString("base64")}`, mimeType: "image/png" },
});
check(
  "oversized image rejected",
  oversizedRes.status === 400 || oversizedRes.status === 413,
  `${oversizedRes.status} ${oversizedRes.json.message ?? ""}`
);

// ---- Design CRUD -----------------------------------------------------------
const designConfig = {
  schema: 2,
  productId: "cricket-jersey",
  modelId: "cricket-jersey",
  colours: { primary: "#101B2D", secondary: "#C8F000", sleeve: "#101B2D", collar: "#C8F000", sidePanel: "#242B35", shoulder: "#101B2D", frontPanel: "#101B2D", backPanel: "#101B2D" },
  fabric: "mesh",
  pattern: "stripes",
  logos: [{ id: "logo_1", label: "Team logo", url: pngDataUrl, placement: "left-chest", offsetX: 0.5, offsetY: 0.5, scale: 1, rotation: 0 }],
  texts: [
    { id: "text_1", kind: "number", value: "7", font: "block", sizePx: 190, colour: "#FFFFFF", align: "center", placement: "upper-back", offsetX: 0.5, offsetY: 0.62, rotation: 0 },
    { id: "text_2", kind: "player", value: "Rahul", font: "sans", sizePx: 88, colour: "#FFFFFF", align: "center", placement: "upper-back", offsetX: 0.5, offsetY: 0.35, rotation: 0 },
  ],
  view: "front",
  designName: "E2E Test Kit",
};

const created = await api("/designs", {
  method: "POST",
  token: customer,
  body: { name: "E2E Test Kit", productId: "cricket-jersey", configuration: designConfig, previewUrl: pngDataUrl },
});
const designId = created.json.data?.id;
check("design saved with preview", created.status === 201 && Boolean(designId) && created.json.data?.previewUrl === pngDataUrl);

const list = await api("/designs", { token: customer });
check("design appears in owner's list", Array.isArray(list.json.data) && list.json.data.some((d) => d.id === designId));

const own = await api(`/designs/${designId}`, { token: customer });
check("owner can reopen design", own.json.data?.id === designId && own.json.data?.configuration?.fabric === "mesh");

const foreign = await api(`/designs/${designId}`, { token: other });
check("other customer cannot read the design", foreign.json.success === false, foreign.json.message ?? "");

const foreignUpdate = await api(`/designs/${designId}`, { method: "PUT", token: other, body: { name: "hacked" } });
check("other customer cannot update the design", foreignUpdate.json.success === false);

const updated = await api(`/designs/${designId}`, {
  method: "PUT",
  token: customer,
  body: { name: "E2E Test Kit v2", configuration: { ...designConfig, fabric: "sublimation" } },
});
check("owner update persists", updated.json.data?.name === "E2E Test Kit v2" && updated.json.data?.configuration?.fabric === "sublimation");

const previewAttach = await api(`/designs/${designId}/preview`, {
  method: "POST",
  token: customer,
  body: { dataUrl: pngDataUrl, side: "back" },
});
check("viewport preview attached", previewAttach.status === 201 && previewAttach.json.data?.bytes > 0);

const duplicate = await api(`/designs/${designId}/duplicate`, { method: "POST", token: customer, body: {} });
check("design duplicated", duplicate.json.data?.id && duplicate.json.data.id !== designId);

const deleted = await api(`/designs/${duplicate.json.data?.id}`, { method: "DELETE", token: customer });
check("duplicate deleted", deleted.json.success !== false);

// ---- Cart: server-side pricing + design preservation -----------------------
const cartAdd = await api("/cart/items", {
  method: "POST",
  token: customer,
  body: {
    productId: "pro-cricket-jersey-navy",
    productSlug: "pro-cricket-jersey-navy",
    name: "Cricket Jersey — custom design",
    colour: "#101B2D",
    quantity: 1,
    unitPrice: 1, // deliberately wrong: the server must ignore it
    designId,
    designData: { productId: "cricket-jersey", fabric: "mesh", logos: [{ label: "Team logo" }], texts: designConfig.texts, colours: designConfig.colours, previewUrl: pngDataUrl },
  },
});
const cartItem = cartAdd.json.data?.data?.find((i) => i.designId === designId);
check(
  "cart price calculated server-side",
  Boolean(cartItem) && cartItem.unitPrice > 1 && Array.isArray(cartItem.unitPriceBreakdown),
  `unitPrice ${cartItem?.unitPrice}`
);
check("client-submitted price ignored", cartItem?.unitPrice !== 1);
check(
  "design reference + preview kept on the cart line",
  cartItem?.designData?.previewUrl === pngDataUrl && cartItem?.designData?.productId === "cricket-jersey"
);

const cart = await api("/cart", { token: customer });
check("cart returns design line", Array.isArray(cart.json.data) && cart.json.data.some((i) => i.designId === designId));

const order = await api("/orders", {
  method: "POST",
  token: customer,
  body: {
    items: [
      {
        productId: "pro-cricket-jersey-navy",
        name: "Cricket Jersey — custom design",
        quantity: 1,
        unitPrice: cartItem?.unitPrice ?? 0,
        designId,
        designData: { productId: "cricket-jersey", fabric: "mesh", previewUrl: pngDataUrl },
      },
    ],
    contactEmail: "vijay@sportsclub.in",
    contactPhone: "9876543210",
    shippingAddress: { firstName: "Vijay", lastName: "K", addressLine1: "1 Test Road", city: "Chennai", state: "TN", pincode: "600001" },
    paymentMethod: "UPI",
  },
});
// Orders are built from the server-side cart (which may hold other lines too), so look
// for the design line rather than assuming it is first.
const designLine = order.json.data?.items?.find((item) => item.designId === designId);
check(
  "order keeps design reference + customisation",
  Boolean(order.json.data?.id) && Boolean(designLine?.designData)
);
check(
  "order prices come from the server cart, not the request",
  designLine?.unitPrice === cartItem?.unitPrice &&
    order.json.data?.itemsAmount === cart.json.summary?.itemsAmount,
  `order ${order.json.data?.itemsAmount} vs cart ${cart.json.summary?.itemsAmount}`
);

// A customer may never mark their own order paid.
const selfConfirm = await api(`/orders/${order.json.data?.id}/payment/confirm`, {
  method: "POST",
  token: customer,
  body: { providerPaymentId: "fake", provider: "razorpay" },
});
check("customer cannot self-confirm payment", selfConfirm.status === 403, `status ${selfConfirm.status}`);

const forgedVerify = await api("/payments/checkout/verify", {
  method: "POST",
  token: customer,
  body: { orderId: order.json.data?.id, razorpay_order_id: "order_x", razorpay_payment_id: "pay_x", razorpay_signature: "00" },
});
const afterForge = await api(`/orders/${order.json.data?.id}`, { token: customer });
check(
  "forged payment signature does not mark the order paid",
  forgedVerify.status >= 400 && afterForge.json.data?.paymentStatus === "PENDING",
  `verify ${forgedVerify.status}, paymentStatus ${afterForge.json.data?.paymentStatus}`
);

const unauth = await api("/designs");
check("unauthenticated design list rejected", unauth.status === 401, `status ${unauth.status}`);

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length === 0 ? 0 : 1);
