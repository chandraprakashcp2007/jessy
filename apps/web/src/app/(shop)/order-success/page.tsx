"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle,
  Truck,
  ClipboardCheck,
  Calendar,
  Package,
  MapPin,
  Clock,
  ChevronRight,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { Button, Card, Badge, cn } from "@/lib/ui";
import { useAuth } from "@/lib/auth-context";
import {
  fetchOrder,
  scheduleOrderDelivery,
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
  NOT_SCHEDULED: "Delivery not scheduled",
  SCHEDULED: "Delivery scheduled",
  RESCHEDULED: "Delivery rescheduled",
  FULFILLED: "Scheduled date reached",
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

export const dynamic = "force-dynamic";

const SuspenseFallback = () => (
  <main className="bg-navy min-h-screen text-white">
    <div className="mx-auto max-w-2xl px-4 py-24 sm:px-6">
      <div className="flex animate-pulse items-center justify-center rounded-2xl bg-white/10 p-8 text-center">
        <RefreshCw size={24} className="mx-auto text-lime" />
        <p className="mt-3 text-sm text-white/70">Loading your order…</p>
      </div>
    </div>
  </main>
);

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<SuspenseFallback />}>
      <OrderSuccessPageInner />
    </Suspense>
  );
}

function OrderSuccessPageInner() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order");
  const { token } = useAuth();
  const [order, setOrder] = useState<ApiOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scheduling, setScheduling] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [scheduleNotice, setScheduleNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId || !token) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const o = await fetchOrder(token, orderId);
        if (cancelled) return;
        setOrder(o);
      } catch (err) {
        if (cancelled) return;
        setError((err as Error).message || "Order could not be loaded.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [orderId, token]);

  const scheduleDelivery = async (date: string, slot?: string) => {
    if (!order || !token) return;
    setScheduling(true);
    setScheduleError(null);
    setScheduleNotice(null);
    try {
      const result = await scheduleOrderDelivery(token, order.id, { deliveryDate: date, timeSlot: slot });
      if (result.success) {
        setOrder(result.data);
        setScheduleNotice("Delivery scheduled. We will confirm the date with you before dispatch.");
      }
    } catch (err) {
      setScheduleError((err as Error).message || "Could not schedule delivery.");
    } finally {
      setScheduling(false);
    }
  };

  if (loading) {
    return (
      <main className="bg-navy min-h-screen text-white">
        <div className="mx-auto max-w-2xl px-4 py-24 sm:px-6">
          <div className="flex animate-pulse items-center justify-center rounded-2xl bg-white/10 p-8 text-center">
            <RefreshCw size={24} className="mx-auto text-lime" />
            <p className="mt-3 text-sm text-white/70">Loading your order…</p>
          </div>
        </div>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="bg-navy min-h-screen text-white">
        <div className="mx-auto max-w-2xl px-4 py-24 sm:px-6">
          <Card className="p-8 text-center border border-red-200 bg-red-50 text-red-800">
            <p className="text-sm">{error ?? "Order not found."}</p>
            <Button variant="secondary" className="mt-4 bg-white text-navy hover:bg-navy hover:text-white" asChild>
              <Link href="/">Back to home</Link>
            </Button>
          </Card>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-navy min-h-screen text-white">
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        {/* Headline */}
        <div className="flex items-start gap-3">
          <div className="mt-1 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700">
            <CheckCircle size={24} />
          </div>
          <div>
            <Badge variant="lime" className="text-sm">Order placed</Badge>
            <h1 className="mt-3 text-3xl font-bold">Thank you for your order</h1>
            <p className="mt-2 text-white/70">
              We have received your order and will confirm it shortly. Your order number is{" "}
              <span className="font-mono text-navy">{order.orderNumber}</span>.
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <Card className="p-5">
            <div className="flex items-center gap-2 text-navy">
              <Package size={16} />
              <h2 className="text-sm font-semibold">Order summary</h2>
            </div>
            <p className="mt-1 text-xs text-steel">{order.items.length} line{order.items.length !== 1 ? "s" : ""}</p>
            <p className="mt-2 text-2xl font-bold text-navy">
              ₹{order.totalAmount.toLocaleString("en-IN")}
            </p>
            <p className="mt-1 text-xs text-steel">
              {order.itemsAmount.toLocaleString("en-IN")} items ·{" "}
              {order.shippingAmount > 0 ? `₹${order.shippingAmount} shipping` : "Free shipping"}
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2 text-navy">
              <Clock size={16} />
              <h2 className="text-sm font-semibold">Placed</h2>
            </div>
            <p className="mt-1 text-xs text-steel">{formatDateTime(order.createdAt)}</p>
          </Card>
        </div>

        {/* Slide-in order panel */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-steel">Your order</span>
              <span className="font-mono text-sm text-navy">{order.orderNumber}</span>
            </div>
            <Badge variant={variantFor(order.status)} className="text-xs">
              {STATUS_LABEL[order.status]}
            </Badge>
          </div>

          {/* Quality + inventory strip */}
          <div className="mt-4 rounded-lg border border-grey/60 bg-grey-50 p-4">
            <h3 className="text-xs font-semibold text-navy uppercase tracking-wide">Production checklist</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-grey/40 p-3">
                <div className="flex items-center gap-2 text-sm">
                  <ClipboardCheck
                    size={16}
                    className={
                      order.qualityStatus === "PASSED"
                        ? "text-green-600"
                        : order.qualityStatus === "FAILED"
                          ? "text-red-600"
                          : "text-steel"
                    }
                  />
                  <span className="font-medium text-charcoal">Quality check</span>
                </div>
                <p className="mt-1 text-xs text-steel">{QUALITY_LABEL[order.qualityStatus]}</p>
                {order.qualityNotes && (
                  <p className="mt-1 text-xs text-charcoal">{order.qualityNotes}</p>
                )}
              </div>

              <div className="rounded-lg border border-grey/40 p-3">
                <div className="flex items-center gap-2 text-sm">
                  <Package
                    size={16}
                    className={
                      order.inventoryStatus === "IN_STOCK" || order.inventoryStatus === "TAILORING_REQUIRED"
                        ? "text-green-600"
                        : order.inventoryStatus === "LOW_STOCK"
                          ? "text-amber-600"
                          : "text-steel"
                    }
                  />
                  <span className="font-medium text-charcoal">Inventory</span>
                </div>
                <p className="mt-1 text-xs text-steel">{INVENTORY_LABEL[order.inventoryStatus]}</p>
              </div>
            </div>

            {/* Scheduling */}
            <div className="mt-3 rounded-lg border border-grey/40 p-3">
              <div className="flex items-center gap-2 text-sm">
                <Calendar
                  size={16}
                  className={
                    order.schedulingState === "SCHEDULED" || order.schedulingState === "RESCHEDULED"
                      ? "text-navy"
                      : "text-steel"
                  }
                />
                <span className="font-medium text-charcoal">Scheduled delivery</span>
              </div>
              <p className="mt-1 text-xs text-steel">
                {order.schedulingState === "SCHEDULED" ||
                order.schedulingState === "RESCHEDULED"
                  ? `Requested for ${formatDate(order.scheduledDeliveryDate ?? "")}${order.scheduledDeliveryTimeSlot ? ", " + order.scheduledDeliveryTimeSlot : ""}`
                  : "Not scheduled yet. Tell us when you need it below."}
              </p>

              {order.schedulingState !== "FULFILLED" && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <input
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={order.scheduledDeliveryDate ?? ""}
                    onChange={(e) => setScheduleNotice(null)}
                    className="rounded-lg border border-grey-400 bg-white px-3 py-1.5 text-sm text-charcoal outline-none focus:border-navy"
                    aria-label="Requested delivery date"
                  />
                  <select
                    value={order.scheduledDeliveryTimeSlot ?? ""}
                    onChange={(e) => setScheduleNotice(null)}
                    className="rounded-lg border border-grey-400 bg-white px-3 py-1.5 text-sm text-charcoal outline-none focus:border-navy"
                    aria-label="Preferred delivery time slot"
                  >
                    <option value="">Time slot</option>
                    <option value="Morning">Morning</option>
                    <option value="Afternoon">Afternoon</option>
                    <option value="Evening">Evening</option>
                  </select>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const date = (document.querySelector('input[type="date"]') as HTMLInputElement | null)?.value;
                      const slot = (document.querySelector('select') as HTMLSelectElement | null)?.value || undefined;
                      if (!date) { setScheduleError("Pick a delivery date."); return; }
                      scheduleDelivery(date, slot || undefined);
                    }}
                    disabled={scheduling || !token}
                    leftIcon={<Calendar size={14} />}
                  >
                    {scheduling ? "Scheduling…" : "Schedule delivery"}
                  </Button>
                </div>
              )}

              {scheduleError && (
                <p className="mt-2 text-xs text-red-600">{scheduleError}</p>
              )}
              {scheduleNotice && (
                <p className="mt-2 text-xs text-green-700">{scheduleNotice}</p>
              )}
            </div>
          </div>

          {/* Line items */}
          <div className="mt-4 border-t border-grey/20 pt-4">
            <h3 className="text-sm font-semibold text-navy">Items</h3>
            <ul className="mt-2 divide-y divide-grey/20">
              {order.items.map((item) => (
                <li key={item.name} className="py-2 text-sm">
                  <span className="font-medium text-charcoal">{item.name}</span>
                  <span className="ml-2 text-steel">
                    ×{item.quantity} · ₹{item.lineTotal.toLocaleString("en-IN")}
                    {item.colour && ` · ${item.colour}`}
                    {item.size && ` · ${item.size}`}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Shipping */}
          <div className="mt-4 border-t border-grey/20 pt-4">
            <div className="flex items-start gap-2">
              <MapPin size={16} className="mt-0.5 shrink-0 text-navy" />
              <div>
                <p className="text-xs font-semibold text-navy">Shipping to</p>
                <p className="mt-1 text-sm text-charcoal">
                  {order.shippingAddress.firstName} {order.shippingAddress.lastName}
                </p>
                <p className="text-sm text-steel">
                  {order.shippingAddress.addressLine1}
                  {order.shippingAddress.addressLine2 ? ", " + order.shippingAddress.addressLine2 : ""}
                </p>
                <p className="text-sm text-steel">
                  {order.shippingAddress.landmark && order.shippingAddress.landmark + ", "}
                  {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.pincode}
                </p>
              </div>
            </div>
          </div>

          {/* Notes */}
          {order.customerNotes && (
            <div className="mt-4 rounded-lg border border-grey/40 bg-grey-50 p-3">
              <p className="text-xs font-semibold text-navy">Order notes</p>
              <p className="mt-1 text-sm text-steel">{order.customerNotes}</p>
            </div>
          )}

          {/* Actions */}
          <div className="mt-4 flex flex-wrap gap-3">
            <Button variant="secondary" asChild>
              <Link href={`/orders/${order.id}`}>View full order</Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link href="/">Continue shopping</Link>
            </Button>
          </div>
        </Card>

        {/* Mistake help */}
        <p className="mt-6 text-xs text-white/60 text-center">
          Made a mistake? Contact support from the account dashboard with your order number{" "}
          <span className="font-mono">{order.orderNumber}</span>.
        </p>
      </div>
    </main>
  );
}
