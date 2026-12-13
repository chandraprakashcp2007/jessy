// Permission and IDOR checks across roles: customer, team owner, team member, outsider
// and admin. Also covers refresh-token rotation, public tracking, contact/newsletter,
// size-collection links, organisation membership and the admin API.
// Run with the API on :4000 (development seeds on) — `node test/permissions-e2e.mjs`.

const BASE = process.env.API_BASE ?? "http://localhost:4000";
const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

async function api(path, { method = "GET", token, body, headers = {} } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      // A distinct client address per run keeps the per-IP limits from colliding with other suites.
      "X-Forwarded-For": FORWARDED_FOR,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

const FORWARDED_FOR = `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
const stamp = Date.now().toString(36);

async function register(tag) {
  const email = `perm-${tag}-${stamp}@example.test`;
  const r = await api("/auth/register", {
    method: "POST",
    body: { email, password: "Str0ng-pass!", firstName: tag, lastName: "Tester" },
  });
  const data = r.json.data ?? {};
  return { email, token: data.accessToken, refresh: data.refreshToken, id: data.user?.id, status: r.status };
}

async function login(email, password) {
  const r = await api("/auth/login", { method: "POST", body: { email, password } });
  return r.json.data ?? {};
}

const owner = await register("owner");
const member = await register("member");
const outsider = await register("outsider");
check("accounts register", [owner, member, outsider].every((u) => u.status === 201 && u.token && u.id),
  [owner.status, member.status, outsider.status].join(","));
const admin = await login("admin@spized.in", "admin123");
check("admin signs in (dev seed)", Boolean(admin.accessToken));

// ── refresh token rotation ──────────────────────────────────────────────────
const r1 = owner.refresh;
const rotated = await api("/auth/refresh", { method: "POST", body: { refreshToken: r1 } });
const r2 = rotated.json.data?.refreshToken;
check("refresh issues a new token", rotated.status === 200 && r2 && r2 !== r1);
const replay = await api("/auth/refresh", { method: "POST", body: { refreshToken: r1 } });
check("used refresh token is rejected (rotation)", replay.status === 400, `status ${replay.status}`);
const out = await api("/auth/logout", { method: "POST", token: owner.token, body: { refreshToken: r2 } });
const afterLogout = await api("/auth/refresh", { method: "POST", body: { refreshToken: r2 } });
check("logout revokes the refresh token", out.status === 200 && afterLogout.status === 400, `status ${afterLogout.status}`);

// ── teams ───────────────────────────────────────────────────────────────────
const created = await api("/teams", {
  method: "POST",
  token: owner.token,
  body: { name: `Perm XI ${stamp}`, type: "CLUB", sport: "Cricket", managerId: outsider.id },
});
const team = created.json.data;
check("owner creates a team", created.status === 201 && team?.id);
check("managerId in the body is ignored for customers", team?.managerId === owner.id);

const foreignGet = await api(`/teams/${team.id}`, { token: outsider.token });
check("outsider cannot read the team (404)", foreignGet.status === 404, `status ${foreignGet.status}`);
const foreignPut = await api(`/teams/${team.id}`, { method: "PUT", token: outsider.token, body: { name: "Hijacked" } });
check("outsider cannot update the team", foreignPut.status === 404, `status ${foreignPut.status}`);
const foreignMembers = await api(`/teams/${team.id}/members`, { token: outsider.token });
check("outsider cannot list members", foreignMembers.status === 404, `status ${foreignMembers.status}`);
const foreignAdd = await api(`/teams/${team.id}/members`, { method: "POST", token: outsider.token, body: { name: "Intruder" } });
check("outsider cannot add members", foreignAdd.status === 404, `status ${foreignAdd.status}`);
const outsiderList = await api("/teams", { token: outsider.token });
check("outsider's team list excludes it", !(outsiderList.json.data ?? []).some((t) => t.id === team.id));

const whitelist = await api(`/teams/${team.id}`, {
  method: "PUT",
  token: owner.token,
  body: { description: "Club side", managerId: outsider.id, id: "x", createdAt: "1999" },
});
check("team update ignores protected fields", whitelist.status === 200 && whitelist.json.data?.managerId === owner.id && whitelist.json.data?.id === team.id);

const addB = await api(`/teams/${team.id}/members`, {
  method: "POST",
  token: owner.token,
  body: { name: "Member Player", userId: member.id, jerseyNumber: "7", email: "b@example.test" },
});
const addOther = await api(`/teams/${team.id}/members`, {
  method: "POST",
  token: owner.token,
  body: { name: "Other Player", jerseyNumber: "9", email: "other@example.test", phone: "9876500000" },
});
check("owner adds players", addB.status === 201 && addOther.status === 201);
const dup = await api(`/teams/${team.id}/members`, { method: "POST", token: owner.token, body: { name: "Clash", jerseyNumber: "7" } });
check("duplicate jersey number rejected", dup.status === 400);

const memberView = await api(`/teams/${team.id}`, { token: member.token });
check("linked member can read the team", memberView.status === 200 && memberView.json.data?.access === "MEMBER");
const memberRoster = await api(`/teams/${team.id}/members`, { token: member.token });
const otherRow = (memberRoster.json.data ?? []).find((m) => m.name === "Other Player");
check("member roster hides other players' contact details", memberRoster.status === 200 && otherRow && !otherRow.email && !otherRow.phone);
const memberPut = await api(`/teams/${team.id}`, { method: "PUT", token: member.token, body: { name: "Mine now" } });
check("member cannot update the team (403)", memberPut.status === 403, `status ${memberPut.status}`);
const memberAdd = await api(`/teams/${team.id}/members`, { method: "POST", token: member.token, body: { name: "Friend" } });
check("member cannot add players (403)", memberAdd.status === 403, `status ${memberAdd.status}`);
const ownSize = await api(`/teams/${team.id}/members/${addB.json.data.id}`, {
  method: "PUT",
  token: member.token,
  body: { shirtSize: "L", jerseyNumber: "99", role: "CAPTAIN" },
});
check("member updates own size; role/number changes ignored",
  ownSize.status === 200 && ownSize.json.data?.shirtSize === "L" && ownSize.json.data?.jerseyNumber === "7" && ownSize.json.data?.role === "MEMBER");
const otherSize = await api(`/teams/${team.id}/members/${addOther.json.data.id}`, { method: "PUT", token: member.token, body: { shirtSize: "S" } });
check("member cannot change another player's size (403)", otherSize.status === 403, `status ${otherSize.status}`);
const memberDelete = await api(`/teams/${team.id}/members/${addOther.json.data.id}`, { method: "DELETE", token: member.token });
check("member cannot remove players (403)", memberDelete.status === 403);
const badSize = await api(`/teams/${team.id}/members/${addOther.json.data.id}`, { method: "PUT", token: owner.token, body: { shirtSize: "HUGE" } });
check("invalid size rejected", badSize.status === 400);

const adminView = await api(`/teams/${team.id}`, { token: admin.accessToken });
check("admin can read any team", adminView.status === 200);

// size collection link
const link1 = await api(`/teams/${team.id}/size-link`, { method: "POST", token: owner.token });
const token1 = link1.json.data?.token;
check("owner issues a size link", link1.status === 201 && typeof token1 === "string" && token1.length >= 30);
const memberLink = await api(`/teams/${team.id}/size-link`, { method: "POST", token: member.token });
check("member cannot issue a size link", memberLink.status === 403);
const info = await api(`/size-collection/${token1}`);
check("public link shows team info only", info.status === 200 && info.json.data?.teamName && !JSON.stringify(info.json).includes("other@example.test"));
const submit = await api(`/size-collection/${token1}`, { method: "POST", body: { name: "Link Player", jerseyNumber: "21", shirtSize: "M", managerId: "x" } });
check("player submits size via link", submit.status === 201 && submit.json.data?.shirtSize === "M");
const takenNumber = await api(`/size-collection/${token1}`, { method: "POST", body: { name: "Copycat", jerseyNumber: "21", shirtSize: "M" } });
check("link rejects a taken jersey number", takenNumber.status === 400);
const link2 = await api(`/teams/${team.id}/size-link`, { method: "POST", token: owner.token });
const oldLink = await api(`/size-collection/${token1}`);
check("issuing a new link revokes the old one", link2.status === 201 && oldLink.status === 404);
const fakeLink = await api(`/size-collection/${"x".repeat(32)}`);
check("unknown link is 404", fakeLink.status === 404);

// ── organisations ───────────────────────────────────────────────────────────
const org = await api("/organisations", { method: "POST", token: owner.token, body: { name: `Perm Academy ${stamp}`, type: "ACADEMY" } });
const orgId = org.json.data?.id;
check("owner registers an organisation", org.status === 201 && orgId);
const orgForeign = await api(`/organisations/${orgId}`, { token: outsider.token });
check("outsider cannot read the organisation (404)", orgForeign.status === 404, `status ${orgForeign.status}`);
const orgForeignQuote = await api(`/organisations/${orgId}/quotations`, { method: "POST", token: outsider.token, body: {} });
check("outsider cannot request quotes for it", orgForeignQuote.status === 404);
const orgForeignPos = await api(`/organisations/${orgId}/purchase-orders`, { token: outsider.token });
check("outsider cannot list its purchase orders", orgForeignPos.status === 404);
const orgPut = await api(`/organisations/${orgId}`, { method: "PUT", token: owner.token, body: { city: "Chennai", verified: true, verificationStatus: "VERIFIED", status: "X" } });
check("organisation update ignores verification fields",
  orgPut.status === 200 && orgPut.json.data?.city === "Chennai" && orgPut.json.data?.verified === false && orgPut.json.data?.verificationStatus === "NONE");
const outsiderOrgs = await api("/organisations", { token: outsider.token });
check("outsider's organisation list excludes it", !(outsiderOrgs.json.data ?? []).some((o) => o.id === orgId));

// ── orders, tracking, admin ─────────────────────────────────────────────────
const cartAdd = await api("/cart/items", {
  method: "POST",
  token: owner.token,
  body: { productId: "pro-cricket-jersey-navy", productSlug: "pro-cricket-jersey-navy", name: "x", colour: "Navy", size: "M", quantity: 1, unitPrice: 1 },
});
const order = await api("/orders", {
  method: "POST",
  token: owner.token,
  body: {
    items: [{ name: "x", quantity: 1, unitPrice: 1 }],
    shippingAddress: { fullName: "Owner Tester", line1: "1 Test Street", city: "Chennai", state: "TN", pincode: "600001", phone: "9876543210" },
    contactEmail: owner.email,
    contactPhone: "9876543210",
    paymentMethod: "razorpay",
  },
});
const orderId = order.json.data?.id;
const orderNumber = order.json.data?.orderNumber;
check("owner places an order", cartAdd.status === 201 && order.status === 201 && orderId, `cart ${cartAdd.status} order ${order.status}`);
check("order has a status history", Array.isArray(order.json.data?.statusHistory) && order.json.data.statusHistory[0]?.status === "PENDING");
const foreignOrder = await api(`/orders/${orderId}`, { token: outsider.token });
check("outsider cannot read the order (404)", foreignOrder.status === 404, `status ${foreignOrder.status}`);
const selfStatus = await api(`/orders/${orderId}/status`, { method: "POST", token: owner.token, body: { status: "DELIVERED" } });
check("customer cannot change order status (403)", selfStatus.status === 403);
const unpaidStep = await api(`/orders/${orderId}/status`, { method: "POST", token: admin.accessToken, body: { status: "DISPATCHED" } });
check("staff cannot fulfil an unpaid order", unpaidStep.status === 400, `status ${unpaidStep.status}`);

const trackWrong = await api(`/tracking?orderNumber=${encodeURIComponent(orderNumber)}&email=wrong@example.test`);
check("tracking with the wrong email is 404", trackWrong.status === 404);
const track = await api(`/tracking?orderNumber=${encodeURIComponent(orderNumber)}&email=${encodeURIComponent(owner.email)}`);
check("tracking with number + email works and hides the address",
  track.status === 200 && track.json.data?.status === "PENDING" && !JSON.stringify(track.json).includes("Test Street"));

const custAdmin = await api("/admin/overview", { token: owner.token });
check("customer cannot open the admin API (403)", custAdmin.status === 403);
const anonAdmin = await api("/admin/overview");
check("anonymous admin call is 401", anonAdmin.status === 401);
const overview = await api("/admin/overview", { token: admin.accessToken });
check("admin overview computed from stored data", overview.status === 200 && typeof overview.json.data?.orders?.orders === "number" && overview.json.data.orders.orders >= 1);
const adminOrders = await api(`/admin/orders?q=${encodeURIComponent(orderNumber)}`, { token: admin.accessToken });
check("admin finds the order", adminOrders.status === 200 && adminOrders.json.data?.[0]?.id === orderId);
const customers = await api("/admin/customers", { token: admin.accessToken });
const listed = (customers.json.data ?? []).find((u) => u.id === owner.id);
check("admin customer list has no secrets", listed && !("passwordHash" in listed) && !("refreshTokens" in listed));
const custRole = await api(`/admin/users/${owner.id}/role`, { method: "PUT", token: owner.token, body: { role: "SUPER_ADMIN" } });
check("customer cannot promote themself", custRole.status === 403);

// inventory: hide a product, then the cart refuses it
const hide = await api("/admin/products/training-tee-grey/inventory", { method: "PUT", token: admin.accessToken, body: { active: false } });
if (hide.status === 200) {
  const hiddenAdd = await api("/cart/items", { method: "POST", token: outsider.token, body: { productId: "training-tee-grey", productSlug: "training-tee-grey", colour: "Grey", size: "M", quantity: 1 } });
  check("hidden product cannot be added to a cart", hiddenAdd.status === 400, `status ${hiddenAdd.status}`);
  await api("/admin/products/training-tee-grey/inventory", { method: "PUT", token: admin.accessToken, body: { active: true } });
} else {
  const any = await api("/admin/products", { token: admin.accessToken });
  check("admin product list", any.status === 200, `hide status ${hide.status}`);
}
const custInv = await api("/admin/products/pro-cricket-jersey-navy/inventory", { method: "PUT", token: owner.token, body: { active: false } });
check("customer cannot change inventory", custInv.status === 403);

// ── contact & newsletter ────────────────────────────────────────────────────
const badContact = await api("/contact", { method: "POST", body: { name: "A", email: "nope", message: "short" } });
check("contact form validates input", badContact.status === 400);
const contact = await api("/contact", { method: "POST", body: { kind: "CONTACT", name: "Perm Tester", email: owner.email, message: `Permission suite message ${stamp}` } });
check("contact enquiry is stored", contact.status === 201 && contact.json.data?.id?.startsWith("enq_"));
const enquiries = await api("/admin/enquiries", { token: admin.accessToken });
check("admin sees the enquiry", (enquiries.json.data ?? []).some((e) => e.message.includes(stamp)));
const custEnq = await api("/admin/enquiries", { token: owner.token });
check("customer cannot read enquiries", custEnq.status === 403);
const sub = await api("/newsletter/subscribe", { method: "POST", body: { email: `news-${stamp}@example.test` } });
const subAgain = await api("/newsletter/subscribe", { method: "POST", body: { email: `news-${stamp}@example.test` } });
check("newsletter subscribe is idempotent", sub.status === 200 && subAgain.status === 200);
const subs = await api("/admin/subscribers", { token: admin.accessToken });
const subRow = (subs.json.data ?? []).find((s) => s.email === `news-${stamp}@example.test`);
check("subscriber stored without exposing the unsubscribe token", subRow && !("unsubscribeToken" in subRow));

// ── rate limiting ───────────────────────────────────────────────────────────
let limited = 0;
for (let i = 0; i < 7; i++) {
  const r = await api("/contact", { method: "POST", body: { name: "Flood", email: "flood@example.test", message: "flooding the contact form" } });
  if (r.status === 429) limited++;
}
check("contact form is rate limited per client", limited > 0, `${limited} of 7 refused`);

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
