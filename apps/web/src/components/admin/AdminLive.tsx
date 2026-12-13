"use client";

// Admin sections backed by the API. Every number and row comes from stored records;
// nothing here is sample data. The API enforces each role on the server as well.

import { Fragment, useCallback, useEffect, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { Badge, Button, Card, Input, Alert, formatPrice } from "@/lib/ui";
import { useAuth } from "@/lib/auth-context";
import {
  fetchAdminOverview,
  fetchAdminOrders,
  updateAdminOrderStatus,
  fetchAdminCustomers,
  setAdminUserRole,
  fetchAdminProducts,
  setAdminInventory,
  fetchAdminEnquiries,
  updateAdminEnquiry,
  fetchAdminSubscribers,
  fetchAdminTeams,
  type ApiAdminOverview,
  type ApiAdminCustomer,
  type ApiAdminProduct,
  type ApiEnquiry,
  type ApiSubscriber,
  type ApiOrder,
  type ApiTeam,
} from "@/lib/api-client";

const ORDER_STATUSES = [
  "PENDING", "PAID", "DESIGN_VALIDATION", "DESIGN_APPROVED", "PRODUCTION_STARTED",
  "QUALITY_CHECK", "PACKED", "DISPATCHED", "DELIVERED", "CANCELLED",
];
const ROLES = [
  "CUSTOMER", "SUPER_ADMIN", "SALES_MANAGER", "DESIGN_TEAM", "PRODUCTION_MANAGER",
  "QUALITY_CONTROL", "INVENTORY_MANAGER", "CUSTOMER_SUPPORT", "ORGANISATION_ADMIN", "TEAM_MANAGER",
];
const STOCK = ["IN_STOCK", "LOW_STOCK", "OUT_OF_STOCK", "MADE_TO_ORDER"];
const ENQUIRY_STATUSES = ["NEW", "IN_PROGRESS", "RESOLVED", "SPAM"];

const human = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");
const when = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "—";

/** Loads one admin resource with loading, error and reload handled the same way everywhere. */
function useAdminData<T>(load: (token: string) => Promise<T>) {
  const { token } = useAuth();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      setData(await load(token));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load this section.");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { token, data, setData, error, setError, loading, reload };
}

function SectionHeader({ title, onReload, loading, children }: { title: string; onReload: () => void; loading: boolean; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-bold text-navy">{title}</h1>
      <div className="flex items-center gap-2">
        {children}
        <Button variant="secondary" size="sm" onClick={onReload} isLoading={loading} leftIcon={<RefreshCw size={14} />}>
          Refresh
        </Button>
      </div>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-4 py-10 text-center text-sm text-steel">{children}</p>;
}

const th = "px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-steel";
const td = "px-4 py-3 align-top";

// ── Overview ────────────────────────────────────────────────────────────────
export function AdminOverviewLive({ onOpen }: { onOpen: (href: string) => void }) {
  const { data, error, loading, reload } = useAdminData<ApiAdminOverview>(fetchAdminOverview);
  const recent = useAdminData<ApiOrder[]>((t) => fetchAdminOrders(t));
  const stats = data
    ? [
        { label: "Orders", value: String(data.orders.orders), note: `${data.orders.paidOrders} paid · ${data.orders.pendingPayment} awaiting payment`, href: "/admin/orders" },
        { label: "Revenue (paid)", value: formatPrice(data.orders.revenue), note: `${formatPrice(data.orders.revenueLast30Days)} in the last 30 days`, href: "/admin/orders" },
        { label: "Customers", value: String(data.customers), note: `${data.staff} staff account${data.staff === 1 ? "" : "s"}`, href: "/admin/users" },
        { label: "New enquiries", value: String(data.newEnquiries), note: `${data.enquiries} total · ${data.subscribers} subscribers`, href: "/admin/support" },
      ]
    : [];
  return (
    <div className="space-y-6">
      <SectionHeader title="Overview" onReload={() => { void reload(); void recent.reload(); }} loading={loading} />
      {error && <Alert variant="error">{error}</Alert>}
      {data && data.orders.testModeOrders > 0 && (
        <Alert variant="warning">
          {data.orders.testModeOrders} paid order{data.orders.testModeOrders === 1 ? " was" : "s were"} recorded in payment test mode — no money was collected for {data.orders.testModeOrders === 1 ? "it" : "them"}. Revenue includes them.
        </Alert>
      )}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <button key={s.label} onClick={() => onOpen(s.href)} className="text-left">
            <Card className="p-4 h-full transition-shadow hover:shadow-md">
              <p className="text-sm text-steel">{s.label}</p>
              <p className="mt-1 text-2xl font-bold text-navy">{s.value}</p>
              <p className="mt-2 text-xs text-steel">{s.note}</p>
            </Card>
          </button>
        ))}
        {loading && !data && <p className="text-sm text-steel">Loading…</p>}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-0 overflow-hidden">
          <h2 className="px-4 pt-4 text-base font-semibold text-navy">Latest orders</h2>
          {(recent.data ?? []).length === 0 ? (
            <Empty>{recent.loading ? "Loading…" : "No orders yet."}</Empty>
          ) : (
            <table className="mt-2 w-full text-sm">
              <tbody>
                {(recent.data ?? []).slice(0, 6).map((o) => (
                  <tr key={o.id} className="border-t border-grey/30">
                    <td className={`${td} font-mono text-xs`}>{o.orderNumber}</td>
                    <td className={td}><Badge variant="outline" className="text-[10px]">{human(o.status)}</Badge></td>
                    <td className={`${td} text-right font-semibold text-navy`}>{formatPrice(o.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
        <Card className="p-5">
          <h2 className="text-base font-semibold text-navy">Orders by status</h2>
          <div className="mt-3 space-y-2">
            {data && Object.keys(data.orders.byStatus).length === 0 && <p className="text-sm text-steel">No orders yet.</p>}
            {data &&
              Object.entries(data.orders.byStatus).map(([status, count]) => {
                const pct = Math.round((count / Math.max(1, data.orders.orders)) * 100);
                return (
                  <div key={status} className="text-sm">
                    <div className="flex justify-between"><span className="text-charcoal">{human(status)}</span><span className="text-steel">{count}</span></div>
                    <div className="mt-1 h-1.5 rounded-full bg-grey"><div className="h-1.5 rounded-full bg-navy" style={{ width: `${pct}%` }} /></div>
                  </div>
                );
              })}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ── Orders ─────────────────────────────────────────────────────────────────
export function AdminOrdersLive() {
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState("");
  const { token, data, setData, error, setError, loading, reload } = useAdminData<ApiOrder[]>((t) => fetchAdminOrders(t, applied));
  const [open, setOpen] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applied]);

  const change = async (order: ApiOrder, status: string) => {
    if (!token || status === order.status) return;
    setSaving(order.id);
    setError(null);
    try {
      const updated = await updateAdminOrderStatus(token, order.id, status);
      setData((rows) => (rows ?? []).map((r) => (r.id === order.id ? { ...r, ...updated } : r)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the order.");
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader title="Orders" onReload={reload} loading={loading}>
        <form
          onSubmit={(e) => { e.preventDefault(); setApplied(query.trim()); }}
          className="flex items-center gap-2"
        >
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Order #, email or name" aria-label="Search orders" />
          <Button type="submit" variant="secondary" size="sm" leftIcon={<Search size={14} />}>Search</Button>
        </form>
      </SectionHeader>
      {error && <Alert variant="error">{error}</Alert>}
      <Card className="p-0 overflow-x-auto">
        {(data ?? []).length === 0 ? (
          <Empty>{loading ? "Loading…" : applied ? "No orders match." : "No orders yet."}</Empty>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-grey/40">
              <tr><th className={th}>Order</th><th className={th}>Customer</th><th className={th}>Total</th><th className={th}>Payment</th><th className={th}>Status</th></tr>
            </thead>
            <tbody>
              {(data ?? []).map((o) => {
                const record = o as ApiOrder & {
                  paymentMode?: string;
                  statusHistory?: Array<{ status: string; at: string; by: string; note?: string }>;
                  shippingAddress?: { fullName?: string; city?: string; pincode?: string };
                };
                const paid = o.paymentStatus === "CAPTURED";
                return (
                  <Fragment key={o.id}>
                    <tr className="border-t border-grey/30">
                      <td className={td}>
                        <button className="font-mono text-xs text-navy underline-offset-2 hover:underline" onClick={() => setOpen(open === o.id ? null : o.id)} aria-expanded={open === o.id}>
                          {o.orderNumber}
                        </button>
                        <p className="text-xs text-steel">{when(o.createdAt)}</p>
                      </td>
                      <td className={td}>
                        <p className="text-charcoal">{record.shippingAddress?.fullName ?? "—"}</p>
                        <p className="text-xs text-steel">{o.contactEmail}</p>
                      </td>
                      <td className={`${td} font-semibold text-navy`}>{formatPrice(o.totalAmount)}</td>
                      <td className={td}>
                        <Badge variant={paid ? "lime" : "outline"} className="text-[10px]">{paid ? "Paid" : human(o.paymentStatus)}</Badge>
                        {record.paymentMode === "TEST" && <p className="mt-1 text-[10px] font-semibold text-amber-700">TEST — no money</p>}
                      </td>
                      <td className={td}>
                        <select
                          value={o.status}
                          disabled={saving === o.id}
                          onChange={(e) => void change(o, e.target.value)}
                          className="rounded-lg border border-grey/70 bg-white px-2 py-1.5 text-xs"
                          aria-label={`Status of ${o.orderNumber}`}
                        >
                          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{human(s)}</option>)}
                        </select>
                      </td>
                    </tr>
                    {open === o.id && (
                      <tr className="bg-grey/20">
                        <td colSpan={5} className="px-4 py-3">
                          <div className="grid gap-4 md:grid-cols-2 text-xs">
                            <div>
                              <p className="font-semibold text-navy">Items</p>
                              <ul className="mt-1 space-y-0.5 text-charcoal">
                                {(o.items ?? []).map((i, n) => (
                                  <li key={n}>{i.quantity} × {i.name}{i.size ? ` (${i.size})` : ""} — {formatPrice(i.lineTotal ?? i.unitPrice * i.quantity)}</li>
                                ))}
                              </ul>
                              <p className="mt-2 text-steel">Ship to {record.shippingAddress?.city ?? "—"} {record.shippingAddress?.pincode ?? ""}</p>
                            </div>
                            <div>
                              <p className="font-semibold text-navy">History</p>
                              <ol className="mt-1 space-y-0.5 text-charcoal">
                                {(record.statusHistory ?? []).map((h, n) => (
                                  <li key={n}>{when(h.at)} · {human(h.status)} · <span className="text-steel">{h.by}{h.note ? ` — ${h.note}` : ""}</span></li>
                                ))}
                              </ol>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
      <p className="text-xs text-steel">Fulfilment steps need a confirmed payment; the API refuses them otherwise. Every change is recorded in the order history.</p>
    </div>
  );
}

// ── Users ──────────────────────────────────────────────────────────────────
export function AdminUsersLive() {
  const { token, user } = useAuth();
  const { data, setData, error, setError, loading, reload } = useAdminData<ApiAdminCustomer[]>(fetchAdminCustomers);
  const [saving, setSaving] = useState<string | null>(null);
  const changeRole = async (u: ApiAdminCustomer, role: string) => {
    if (!token || role === u.role) return;
    if (!window.confirm(`Change ${u.email} to ${human(role)}? They will be signed out on every device.`)) return;
    setSaving(u.id);
    setError(null);
    try {
      const updated = await setAdminUserRole(token, u.id, role);
      setData((rows) => (rows ?? []).map((r) => (r.id === u.id ? { ...r, ...updated } : r)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change the role.");
    } finally {
      setSaving(null);
    }
  };
  return (
    <div className="space-y-6">
      <SectionHeader title="Users" onReload={reload} loading={loading} />
      {error && <Alert variant="error">{error}</Alert>}
      <Card className="p-0 overflow-x-auto">
        {(data ?? []).length === 0 ? (
          <Empty>{loading ? "Loading…" : "No accounts yet."}</Empty>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-grey/40"><tr><th className={th}>Name</th><th className={th}>Email</th><th className={th}>Orders</th><th className={th}>Spent</th><th className={th}>Role</th></tr></thead>
            <tbody>
              {(data ?? []).map((u) => (
                <tr key={u.id} className="border-t border-grey/30">
                  <td className={`${td} text-charcoal`}>{u.firstName} {u.lastName}</td>
                  <td className={`${td} text-steel`}>{u.email}</td>
                  <td className={td}>{u.orderCount}</td>
                  <td className={`${td} font-semibold text-navy`}>{formatPrice(u.totalSpent)}</td>
                  <td className={td}>
                    {user?.role === "SUPER_ADMIN" && u.id !== user.id ? (
                      <select value={u.role} disabled={saving === u.id} onChange={(e) => void changeRole(u, e.target.value)} className="rounded-lg border border-grey/70 bg-white px-2 py-1.5 text-xs" aria-label={`Role of ${u.email}`}>
                        {ROLES.map((r) => <option key={r} value={r}>{human(r)}</option>)}
                      </select>
                    ) : (
                      <Badge variant="outline" className="text-[10px]">{human(u.role)}</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

// ── Products / inventory ───────────────────────────────────────────────────
export function AdminProductsLive() {
  const { token } = useAuth();
  const { data, setData, error, setError, loading, reload } = useAdminData<ApiAdminProduct[]>(fetchAdminProducts);
  const [saving, setSaving] = useState<string | null>(null);
  const save = async (p: ApiAdminProduct, body: { stockStatus?: string; active?: boolean }) => {
    if (!token) return;
    setSaving(p.id);
    setError(null);
    try {
      const updated = await setAdminInventory(token, p.id, body);
      setData((rows) => (rows ?? []).map((r) => (r.id === p.id ? updated : r)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the product.");
    } finally {
      setSaving(null);
    }
  };
  return (
    <div className="space-y-6">
      <SectionHeader title="Products & inventory" onReload={reload} loading={loading} />
      {error && <Alert variant="error">{error}</Alert>}
      <p className="text-sm text-steel">The catalogue itself (names, prices, images) is defined in code. Stock status and visibility are stored and apply immediately: hidden or out-of-stock products cannot be added to carts.</p>
      <Card className="p-0 overflow-x-auto">
        {(data ?? []).length === 0 ? (
          <Empty>{loading ? "Loading…" : "No products."}</Empty>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-grey/40"><tr><th className={th}>Product</th><th className={th}>Price</th><th className={th}>Stock</th><th className={th}>In shop</th><th className={th}>Last change</th></tr></thead>
            <tbody>
              {(data ?? []).map((p) => (
                <tr key={p.id} className="border-t border-grey/30">
                  <td className={td}><p className="text-charcoal">{p.name}</p><p className="text-xs text-steel">{p.category}</p></td>
                  <td className={`${td} font-semibold text-navy`}>{formatPrice(p.basePrice)}</td>
                  <td className={td}>
                    <select value={p.stockStatus} disabled={saving === p.id} onChange={(e) => void save(p, { stockStatus: e.target.value })} className="rounded-lg border border-grey/70 bg-white px-2 py-1.5 text-xs" aria-label={`Stock status of ${p.name}`}>
                      {STOCK.map((s) => <option key={s} value={s}>{human(s)}</option>)}
                    </select>
                  </td>
                  <td className={td}>
                    <label className="inline-flex items-center gap-2 text-xs">
                      <input type="checkbox" checked={p.active} disabled={saving === p.id} onChange={(e) => void save(p, { active: e.target.checked })} />
                      {p.active ? "Visible" : "Hidden"}
                    </label>
                  </td>
                  <td className={`${td} text-xs text-steel`}>{p.updatedBy ? `${when(p.updatedAt)} · ${p.updatedBy}` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

// ── Enquiries (support) ────────────────────────────────────────────────────
export function AdminEnquiriesLive() {
  const { token } = useAuth();
  const { data, setData, error, setError, loading, reload } = useAdminData<ApiEnquiry[]>(fetchAdminEnquiries);
  const subs = useAdminData<ApiSubscriber[]>(fetchAdminSubscribers);
  const setStatus = async (e: ApiEnquiry, status: string) => {
    if (!token) return;
    setError(null);
    try {
      const updated = await updateAdminEnquiry(token, e.id, { status });
      setData((rows) => (rows ?? []).map((r) => (r.id === e.id ? updated : r)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the enquiry.");
    }
  };
  const exportSubscribers = () => {
    const rows = (subs.data ?? []).filter((s) => s.status === "SUBSCRIBED");
    const csv = ["email,subscribed_at,source", ...rows.map((s) => `${s.email},${s.subscribedAt},${s.source ?? ""}`)].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "spized-subscribers.csv";
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="space-y-6">
      <SectionHeader title="Enquiries" onReload={() => { void reload(); void subs.reload(); }} loading={loading} />
      {error && <Alert variant="error">{error}</Alert>}
      <p className="text-sm text-steel">Messages from the contact, careers and bulk forms. No email notifications are sent yet (no mail provider configured) — check here.</p>
      <div className="space-y-3">
        {(data ?? []).length === 0 && <Card><Empty>{loading ? "Loading…" : "No enquiries yet."}</Empty></Card>}
        {(data ?? []).map((e) => (
          <Card key={e.id} className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-navy">
                  {e.subject ?? human(e.kind)} <Badge variant="outline" className="ml-1 text-[10px]">{human(e.kind)}</Badge>
                </p>
                <p className="text-xs text-steel">
                  {e.name} · <a className="underline" href={`mailto:${e.email}`}>{e.email}</a>{e.phone ? ` · ${e.phone}` : ""} · {when(e.createdAt)}
                </p>
              </div>
              <select value={e.status} onChange={(ev) => void setStatus(e, ev.target.value)} className="rounded-lg border border-grey/70 bg-white px-2 py-1.5 text-xs" aria-label="Enquiry status">
                {ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{human(s)}</option>)}
              </select>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm text-charcoal">{e.message}</p>
            {e.handledBy && <p className="mt-2 text-[11px] text-steel">Last handled by {e.handledBy}</p>}
          </Card>
        ))}
      </div>

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-navy">
            Newsletter subscribers ({(subs.data ?? []).filter((s) => s.status === "SUBSCRIBED").length})
          </h2>
          <Button variant="secondary" size="sm" onClick={exportSubscribers} disabled={!(subs.data ?? []).length}>Export CSV</Button>
        </div>
        {subs.error && <Alert variant="error" className="mt-2">{subs.error}</Alert>}
        <ul className="mt-3 max-h-60 space-y-1 overflow-y-auto text-sm">
          {(subs.data ?? []).map((s) => (
            <li key={s.email} className="flex justify-between gap-3"><span className="text-charcoal">{s.email}</span><span className="text-xs text-steel">{human(s.status)} · {when(s.subscribedAt)}</span></li>
          ))}
          {(subs.data ?? []).length === 0 && <li className="text-steel">No subscribers yet.</li>}
        </ul>
      </Card>
    </div>
  );
}

// ── Teams ──────────────────────────────────────────────────────────────────
export function AdminTeamsLive() {
  const { data, error, loading, reload } = useAdminData<Array<ApiTeam & { memberCount: number }>>(fetchAdminTeams);
  return (
    <div className="space-y-6">
      <SectionHeader title="Teams" onReload={reload} loading={loading} />
      {error && <Alert variant="error">{error}</Alert>}
      <Card className="p-0 overflow-x-auto">
        {(data ?? []).length === 0 ? (
          <Empty>{loading ? "Loading…" : "No teams yet."}</Empty>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-grey/40"><tr><th className={th}>Team</th><th className={th}>Type</th><th className={th}>Players</th><th className={th}>Status</th><th className={th}>Updated</th></tr></thead>
            <tbody>
              {(data ?? []).map((t) => (
                <tr key={t.id} className="border-t border-grey/30">
                  <td className={td}><p className="text-charcoal">{t.name}</p><p className="text-xs text-steel">{t.sport ?? ""}</p></td>
                  <td className={`${td} text-steel`}>{human(t.type)}</td>
                  <td className={td}>{t.memberCount}</td>
                  <td className={td}><Badge variant={t.status === "ACTIVE" ? "lime" : "grey"} className="text-[10px]">{human(t.status)}</Badge></td>
                  <td className={`${td} text-xs text-steel`}>{when(t.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

// ── Settings: read-only integration status ─────────────────────────────────
export function AdminSettingsLive() {
  const { data, error, loading, reload } = useAdminData<ApiAdminOverview>(fetchAdminOverview);
  const payments = data?.payments;
  const paymentLabel = !payments
    ? "—"
    : payments.mode === "live"
      ? "Razorpay connected"
      : payments.mode === "test"
        ? "TEST MODE — no money is collected"
        : "Not configured — checkout is disabled";
  return (
    <div className="space-y-6">
      <SectionHeader title="Settings" onReload={reload} loading={loading} />
      {error && <Alert variant="error">{error}</Alert>}
      <Card className="p-5 space-y-3">
        <h2 className="text-base font-semibold text-navy">Integration status</h2>
        <p className="text-xs text-steel">Configured with server environment variables (see .env.example). Values are never shown here.</p>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-4"><dt className="text-charcoal">Payments</dt><dd className="text-right text-steel">{paymentLabel}</dd></div>
          <div className="flex justify-between gap-4">
            <dt className="text-charcoal">Coupon codes</dt>
            <dd className="text-right text-steel">{data ? (data.coupons.length ? data.coupons.map((c) => `${c.code} (${c.percent}%)`).join(", ") : "None (COUPON_CODES)") : "—"}</dd>
          </div>
          <div className="flex justify-between gap-4"><dt className="text-charcoal">AI design</dt><dd className="text-right text-steel">Admin → AI Providers</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-charcoal">Email notifications</dt><dd className="text-right text-steel">Not configured — enquiries are only stored</dd></div>
        </dl>
        <p className="text-[11px] text-steel">Snapshot {when(data?.generatedAt)}</p>
      </Card>
    </div>
  );
}
