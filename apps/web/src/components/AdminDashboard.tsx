"use client";

import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  Package,
  Tag,
  ShoppingBag,
  FileText,
  AlertTriangle,
  BarChart3,
  Settings,
  Shield,
  Layers,
  CreditCard,
  Clock,
  Download,
  ChevronRight,
  Plus,
  Eye,
  Check,
  X,
  Sparkles,
} from "lucide-react";
import { Button, Badge, Card, Table, Input, Alert, formatPrice, cn } from "@/lib/ui";
import { AiProviderAdmin } from "@/components/admin/AiProviderAdmin";
import { useAuth } from "@/lib/auth-context";
import {
  fetchAdminQuotations,
  fetchAdminPurchaseOrders,
  updateQuotationStatus,
  updatePurchaseOrderStatus,
  downloadPurchaseOrderDocument,
} from "@/lib/api-client";
import type { ApiQuotation, ApiPurchaseOrder } from "@/lib/api-client";

interface AdminNavItem {
  label: string;
  icon: React.ElementType;
  href: string;
  roles: string[];
  badge?: number;
}

const ADMIN_NAV: AdminNavItem[] = [
  { label: "Overview", icon: LayoutDashboard, href: "/admin", roles: ["SUPER_ADMIN", "SALES_MANAGER", "DESIGN_TEAM", "PRODUCTION_MANAGER", "QUALITY_CONTROL", "INVENTORY_MANAGER", "CUSTOMER_SUPPORT"] },
  { label: "Users", icon: Users, href: "/admin/users", roles: ["SUPER_ADMIN"] },
  { label: "Products", icon: Package, href: "/admin/products", roles: ["SUPER_ADMIN", "INVENTORY_MANAGER"] },
  { label: "Categories", icon: Tag, href: "/admin/categories", roles: ["SUPER_ADMIN"] },
  { label: "Orders", icon: ShoppingBag, href: "/admin/orders", roles: ["SUPER_ADMIN", "SALES_MANAGER", "CUSTOMER_SUPPORT"] },
  { label: "Designs", icon: FileText, href: "/admin/designs", roles: ["SUPER_ADMIN", "DESIGN_TEAM"] },
  { label: "AI Providers", icon: Sparkles, href: "/admin/ai", roles: ["SUPER_ADMIN"] },
  { label: "Production", icon: Clock, href: "/admin/production", roles: ["SUPER_ADMIN", "PRODUCTION_MANAGER", "QUALITY_CONTROL"] },
  { label: "Organisations", icon: Layers, href: "/admin/organisations", roles: ["SUPER_ADMIN", "SALES_MANAGER"] },
  { label: "Reports", icon: BarChart3, href: "/admin/reports", roles: ["SUPER_ADMIN", "SALES_MANAGER"] },
  { label: "Support", icon: Lifebuoy, href: "/admin/support", roles: ["SUPER_ADMIN", "CUSTOMER_SUPPORT"] },
  { label: "Settings", icon: Settings, href: "/admin/settings", roles: ["SUPER_ADMIN"] },
];

function Lifebuoy({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  );
}

export function AdminDashboard() {
  const [activeNav, setActiveNav] = useState("/admin");

  // The signed-in role decides which sections are visible. The API still
  // enforces the same permissions on every protected endpoint.
  const { user } = useAuth();
  const role = user?.role ?? "CUSTOMER";
  const visibleNav = ADMIN_NAV.filter((n) => n.roles.includes(role));

  return (
    <div className="min-h-screen bg-grey/50">
      {/* Admin sidebar */}
      <aside className="fixed left-0 top-16 bottom-0 w-60 bg-white border-r border-grey/20 overflow-y-auto z-40 hidden md:block">
        <div className="p-4">
          <div className="flex items-center gap-2 text-navy font-bold text-base mb-6">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy text-lime text-sm font-black">S</span>
            Spized Admin
          </div>
          <nav className="space-y-1">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.href;
              return (
                <button
                  key={item.href}
                  onClick={() => setActiveNav(item.href)}
                  className={cn(
                    "w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive ? "bg-lime/10 text-navy" : "text-charcoal hover:bg-grey"
                  )}
                >
                  <Icon size={16} className={isActive ? "text-navy" : "text-steel"} />
                  <span className="flex-1">{item.label}</span>
                  {item.badge != null && (
                    <span className={cn("text-xs font-semibold", isActive ? "bg-navy text-white" : "bg-grey text-charcoal")}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Mobile nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-grey/20 z-40 flex overflow-x-auto">
        {visibleNav.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.href;
          return (
            <button
              key={item.href}
              onClick={() => setActiveNav(item.href)}
              className={cn(
                "flex flex-col items-center gap-0.5 px-3 py-2 text-[10px] font-medium border-r border-grey/20 transition-colors min-w-[64px]",
                isActive ? "text-navy" : "text-steel"
              )}
            >
              <Icon size={16} />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <main className="md:pl-60 pb-20">
        <div className="p-6">
          {activeNav === "/admin" && <AdminOverview />}
          {activeNav === "/admin/users" && <AdminUsers />}
          {activeNav === "/admin/products" && <AdminProducts />}
          {activeNav === "/admin/orders" && <AdminOrders />}
          {activeNav === "/admin/designs" && <AdminDesigns />}
          {activeNav === "/admin/ai" && <AiProviderAdmin />}
          {activeNav === "/admin/production" && <AdminProduction />}
          {activeNav === "/admin/organisations" && <AdminOrganisations />}
          {activeNav === "/admin/reports" && <AdminReports />}
          {activeNav === "/admin/support" && <AdminSupport />}
          {activeNav === "/admin/settings" && <AdminSettings />}
          {!visibleNav.some((n) => n.href === activeNav) && (
            <div className="text-center py-16">
              <p className="text-navy font-medium">Admin area</p>
              <p className="text-steel text-sm">Navigate using the sidebar to manage the store.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function AdminOverview() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy">Admin Overview</h1>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Orders today", value: "12", change: "+3", icon: ShoppingBag, color: "navy" },
          { label: "Pending orders", value: "4", change: "Needs review", icon: Clock, color: "amber" },
          { label: "Revenue (7d)", value: "₹ 1,28,400", change: "+11%", icon: BarChart3, color: "lime" },
          { label: "Open tickets", value: "7", change: "3 urgent", icon: Lifebuoy, color: "red" },
        ].map((stat) => (
          <Card key={stat.label} className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-steel">{stat.label}</p>
                <p className="mt-1 text-2xl font-bold text-navy">{stat.value}</p>
              </div>
              <div className={cn("flex h-10 w-10 items-center justify-center rounded-full", stat.color === "navy" ? "bg-navy/10 text-navy" : stat.color === "lime" ? "bg-lime/10 text-lime" : stat.color === "amber" ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700")}>
                <stat.icon size={20} />
              </div>
            </div>
            <p className="mt-2 text-xs text-steel">{stat.change}</p>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <h2 className="text-base font-semibold text-navy mb-3">Recent orders</h2>
          <Table.Row>
            <Table.Header>
              <span>Order #</span>
              <span>Status</span>
              <span>Total</span>
            </Table.Header>
          </Table.Row>
          {[
            { number: "SPZ-2024-000010", status: "Paid", total: 1899 },
            { number: "SPZ-2024-000011", status: "Design validation", total: 2199 },
            { number: "SPZ-2024-000012", status: "Production started", total: 28500 },
            { number: "SPZ-2024-000013", status: "Delivered", total: 599 },
          ].map((o) => (
            <Table.Row key={o.number} className="border-b border-grey/10 text-sm">
              <Table.Cell className="font-medium text-charcoal">{o.number}</Table.Cell>
              <Table.Cell>
                <Badge variant={o.status === "Delivered" ? "grey" : o.status === "Paid" ? "navy" : "outline"} className={o.status === "Delivered" ? "bg-green-100 text-green-800" : o.status === "Paid" ? "bg-navy text-white" : "bg-grey text-charcoal"}>
                  {o.status}
                </Badge>
              </Table.Cell>
              <Table.Cell className="font-semibold text-navy">{formatPrice(o.total)}</Table.Cell>
            </Table.Row>
          ))}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-navy">Quick actions</h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {[
              { label: "New product", href: "/admin/products" },
              { label: "View orders", href: "/admin/orders" },
              { label: "Review designs", href: "/admin/designs" },
              { label: "Add team", href: "/for-teams" },
            ].map((a) => (
              <Button key={a.label} variant="secondary" size="sm" className="justify-start gap-2" onClick={() => (window.location.href = a.href)}>
                <Plus size={14} />
                {a.label}
              </Button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function AdminUsers() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-navy">Users</h1>
        <Button variant="primary" size="sm" leftIcon={<Plus size={14} />}>Add user</Button>
      </div>
      <Card className="p-0 overflow-hidden">
        <Table>
          <Table.Header>
            <span>Name</span>
            <span>Email</span>
            <span>Role</span>
            <span>Status</span>
            <span>Actions</span>
          </Table.Header>
          {[
            { name: "Arjun Sharma", email: "admin@spized.in", role: "Super Admin", status: "Active" },
            { name: "Vijay Kumar", email: "vijay@sportsclub.in", role: "Customer", status: "Active" },
            { name: "Meera Rao", email: "principal@deo-school.in", role: "Organisation Admin", status: "Active" },
          ].map((u) => (
            <Table.Row key={u.email} className="border-b border-grey/10 text-sm">
              <Table.Cell className="font-medium text-charcoal">{u.name}</Table.Cell>
              <Table.Cell className="text-steel">{u.email}</Table.Cell>
              <Table.Cell><Badge variant="outline" className="text-[10px]">{u.role}</Badge></Table.Cell>
              <Table.Cell><Badge variant="lime" className="text-[10px]">{u.status}</Badge></Table.Cell>
              <Table.Cell className="flex gap-1">
                <Button variant="ghost" size="sm" className="p-1"><Eye size={14} /></Button>
                <Button variant="ghost" size="sm" className="p-1"><Settings size={14} /></Button>
              </Table.Cell>
            </Table.Row>
          ))}
        </Table>
      </Card>
    </div>
  );
}

function AdminProducts() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-navy">Products</h1>
        <Button variant="primary" size="sm" leftIcon={<Plus size={14} />}>Add product</Button>
      </div>
      <Card className="p-0 overflow-hidden">
        <Table>
          <Table.Header>
            <span>Product</span>
            <span>Category</span>
            <span>Price</span>
            <span>Customisable</span>
            <span>Status</span>
            <span>Actions</span>
          </Table.Header>
          {[
            { name: "Pro Cricket Jersey — Navy", category: "Cricket", price: 1899, custom: true, status: "Active" },
            { name: "Action Football Kit — Green", category: "Football", price: 2199, custom: true, status: "Active" },
            { name: "Street Basketball Jersey — Black", category: "Basketball", price: 1499, custom: true, status: "Active" },
          ].map((p) => (
            <Table.Row key={p.name} className="border-b border-grey/10 text-sm">
              <Table.Cell className="font-medium text-charcoal">{p.name}</Table.Cell>
              <Table.Cell className="text-steel">{p.category}</Table.Cell>
              <Table.Cell className="font-semibold text-navy">{formatPrice(p.price)}</Table.Cell>
              <Table.Cell><Badge variant={p.custom ? "lime" : "grey"} className="text-[10px]">{p.custom ? "Yes" : "No"}</Badge></Table.Cell>
              <Table.Cell><Badge variant="lime" className="text-[10px]">{p.status}</Badge></Table.Cell>
              <Table.Cell className="flex gap-1">
                <Button variant="ghost" size="sm" className="p-1"><Eye size={14} /></Button>
                <Button variant="ghost" size="sm" className="p-1"><Settings size={14} /></Button>
              </Table.Cell>
            </Table.Row>
          ))}
        </Table>
      </Card>
    </div>
  );
}

function AdminOrders() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy">Orders</h1>
      <Card className="p-0 overflow-hidden">
        <Table>
          <Table.Header>
            <span>Order #</span>
            <span>Customer</span>
            <span>Items</span>
            <span>Total</span>
            <span>Status</span>
            <span>Actions</span>
          </Table.Header>
          {[
            { number: "SPZ-2024-000001", customer: "Vijay Kumar", items: 1, total: 1899, status: "Delivered" },
            { number: "SPZ-2024-000002", customer: "Vijay Kumar", items: 1, total: 2199, status: "Dispatched" },
            { number: "SPZ-2024-000003", customer: "DEO Central School", items: 16, total: 28500, status: "Production" },
          ].map((o) => (
            <Table.Row key={o.number} className="border-b border-grey/10 text-sm">
              <Table.Cell className="font-medium text-charcoal">{o.number}</Table.Cell>
              <Table.Cell className="text-steel">{o.customer}</Table.Cell>
              <Table.Cell>{o.items}</Table.Cell>
              <Table.Cell className="font-semibold text-navy">{formatPrice(o.total)}</Table.Cell>
              <Table.Cell>
                <Badge variant={o.status === "Delivered" ? "grey" : o.status === "Production" ? "navy" : "outline"} className={o.status === "Delivered" ? "bg-green-100 text-green-800" : o.status === "Production" ? "bg-navy text-white" : "bg-grey text-charcoal"}>
                  {o.status}
                </Badge>
              </Table.Cell>
              <Table.Cell className="flex gap-1">
                <Button variant="ghost" size="sm" className="p-1"><Eye size={14} /></Button>
                <Button variant="ghost" size="sm" className="p-1"><FileText size={14} /></Button>
                <Button variant="ghost" size="sm" className="p-1"><Settings size={14} /></Button>
              </Table.Cell>
            </Table.Row>
          ))}
        </Table>
      </Card>
    </div>
  );
}

function AdminDesigns() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy">Designs</h1>
      <Card className="p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-navy">Pending design review</h2>
          <Badge variant="outline" className="bg-amber-100 text-amber-800">2</Badge>
        </div>
        <div className="space-y-2">
          {[
            { name: "Blue & Gold Cricket Jersey", user: "Vijay Kumar", status: "Pending" },
            { name: "Navy Team Kit", user: "DEO Central School", status: "Pending" },
          ].map((d) => (
            <div key={d.name} className="flex items-center justify-between rounded-xl bg-grey/5 p-3 text-sm">
              <div>
                <p className="font-medium text-charcoal">{d.name}</p>
                <p className="text-xs text-steel">{d.user}</p>
              </div>
              <div className="flex gap-1">
                <Button variant="secondary" size="sm" className="p-1.5"><Check size={14} /></Button>
                <Button variant="secondary" size="sm" className="p-1.5"><X size={14} /></Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function AdminProduction() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy">Production</h1>
      <Card className="p-0 overflow-hidden">
        <Table>
          <Table.Header>
            <span>Job #</span>
            <span>Order</span>
            <span>Items</span>
            <span>Status</span>
            <span>Assigned</span>
            <span>Actions</span>
          </Table.Header>
          {[
            { job: "PRJ-0001", order: "SPZ-2024-000003", items: 16, status: "In production", assigned: "Ramesh K." },
            { job: "PRJ-0002", order: "SPZ-2024-000002", items: 1, status: "Quality check", assigned: "Sneha P." },
          ].map((j) => (
            <Table.Row key={j.job} className="border-b border-grey/10 text-sm">
              <Table.Cell className="font-medium text-charcoal">{j.job}</Table.Cell>
              <Table.Cell className="text-steel">{j.order}</Table.Cell>
              <Table.Cell>{j.items}</Table.Cell>
              <Table.Cell><Badge variant="navy" className="text-[10px]">{j.status}</Badge></Table.Cell>
              <Table.Cell className="text-steel">{j.assigned}</Table.Cell>
              <Table.Cell className="flex gap-1">
                <Button variant="ghost" size="sm" className="p-1"><Eye size={14} /></Button>
                <Button variant="ghost" size="sm" className="p-1"><FileText size={14} /></Button>
              </Table.Cell>
            </Table.Row>
          ))}
        </Table>
      </Card>
    </div>
  );
}

const QUOTATION_STATUSES = ["SUBMITTED", "REVIEWING", "APPROVED", "REJECTED", "EXPIRED"];
const PO_STATUSES = ["SUBMITTED", "ACKNOWLEDGED", "CONFIRMED", "PRODUCTION", "COMPLETED", "CANCELLED"];

function AdminOrganisations() {
  const { token } = useAuth();
  const [quotations, setQuotations] = useState<ApiQuotation[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<ApiPurchaseOrder[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    Promise.all([fetchAdminQuotations(token), fetchAdminPurchaseOrders(token)])
      .then(([quotationRows, poRows]) => {
        setQuotations(quotationRows);
        setPurchaseOrders(poRows);
        setError(null);
      })
      .catch((err) => setError((err as Error).message || "Could not load organisation requests."));
  }, [token]);

  const changeQuotationStatus = async (id: string, status: string) => {
    if (!token) return;
    setSavingId(id);
    try {
      const updated = await updateQuotationStatus(token, id, status);
      setQuotations((rows) => rows.map((row) => (row.id === id ? updated : row)));
    } catch (err) {
      setError((err as Error).message || "Could not update the quotation status.");
    } finally {
      setSavingId(null);
    }
  };

  const downloadDocument = async (po: ApiPurchaseOrder) => {
    if (!token || !po.document) return;
    try {
      const blob = await downloadPurchaseOrderDocument(token, po.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = po.document.name;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError((err as Error).message || "Could not download the purchase order document.");
    }
  };

  const changePurchaseOrderStatus = async (id: string, status: string) => {
    if (!token) return;
    setSavingId(id);
    try {
      const updated = await updatePurchaseOrderStatus(token, id, status);
      setPurchaseOrders((rows) => rows.map((row) => (row.id === id ? updated : row)));
    } catch (err) {
      setError((err as Error).message || "Could not update the purchase order status.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy">Organisations</h1>

      {error && <Alert variant="error" title="Could not update organisation requests">{error}</Alert>}

      <Card className="p-0 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-grey/10">
          <h2 className="text-base font-semibold text-navy">Quotation requests</h2>
          <Badge variant="outline" className="text-[10px]">{quotations.length}</Badge>
        </div>
        {quotations.length === 0 ? (
          <p className="px-5 py-8 text-sm text-steel">No quotation requests yet.</p>
        ) : (
          <Table>
            <Table.Header>
              <span>Reference</span>
              <span>Organisation</span>
              <span>Contact</span>
              <span>Items</span>
              <span>Status</span>
              <span>Manage</span>
            </Table.Header>
            {quotations.map((q) => (
              <Table.Row key={q.id} className="border-b border-grey/10 text-sm">
                <Table.Cell className="font-medium text-charcoal">{q.referenceNumber}</Table.Cell>
                <Table.Cell className="text-steel">{q.companyName}</Table.Cell>
                <Table.Cell className="text-steel">{q.contactEmail}</Table.Cell>
                <Table.Cell>{q.items}</Table.Cell>
                <Table.Cell><Badge variant="outline" className="text-[10px]">{q.status}</Badge></Table.Cell>
                <Table.Cell>
                  <select
                    aria-label={`Status for ${q.referenceNumber}`}
                    value={q.status}
                    disabled={savingId === q.id}
                    onChange={(e) => changeQuotationStatus(q.id, e.target.value)}
                    className="rounded-lg border border-grey/60 bg-white px-2 py-1 text-xs text-charcoal"
                  >
                    {QUOTATION_STATUSES.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table>
        )}
      </Card>

      <Card className="p-0 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-grey/10">
          <h2 className="text-base font-semibold text-navy">Purchase orders</h2>
          <Badge variant="outline" className="text-[10px]">{purchaseOrders.length}</Badge>
        </div>
        {purchaseOrders.length === 0 ? (
          <p className="px-5 py-8 text-sm text-steel">No purchase orders yet.</p>
        ) : (
          <Table>
            <Table.Header>
              <span>Reference</span>
              <span>PO number</span>
              <span>Organisation</span>
              <span>Items</span>
              <span>Document</span>
              <span>Status</span>
              <span>Manage</span>
            </Table.Header>
            {purchaseOrders.map((po) => (
              <Table.Row key={po.id} className="border-b border-grey/10 text-sm">
                <Table.Cell className="font-medium text-charcoal">{po.referenceNumber}</Table.Cell>
                <Table.Cell className="text-steel">{po.poNumber}</Table.Cell>
                <Table.Cell className="text-steel">{po.companyName}</Table.Cell>
                <Table.Cell>{po.items}</Table.Cell>
                <Table.Cell className="text-steel">
                  {po.document ? (
                    <button onClick={() => downloadDocument(po)} className="text-navy underline hover:text-navy/80">
                      {po.document.name}
                    </button>
                  ) : (
                    "—"
                  )}
                </Table.Cell>
                <Table.Cell><Badge variant="outline" className="text-[10px]">{po.status}</Badge></Table.Cell>
                <Table.Cell>
                  <select
                    aria-label={`Status for ${po.referenceNumber}`}
                    value={po.status}
                    disabled={savingId === po.id}
                    onChange={(e) => changePurchaseOrderStatus(po.id, e.target.value)}
                    className="rounded-lg border border-grey/60 bg-white px-2 py-1 text-xs text-charcoal"
                  >
                    {PO_STATUSES.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table>
        )}
      </Card>
    </div>
  );
}

function AdminReports() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy">Reports</h1>
      <div className="grid sm:grid-cols-2 gap-4">
        {[
          { label: "Sales report", desc: "Revenue, orders, and top products" },
          { label: "Design team report", desc: "Submissions, approvals, revisions" },
          { label: "Production report", desc: "Batches, status, turnaround" },
          { label: "Customer report", desc: "New customers, repeat rate" },
        ].map((r) => (
          <Card key={r.label} className="p-4">
            <h3 className="font-semibold text-navy text-sm">{r.label}</h3>
            <p className="text-xs text-steel mt-1">{r.desc}</p>
            <Button variant="secondary" size="sm" className="mt-3">View report</Button>
          </Card>
        ))}
      </div>
    </div>
  );
}

function AdminSupport() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy">Support</h1>
      <Card className="p-0 overflow-hidden">
        <Table>
          <Table.Header>
            <span>Ticket</span>
            <span>Customer</span>
            <span>Subject</span>
            <span>Priority</span>
            <span>Status</span>
            <span>Actions</span>
          </Table.Header>
          {[
            { id: "T-1001", customer: "Vijay Kumar", subject: "Delivery unavailability", priority: "Normal", status: "Open" },
            { id: "T-1002", customer: "DEO Central School", subject: "Bulk order enquiry", priority: "High", status: "In progress" },
          ].map((t) => (
            <Table.Row key={t.id} className="border-b border-grey/10 text-sm">
              <Table.Cell className="font-medium text-charcoal">{t.id}</Table.Cell>
              <Table.Cell className="text-steel">{t.customer}</Table.Cell>
              <Table.Cell className="text-charcoal">{t.subject}</Table.Cell>
              <Table.Cell><Badge variant={t.priority === "High" ? "lime" : "grey"} className="text-[10px]">{t.priority}</Badge></Table.Cell>
              <Table.Cell><Badge variant="outline" className="text-[10px]">{t.status}</Badge></Table.Cell>
              <Table.Cell className="flex gap-1">
                <Button variant="ghost" size="sm" className="p-1"><Eye size={14} /></Button>
                <Button variant="ghost" size="sm" className="p-1"><FileText size={14} /></Button>
              </Table.Cell>
            </Table.Row>
          ))}
        </Table>
      </Card>
    </div>
  );
}

function AdminSettings() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy">Settings</h1>
      <Card className="p-5 space-y-4">
        <h2 className="text-base font-semibold text-navy">Business rules (configure before production)</h2>
        <p className="text-xs text-steel">These values are configurable. Do not invent GST rates, shipping promises, or legal policies.</p>
        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="text-steel">GST rate (%)</label>
            <Input defaultValue="0" className="mt-1" />
            <p className="text-[10px] text-steel mt-0.5">Set with approved rate before production.</p>
          </div>
          <div>
            <label className="text-steel">Flat shipping (₹)</label>
            <Input defaultValue="0" className="mt-1" />
          </div>
          <div>
            <label className="text-steel">Free shipping threshold (₹)</label>
            <Input defaultValue="0" className="mt-1" />
          </div>
          <div>
            <label className="text-steel">Return window (days)</label>
            <Input defaultValue="0" className="mt-1" />
          </div>
        </div>
        <Button variant="primary" size="sm">Save settings</Button>
      </Card>
      <Card className="p-5 space-y-3">
        <h2 className="text-base font-semibold text-navy">Integration status</h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-charcoal">Database</span><span className="text-steel">PostgreSQL · Prisma</span></div>
          <div className="flex justify-between"><span className="text-charcoal">Storage</span><span className="text-steel">S3-compatible (config required)</span></div>
          <div className="flex justify-between"><span className="text-charcoal">Payments</span><span className="text-steel">Razorpay / Cashfree (config required)</span></div>
          <div className="flex justify-between"><span className="text-charcoal">AI design</span><span className="text-steel">Provider gateway · Admin → AI Providers</span></div>
          <div className="flex justify-between"><span className="text-charcoal">Voice</span><span className="text-steel">VOICE_STT / TTS keys required</span></div>
          <div className="flex justify-between"><span className="text-charcoal">3D models</span><span className="text-steel">THREED_ASSET_BASE_URL (placeholder active)</span></div>
        </div>
      </Card>
    </div>
  );
}
