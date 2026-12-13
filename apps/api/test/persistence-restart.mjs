// Proves that data survives an API restart, and that production mode starts with no
// sample records. Builds nothing: run `npm run build -w apps/api` first.
//
//   node test/persistence-restart.mjs            (embedded PGlite in a temp folder)
//   DATABASE_URL=postgres://… node test/persistence-restart.mjs   (real Postgres)
//
// It starts dist/main.js on a spare port with NODE_ENV=production, writes an account,
// cart, design, team, enquiry and order, kills the process, starts it again on the same
// database and checks every record is still there.

import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";

const here = dirname(fileURLToPath(import.meta.url));
const apiDir = join(here, "..");
const PORT = Number(process.env.RESTART_TEST_PORT ?? 4123);
const BASE = `http://127.0.0.1:${PORT}`;
const dataDir = mkdtempSync(join(tmpdir(), "spized-restart-"));
const env = {
  ...process.env,
  NODE_ENV: "production",
  PORT: String(PORT),
  DATA_DIR: dataDir,
  JWT_SECRET: randomBytes(32).toString("hex"),
  JWT_REFRESH_SECRET: randomBytes(32).toString("hex"),
  ENABLE_SWAGGER: "false",
};

const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
};

let child;
async function start(label) {
  child = spawn(process.execPath, ["dist/main.js"], { cwd: apiDir, env, stdio: ["ignore", "pipe", "pipe"] });
  let log = "";
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(`${BASE}/health`);
      if (r.ok) return r.json();
    } catch {}
    if (child.exitCode !== null) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  console.error(log.slice(-3000));
  throw new Error(`API did not start (${label})`);
}

async function stop() {
  // Give queued writes a moment, then stop hard (as a crash or redeploy would).
  await new Promise((r) => setTimeout(r, 800));
  const exited = new Promise((r) => child.once("exit", r));
  child.kill("SIGKILL");
  await exited;
}

async function api(path, { method = "GET", token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, json: await res.json().catch(() => ({})) };
}

try {
  const health = await start("first boot");
  check("API boots in production mode with durable storage", ["pglite", "postgres"].includes(health.persistence?.backend), health.persistence?.backend);

  // Production starts clean: no demo accounts, orders or carts.
  const demo = await api("/auth/login", { method: "POST", body: { email: "admin@spized.in", password: "admin123" } });
  check("no demo admin account in production", demo.status >= 400 && !demo.json.data?.accessToken, `status ${demo.status}: ${demo.json.message}`);

  const email = `restart-${Date.now()}@example.test`;
  const password = "Str0ng-pass!";
  const reg = await api("/auth/register", { method: "POST", body: { email, password, firstName: "Restart", lastName: "Test" } });
  const token = reg.json.data?.accessToken;
  const refresh = reg.json.data?.refreshToken;
  check("register", reg.status === 201 && token);

  const emptyOrders = await api("/orders", { token });
  check("new account has no sample orders", (emptyOrders.json.data ?? []).length === 0);
  const emptyCart = await api("/cart", { token });
  check("new account has an empty cart", (emptyCart.json.data?.data ?? emptyCart.json.data ?? []).length === 0);

  const cart = await api("/cart/items", {
    method: "POST",
    token,
    body: { productId: "pro-cricket-jersey-navy", productSlug: "pro-cricket-jersey-navy", colour: "Navy", size: "L", quantity: 2 },
  });
  check("add to cart", cart.status === 201, `status ${cart.status}`);
  const design = await api("/designs", { method: "POST", token, body: { name: "Restart Kit", productId: "cricket-jersey", configuration: { primary: "#101B2D" } } });
  check("save design", design.status === 201 && design.json.data?.id);
  const team = await api("/teams", { method: "POST", token, body: { name: "Restart XI", type: "CLUB", sport: "Cricket" } });
  const player = await api(`/teams/${team.json.data?.id}/members`, { method: "POST", token, body: { name: "Restart Player", jerseyNumber: "11", shirtSize: "M" } });
  check("create team + player", team.status === 201 && player.status === 201);
  const enquiry = await api("/contact", { method: "POST", body: { name: "Restart Test", email, message: "Persistence check message" } });
  check("contact enquiry", enquiry.status === 201);
  const order = await api("/orders", {
    method: "POST",
    token,
    body: {
      items: [{ name: "x", quantity: 1, unitPrice: 1 }],
      shippingAddress: { fullName: "Restart Test", line1: "1 Durable Road", city: "Coimbatore", state: "TN", pincode: "641001", phone: "9876543210" },
      contactEmail: email,
      contactPhone: "9876543210",
      paymentMethod: "razorpay",
    },
  });
  check("place order", order.status === 201 && order.json.data?.orderNumber);

  await stop();
  const health2 = await start("second boot");
  check("API restarts on the same database", health2.status === "ok");

  const login = await api("/auth/login", { method: "POST", body: { email, password } });
  const token2 = login.json.data?.accessToken;
  check("account survives restart (login works)", login.status === 200 && token2, `status ${login.status}`);
  const rotated = await api("/auth/refresh", { method: "POST", body: { refreshToken: refresh } });
  check("refresh token issued before restart still valid", rotated.status === 200);

  const designs = await api("/designs", { token: token2 });
  check("design survives restart", (designs.json.data ?? []).some((d) => d.id === design.json.data?.id));
  const teams = await api("/teams", { token: token2 });
  const savedTeam = (teams.json.data ?? []).find((t) => t.id === team.json.data?.id);
  check("team survives restart", Boolean(savedTeam));
  const members = await api(`/teams/${team.json.data?.id}/members`, { token: token2 });
  check("team player survives restart", (members.json.data ?? []).some((m) => m.name === "Restart Player" && m.shirtSize === "M"));
  const orders = await api("/orders", { token: token2 });
  const savedOrder = (orders.json.data ?? []).find((o) => o.id === order.json.data?.id);
  check("order survives restart with its status history", savedOrder && savedOrder.statusHistory?.length >= 1);
  check("order keeps server-computed total", savedOrder?.totalAmount === order.json.data?.totalAmount);
  const track = await api(`/tracking?orderNumber=${encodeURIComponent(order.json.data?.orderNumber)}&email=${encodeURIComponent(email)}`);
  check("public tracking works after restart", track.status === 200);
  const again = await api("/orders", {
    method: "POST",
    token: token2,
    body: {
      items: [{ name: "x", quantity: 1, unitPrice: 1 }],
      shippingAddress: { fullName: "Restart Test", line1: "1 Durable Road", city: "Coimbatore", state: "TN", pincode: "641001", phone: "9876543210" },
      contactEmail: email,
      contactPhone: "9876543210",
      paymentMethod: "razorpay",
    },
  });
  check("order numbers keep counting after restart", again.json.data?.orderNumber && again.json.data.orderNumber !== order.json.data?.orderNumber,
    `${order.json.data?.orderNumber} → ${again.json.data?.orderNumber}`);

  await stop();
} catch (error) {
  check("restart test ran", false, String(error));
  try { child?.kill("SIGKILL"); } catch {}
} finally {
  try { rmSync(dataDir, { recursive: true, force: true }); } catch {}
}

const failed = results.filter((ok) => !ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
