// Organisation workflow and cart image test. Run against the API on :4000.
const BASE = process.env.API_BASE || "http://localhost:4000";
let pass = 0;
let fail = 0;

function check(name, ok, detail = "") {
  if (ok) {
    pass += 1;
    console.log(`PASS ${name}${detail ? ` — ${detail}` : ""}`);
  } else {
    fail += 1;
    console.log(`FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function call(path, { method = "GET", body, token } = {}) {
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

const login = await call("/auth/login", { method: "POST", body: { email: "vijay@sportsclub.in", password: "customer123" } });
const customerToken = login.json?.data?.accessToken || login.json?.accessToken || login.json?.data?.tokens?.accessToken;
check("customer login", login.status < 300 && !!customerToken, `status ${login.status}`);

const adminLogin = await call("/auth/login", { method: "POST", body: { email: "admin@spized.in", password: "admin123" } });
const adminToken = adminLogin.json?.data?.accessToken || adminLogin.json?.accessToken || adminLogin.json?.data?.tokens?.accessToken;
check("admin login", adminLogin.status < 300 && !!adminToken, `status ${adminLogin.status}`);

const orgs = await call("/organisations", { token: customerToken });
const orgList = Array.isArray(orgs.json?.data) ? orgs.json.data : [];
check("organisation list", orgs.status === 200 && orgList.length >= 1, `${orgList.length} organisations`);
const orgId = orgList[0]?.id;

const products = await call("/products?pageSize=100");
const productList = products.json?.data ?? [];
check("product catalogue", products.status === 200 && productList.length >= 2, `${productList.length} products`);
const [p1, p2] = productList;

const submissionId = `test_${Date.now()}`;
const quotationBody = {
  name: "Test U16 Cricket Bundle",
  companyName: orgList[0]?.name || "DEO Central School",
  contactName: "Test Contact",
  contactEmail: "test@deo-school.in",
  contactPhone: "+91 98765 43210",
  description: "Navy and lime jerseys with player names and numbers.",
  deliveryDate: "2026-12-30",
  itemLines: [{ productId: p1?.id, productName: p1?.name, quantity: 16, sizes: "S, M, L", colour: "Navy", customisation: "Name and number on back" }],
  submissionId,
};

const invalidQuotation = await call(`/organisations/${orgId}/quotations`, { method: "POST", token: customerToken, body: { name: "" } });
check("quotation validation rejects empty form", invalidQuotation.status === 400, `status ${invalidQuotation.status}`);

const quotation = await call(`/organisations/${orgId}/quotations`, { method: "POST", token: customerToken, body: quotationBody });
const quoteData = quotation.json?.data;
check("quotation submit", quotation.status < 300 && !!quoteData?.referenceNumber, `reference ${quoteData?.referenceNumber}`);
check("quotation reference format", /^QTN-\d{4}-\d{4}$/.test(quoteData?.referenceNumber || ""), quoteData?.referenceNumber);
check("quotation item count", quoteData?.items === 16, String(quoteData?.items));

const duplicateQuotation = await call(`/organisations/${orgId}/quotations`, { method: "POST", token: customerToken, body: quotationBody });
check(
  "duplicate quotation blocked",
  duplicateQuotation.status < 300 && duplicateQuotation.json?.duplicate === true && duplicateQuotation.json?.data?.id === quoteData?.id,
  `duplicate=${duplicateQuotation.json?.duplicate}`
);

const poBody = {
  poNumber: `TEST/PO/${Date.now()}`,
  poDate: "2026-12-11",
  companyName: orgList[0]?.name || "DEO Central School",
  contactName: "Test Contact",
  contactEmail: "test@deo-school.in",
  contactPhone: "+91 98765 43210",
  deliveryDate: "2026-12-30",
  deliveryAddress: "DEO Central School, Pune 411001",
  deliveryInstructions: "Call the office before delivery.",
  itemLines: [
    { productId: p1?.id, productName: p1?.name, quantity: 16, sizes: "S, M, L", colour: "Navy", customisation: "Name and number" },
    { productId: p2?.id, productName: p2?.name, quantity: 4, sizes: "M, L", colour: "Green", customisation: "Team logo" },
  ],
  documentDataUrl: "data:application/pdf;base64,JVBERi0xLjQK",
  documentName: "test-po.pdf",
  documentType: "application/pdf",
  submissionId: `po_test_${Date.now()}`,
};

const invalidPo = await call(`/organisations/${orgId}/purchase-orders`, { method: "POST", token: customerToken, body: { poNumber: "" } });
check("purchase order validation rejects empty form", invalidPo.status === 400, `status ${invalidPo.status}`);

const badFile = await call(`/organisations/${orgId}/purchase-orders`, {
  method: "POST",
  token: customerToken,
  body: { ...poBody, poNumber: `${poBody.poNumber}/BAD`, documentDataUrl: "data:text/plain;base64,aGVsbG8=", documentType: "text/plain" },
});
check("purchase order rejects bad file type", badFile.status === 400, `status ${badFile.status}`);

const po = await call(`/organisations/${orgId}/purchase-orders`, { method: "POST", token: customerToken, body: poBody });
const poData = po.json?.data;
check("purchase order submit", po.status < 300 && !!poData?.referenceNumber, `reference ${poData?.referenceNumber}`);
check("purchase order reference format", /^SPZ-PO-\d{4}-\d{4}$/.test(poData?.referenceNumber || ""), poData?.referenceNumber);
check("purchase order total items", poData?.items === 20, String(poData?.items));
check("purchase order document saved", poData?.document?.name === "test-po.pdf", JSON.stringify(poData?.document));

const duplicatePo = await call(`/organisations/${orgId}/purchase-orders`, { method: "POST", token: customerToken, body: { ...poBody, submissionId: `other_${Date.now()}` } });
check("duplicate PO number blocked", duplicatePo.status === 400, `status ${duplicatePo.status}`);

const customerAdmin = await call("/organisations/admin/quotations", { token: customerToken });
check("customer blocked from admin quotations", customerAdmin.status === 403, `status ${customerAdmin.status}`);

const adminQuotes = await call("/organisations/admin/quotations", { token: adminToken });
check("admin sees quotations", adminQuotes.status === 200 && (adminQuotes.json?.data ?? []).some((q) => q.id === quoteData?.id), `${(adminQuotes.json?.data ?? []).length} quotations`);
const adminPos = await call("/organisations/admin/purchase-orders", { token: adminToken });
check("admin sees purchase orders", adminPos.status === 200 && (adminPos.json?.data ?? []).some((p) => p.id === poData?.id), `${(adminPos.json?.data ?? []).length} orders`);

const approved = await call(`/organisations/admin/quotations/${quoteData?.id}/status`, { method: "PUT", token: adminToken, body: { status: "APPROVED" } });
check("admin updates quotation status", approved.status === 200 && approved.json?.data?.status === "APPROVED", approved.json?.data?.status);

const ack = await call(`/organisations/admin/purchase-orders/${poData?.id}/status`, { method: "PUT", token: adminToken, body: { status: "ACKNOWLEDGED" } });
check("admin updates purchase order status", ack.status === 200 && ack.json?.data?.status === "ACKNOWLEDGED", ack.json?.data?.status);

// Cart images: two different products must keep their own catalogue image.
await call("/cart/clear", { method: "POST", token: customerToken });
for (const product of [p1, p2]) {
  await call("/cart/items", {
    method: "POST",
    token: customerToken,
    body: {
      productId: product.id,
      productSlug: product.slug,
      name: product.name,
      colour: product.colours[0]?.name,
      size: "M",
      quantity: 1,
    },
  });
}
const cart = await call("/cart", { token: customerToken });
const cartItems = cart.json?.data ?? [];
check("cart has two lines", cartItems.length === 2, `${cartItems.length} lines`);
const images = cartItems.map((item) => item.imageUrl);
check("each cart line has an image", images.every((url) => typeof url === "string" && url.startsWith("/images/")), JSON.stringify(images));
check("cart images are different", images[0] !== images[1], JSON.stringify(images));
check(
  "cart images match their products",
  cartItems.every((item) => {
    const product = productList.find((p) => p.slug === item.slug);
    return product && item.imageUrl === (product.images.find((img) => img.isPrimary)?.url ?? product.images[0]?.url);
  }),
  JSON.stringify(cartItems.map((i) => [i.slug, i.imageUrl]))
);

console.log(`\n${pass} passed, ${fail} failed`);
console.log(`QUOTATION_ID=${quoteData?.id}`);
console.log(`PO_ID=${poData?.id}`);
process.exit(fail === 0 ? 0 : 1);
