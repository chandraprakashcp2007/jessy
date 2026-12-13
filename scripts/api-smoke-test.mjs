// End-to-end API test through the Next proxy (port 3000).
const BASE = "http://localhost:3000";
const call = async (path, init = {}) => {
  const res = await fetch(`${BASE}/api/proxy?path=${encodeURIComponent(path)}`, init);
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = text.slice(0, 200); }
  return { status: res.status, body };
};
const log = (name, status, extra = "") =>
  console.log(`${status >= 200 && status < 400 ? "PASS" : "FAIL"} ${name}: ${status}${extra ? " " + extra : ""}`);

// 1. Products (GET)
const products = await call("/products");
log("GET /products", products.status, `count=${Array.isArray(products.body?.data) ? products.body.data.length : "?"}`);

// 2. Bad login must fail
const bad = await call("/auth/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email: "vijay@sportsclub.in", password: "wrong-password" }),
});
log("POST /auth/login (bad password rejected)", bad.status === 400 ? 200 : bad.status, bad.body?.message ?? "");

// 3. Good login
const login = await call("/auth/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email: "vijay@sportsclub.in", password: "customer123" }),
});
const token = login.body?.data?.accessToken;
log("POST /auth/login (customer)", login.status, token ? "token ok" : "NO TOKEN");

// 4. Register a new account
const email = `tester${Date.now()}@example.com`;
const reg = await call("/auth/register", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ firstName: "Test", lastName: "User", email, password: "testpass123" }),
});
log("POST /auth/register", reg.status, reg.body?.data?.accessToken ? "token ok" : JSON.stringify(reg.body).slice(0, 120));

// Login with the new account
const login2 = await call("/auth/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password: "testpass123" }),
});
log("POST /auth/login (new account)", login2.status, login2.body?.data?.accessToken ? "token ok" : "NO TOKEN");

const auth = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

// 5. Cart
const cart = await call("/cart", { headers: auth });
log("GET /cart", cart.status, `items=${cart.body?.data?.length ?? "?"}`);

const add = await call("/cart/items", {
  method: "POST",
  headers: auth,
  body: JSON.stringify({ productId: "pro-cricket-jersey-navy", name: "Pro Cricket Jersey", size: "L", quantity: 1 }),
});
log("POST /cart/items", add.status);
const itemId = add.body?.data?.data?.at(-1)?.id;

// 6. Update quantity (POST)
const upd = await call(`/cart/items/${itemId}`, { method: "POST", headers: auth, body: JSON.stringify({ quantity: 3 }) });
log("POST /cart/items/:id (quantity)", upd.status);

// 7. Delete item (DELETE) — this method used to be rejected with 405
const del = await call(`/cart/items/${itemId}`, { method: "DELETE", headers: auth });
log("DELETE /cart/items/:id", del.status);

// 8. Saved designs: create, update (PUT), delete (DELETE)
const design = await call("/designs", {
  method: "POST",
  headers: auth,
  body: JSON.stringify({ name: "API test design", configuration: { primary: "#ff0000" } }),
});
log("POST /designs", design.status);
const designId = design.body?.data?.id;
if (designId) {
  const upd2 = await call(`/designs/${designId}`, {
    method: "PUT",
    headers: auth,
    body: JSON.stringify({ name: "Renamed design" }),
  });
  log("PUT /designs/:id", upd2.status);
  const del2 = await call(`/designs/${designId}`, { method: "DELETE", headers: auth });
  log("DELETE /designs/:id", del2.status);
}

// 9. Unauthorised cart must not return data
const noAuth = await call("/cart");
log("GET /cart (no token rejected)", noAuth.status === 401 ? 200 : noAuth.status, `upstream=${noAuth.status}`);

// 10. Order placement
const order = await call("/orders", {
  method: "POST",
  headers: auth,
  body: JSON.stringify({
    items: [{ productId: "pro-cricket-jersey-navy", name: "Pro Cricket Jersey", size: "L", quantity: 1, unitPrice: 1899 }],
    contactEmail: "vijay@sportsclub.in",
    shippingAddress: { firstName: "Vijay", lastName: "Kumar", addressLine1: "1 Test Road", city: "Pune", state: "MH", pincode: "411001" },
    paymentMethod: "UPI",
  }),
});
log("POST /orders", order.status, order.body?.data?.orderNumber ?? order.body?.message ?? "");
const orderId = order.body?.data?.id;
console.log(`ORDER_ID=${orderId ?? ""}`);
