"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Package,
  Clock,
  CheckCircle,
  Truck,
  XCircle,
  Calendar,
  MapPin,
  ArrowRight,
} from "lucide-react";
import { Alert, Badge, Button, Card, EmptyState, Skeleton, cn } from "@/lib/ui";
import { useAuth } from "@/lib/auth-context";
import {
  fetchOrders,
  fetchOrderInventory,
  type ApiOrder,
  type ApiOrderStatus,
  type ApiInventoryStatus,
  type ApiQualityStatus,
  type ApiSchedulingState,
} from "@/lib/api-client";

const STATUS_LABEL: Record<ApiOrderStatus, string> = {
  PENDING: "Pending",
  PAID: "Paid",
  DESIGN_VALIDATION: "Design validation",
  DESIGN_APPROVED: "Design approved",
  PRODUCTION_STARTED: "In production",
  QUALITY_CHECK: "Quality check",
  PACKED: "Packed",
  DISPATCHED: "Dispatched",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

const STATUS_TIER: Record<ApiOrderStatus, "success" | "warning" | "info" | "navy" | "grey" | "outline"> = {
  PAID: "success",
  DESIGN_VALIDATION: "warning",
  DESIGN_APPROVED: "info",
  PRODUCTION_STARTED: "info",
  QUALITY_CHECK: "warning",
  PACKED: "info",
  DISPATCHED: "info",
  DELIVERED: "success",
  CANCELLED: "grey",
  REFUNDED: "grey",
  PENDING: "navy",
};

const INVENTORY_LABEL: Record<ApiInventoryStatus, string> = {
  IN_STOCK: "In stock",
  LOW_STOCK: "Low stock",
  OUT_OF_STOCK: "Out of stock",
  PREORDER: "Pre-order",
  TAILORING_REQUIRED: "Tailoring required",
  UNKNOWN: "Unknown",
};

const QUALITY_LABEL: Record<ApiQualityStatus, string> = {
  NOT_YET_CHECKED: "Not yet checked",
  PENDING: "Check pending",
  PASSED: "Checked — passed",
  FAILED: "Checked — failed",
};

const SCHEDULE_LABEL: Record<ApiSchedulingState, string> = {
  NOT_SCHEDULED: "Not scheduled",
  SCHEDULED: "Scheduled",
  RESCHEDULED: "Rescheduled",
  FULFILLED: "Fulfilled",
};

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function variantFor(status: ApiOrderStatus) {
  return STATUS_TIER[status] as "grey" | "lime" | "navy" | "outline" | undefined;
}

function formatDateTime(iso: string) {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function OrdersPage() {
  const { token } = useAuth();
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [inventoryMap, setInventoryMap] = useState<
    Map<string, { inventoryStatus: ApiInventoryStatus; qualityStatus: ApiQualityStatus; qualityNotes?: string }>
  >(new Map());
  const [invLoading, setInvLoading] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const list = await fetchOrders(token);
        if (cancelled) return;
        setOrders(list.data ?? []);
      } catch (err) {
        if (cancelled) return;
        // Show the failure: an empty list would wrongly suggest there are no orders.
        setOrders([]);
        setLoadError(err instanceof Error ? err.message : "Your orders could not be loaded.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [token]);

  // Fetch inventory + quality status for each order in parallel (stubbed; production: real stock + QC service).
  useEffect(() => {
    if (!token || orders.length === 0) return;
    const ids = orders.map((o) => o.id);
    const missing = ids.filter((id) => !inventoryMap.has(id));
    if (missing.length === 0) return;

    let cancelled = false;
    setInvLoading((prev) => new Set([...prev, ...missing]));

    (async () => {
      const updates = new Map(inventoryMap);
      for (const id of missing) {
        if (cancelled) break;
        try {
          const inv = await fetchOrderInventory(token, id);
          if (cancelled) break;
          if (inv) {
            updates.set(id, {
              inventoryStatus: inv.inventoryStatus,
              qualityStatus: inv.qualityStatus,
              qualityNotes: inv.qualityNotes,
            });
          }
        } catch {
          // Leave the stub defaults in place; the UI still renders.
        }
      }
      if (!cancelled) setInventoryMap(updates);
      setInvLoading((prev) => {
        const next = new Set(prev);
        for (const id of missing) next.delete(id);
        return next;
      });
    })();

    return () => { cancelled = true; };
  }, [orders, token, inventoryMap]);

  const inventoryFor = (order: ApiOrder) => {
    const fromApi = inventoryMap.get(order.id);
    return (
      fromApi ??
      {
        inventoryStatus: order.inventoryStatus,
        qualityStatus: order.qualityStatus,
        qualityNotes: order.qualityNotes,
      }
    );
  };

  return (
    <main className="min-h-screen bg-light-grey pb-16 pt-20">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-navy">My orders</h1>
            <p className="mt-1 text-sm text-steel">
              Track each order from production to delivery, including quality checks and scheduled delivery.
            </p>
          </div>
        </div>

        {!token ? (
          <EmptyState
            icon={<ShoppingBag size={32} />}
            title="Sign in to see your orders"
            description="Your order history is available after you sign in."
          />
        ) : loading ? (
          <div className="mt-6 space-y-3">
            {[1, 2].map((i) => (
              <Card key={i} className="p-5">
                <div className="flex items-center justify-between gap-4">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-6 w-24" />
                </div>
                <Skeleton className="mt-4 h-4 w-full" />
                <Skeleton className="mt-2 h-4 w-2/3" />
              </Card>
            ))}
          </div>
        ) : loadError ? (
          <Alert variant="error" className="mt-8">
            {loadError} Please refresh the page to try again.
          </Alert>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag size={32} />}
            title="No orders yet"
            description="When you place an order it will appear here, with quality checks and delivery scheduling."
            action={
              <Button asChild>
                <Link href="/">Shop now</Link>
              </Button>
            }
          />
        ) : (
          <div className="mt-6 space-y-3">
            {orders.map((order) => {
              const inv = inventoryFor(order);
              return (
                <Card key={order.id} className="p-5" hover>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm text-navy">{order.orderNumber}</span>
                                                  <Badge variant={variantFor(order.status)} className="text-xs">
                          {STATUS_LABEL[order.status]}
                        </Badge>
                        {order.paymentStatus === "CAPTURED" && (
                          <Badge variant={variantFor("PAID")!} className="text-[10px] font-semibold text-green-700 bg-green-50 border-green-200">
                            Paid
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-steel">
                        {formatDateTime(order.createdAt)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-navy">₹{order.totalAmount.toLocaleString("en-IN")}</p>
                      <p className="text-xs text-steel">{order.items.length} item{order.items.length !== 1 ? "s" : ""}</p>
                    </div>
                  </div>

                  {/* Inventory + quality + scheduling strip */}
                  <div className="mt-3 rounded-lg border border-grey/40 bg-grey/50 p-3 text-xs">
                    <div className="flex flex-wrap gap-x-5 gap-y-2">
                      <div className="flex items-center gap-1.5" title="Inventory status">
                        <Package
                          size={12}
                          className={
                            inv.inventoryStatus === "IN_STOCK" ||
                            inv.inventoryStatus === "TAILORING_REQUIRED"
                              ? "text-green-600"
                              : inv.inventoryStatus === "LOW_STOCK"
                                ? "text-amber-600"
                                : "text-steel"
                          }
                        />
                        <span className="text-charcoal">
                          Inventory: {INVENTORY_LABEL[inv.inventoryStatus]}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5" title="Quality check status">
                        <ClipboardCheck
                          size={12}
                          className={
                            inv.qualityStatus === "PASSED"
                              ? "text-green-600"
                              : inv.qualityStatus === "FAILED"
                                ? "text-red-600"
                                : "text-steel"
                          }
                        />
                        <span className="text-charcoal">
                          Quality: {QUALITY_LABEL[inv.qualityStatus]}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5" title="Scheduled delivery">
                        <Calendar
                          size={12}
                          className={
                            order.schedulingState === "SCHEDULED" ||
                            order.schedulingState === "RESCHEDULED"
                              ? "text-navy"
                              : "text-steel"
                          }
                        />
                        <span className="text-charcoal">
                          Delivery:{" "}
                          {order.schedulingState === "SCHEDULED" ||
                          order.schedulingState === "RESCHEDULED"
                            ? `${SCHEDULE_LABEL[order.schedulingState]} for ${order.scheduledDeliveryDate ? formatDate(order.scheduledDeliveryDate) : "—"}${order.scheduledDeliveryTimeSlot ? " (" + order.scheduledDeliveryTimeSlot + ")" : ""}`
                            : SCHEDULE_LABEL[order.schedulingState]}
                        </span>
                      </div>
                    </div>
                    {inv.qualityNotes && (
                      <p className="mt-1.5 text-charcoal bg-white rounded p-1.5 border border-grey/30">
                        QC note: {inv.qualityNotes}
                      </p>
                    )}
                  </div>

                  {/* Items */}
                  <ul className="mt-3 divide-y divide-grey/20 text-sm">
                    {order.items.map((item, idx) => (
                      <li key={idx} className="py-2 flex items-center justify-between">
                        <span className="text-charcoal">
                          {item.name}
                          {item.colour ? ` · ${item.colour}` : ""}
                          {item.size ? ` · ${item.size}` : ""}
                          {item.quantity > 1 ? ` × ${item.quantity}` : ""}
                        </span>
                        <span className="text-steel font-medium">
                          ₹{item.lineTotal.toLocaleString("en-IN")}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-1 text-xs text-steel">
                      <MapPin size={12} />
                      {order.shippingAddress.city}, {order.shippingAddress.state} · {order.shippingAddress.pincode}
                      {order.deliveredAt && ` · Delivered ${formatDate(order.deliveredAt)}`}
                      {order.cancelledAt && ` · Cancelled ${formatDate(order.cancelledAt)}`}
                    </div>
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/orders/${order.id}`} className="flex items-center gap-1">
                        View details
                        <ArrowRight size={14} />
                      </Link>
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

function ClipboardCheck({
  size,
  className,
}: {
  size: number;
  className?: string;
}) {
  return <CheckCircle size={size} className={cn(className)} />;
}
