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
import {
  AdminOverviewLive,
  AdminOrdersLive,
  AdminUsersLive,
  AdminProductsLive,
  AdminTeamsLive,
  AdminEnquiriesLive,
  AdminSettingsLive,
} from "@/components/admin/AdminLive";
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
  { label: "Overview", icon: LayoutDashboard, href: "/admin", roles: ["SUPER_ADMIN", "SALES_MANAGER", "PRODUCTION_MANAGER", "QUALITY_CONTROL", "INVENTORY_MANAGER", "CUSTOMER_SUPPORT"] },
  { label: "Orders", icon: ShoppingBag, href: "/admin/orders", roles: ["SUPER_ADMIN", "SALES_MANAGER", "PRODUCTION_MANAGER", "QUALITY_CONTROL", "INVENTORY_MANAGER", "CUSTOMER_SUPPORT"] },
  { label: "Users", icon: Users, href: "/admin/users", roles: ["SUPER_ADMIN", "SALES_MANAGER", "CUSTOMER_SUPPORT"] },
  { label: "Products", icon: Package, href: "/admin/products", roles: ["SUPER_ADMIN", "INVENTORY_MANAGER", "SALES_MANAGER", "PRODUCTION_MANAGER"] },
  { label: "Teams", icon: Shield, href: "/admin/teams", roles: ["SUPER_ADMIN", "SALES_MANAGER", "PRODUCTION_MANAGER"] },
  { label: "Organisations", icon: Layers, href: "/admin/organisations", roles: ["SUPER_ADMIN", "SALES_MANAGER"] },
  { label: "Enquiries", icon: Lifebuoy, href: "/admin/support", roles: ["SUPER_ADMIN", "SALES_MANAGER", "CUSTOMER_SUPPORT"] },
  { label: "AI Providers", icon: Sparkles, href: "/admin/ai", roles: ["SUPER_ADMIN"] },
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
          {!visibleNav.length ? (
            <div className="text-center py-16">
              <p className="text-navy font-medium">Staff only</p>
              <p className="text-steel text-sm">Sign in with a staff account to use the admin area.</p>
            </div>
          ) : !visibleNav.some((n) => n.href === activeNav) ? (
            <div className="text-center py-16">
              <p className="text-navy font-medium">Admin area</p>
              <p className="text-steel text-sm">Choose a section from the menu.</p>
            </div>
          ) : null}
          {visibleNav.some((n) => n.href === activeNav) && (
            <>
              {activeNav === "/admin" && <AdminOverviewLive onOpen={setActiveNav} />}
              {activeNav === "/admin/orders" && <AdminOrdersLive />}
              {activeNav === "/admin/users" && <AdminUsersLive />}
              {activeNav === "/admin/products" && <AdminProductsLive />}
              {activeNav === "/admin/teams" && <AdminTeamsLive />}
              {activeNav === "/admin/organisations" && <AdminOrganisations />}
              {activeNav === "/admin/support" && <AdminEnquiriesLive />}
              {activeNav === "/admin/ai" && <AiProviderAdmin />}
              {activeNav === "/admin/settings" && <AdminSettingsLive />}
            </>
          )}
        </div>
      </main>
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
