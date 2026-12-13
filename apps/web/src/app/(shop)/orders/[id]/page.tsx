"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Package,
  ClipboardCheck,
  Calendar,
  MapPin,
  Truck,
  CheckCircle,
  XCircle,
  Clock,
  Mail,
  Phone,
  CreditCard,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { Button, Card, Badge, Input, Select, cn, Alert } from "@/lib/ui";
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

const INVENTORY_TIER: Record<ApiInventoryStatus, "success" | "warning" | "info" | "grey"> = {
  IN_STOCK: "success",
  TAILORING_REQUIRED: "info",
  LOW_STOCK: "warning",
  OUT_OF_STOCK: "grey",
  PREORDER: "info",
  UNKNOWN: "grey",
};

const QUALITY_LABEL: Record<ApiQualityStatus, string> = {
  NOT_YET_CHECKED: "Not yet checked",
  PENDING: "Check pending",
  PASSED: "Checked — passed",
  FAILED: "Checked — failed",
};

const QUALITY_TIER: Record<ApiQualityStatus, "info" | "warning" | "success" | "error" | "grey"> = {
  NOT_YET_CHECKED: "grey",
  PENDING: "warning",
  PASSED: "success",
  FAILED: "error",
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

export default function OrderDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const { id } = params;
  const { token } = useAuth();
  const [order, setOrder] = useState<ApiOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scheduling, setScheduling] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [scheduleNotice, setScheduleNotice] = useState<string | null>(null);
  const [dateValue, setDateValue] = useState("");
  const [slotValue, setSlotValue] = useState("");

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const o = await fetchOrder(token, id);
        if (cancelled) return;
        setOrder(o);
        setDateValue(o.scheduledDeliveryDate ?? "");
        setSlotValue(o.scheduledDeliveryTimeSlot ?? "Morning");
      } catch (err) {
        if (cancelled) return;
        setError((err as Error).message || "Order could not be loaded.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [token, id]);

  const scheduleDelivery = async () => {
    if (!order || !token) return;
    if (!dateValue) { setScheduleError("Pick a delivery date."); return; }
    setScheduling(true);
    setScheduleError(null);
    setScheduleNotice(null);
    try {
      const result = await scheduleOrderDelivery(token, order.id, {
        deliveryDate: dateValue,
        timeSlot: slotValue || undefined,
      });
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
      <main className="min-h-screen bg-light-grey pb-16 pt-20">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex animate-pulse items-center justify-center rounded-2xl bg-white p-8 text-center">
            <Loader2 size={24} className="mx-auto text-navy" />
            <p className="mt-3 text-sm text-steel">Loading order…</p>
          </div>
        </div>
      </main>
    );
  }

  if (!token) {
    return (
      <main className="min-h-screen bg-light-grey pb-16 pt-20">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
          <Card className="p-8 text-center">
            <p className="text-sm text-steel">Sign in to view this order.</p>
            <Button className="mt-4" asChild>
              <Link href="/account">Sign in</Link>
            </Button>
          </Card>
        </div>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="min-h-screen bg-light-grey pb-16 pt-20">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
          <Card className="p-8 border border-red-200 bg-red-50 text-red-800">
            <p className="text-sm">{error ?? "Order not found."}</p>
            <Button variant="secondary" className="mt-4 bg-white text-navy hover:bg-navy hover:text-white" asChild>
              <Link href="/orders">Back to orders</Link>
            </Button>
          </Card>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-light-grey pb-16 pt-20">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/orders"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-steel hover:text-navy"
        >
          <ArrowLeft size={14} />
          Back to orders
        </Link>

        <div className="flex items-center justify-between">
          <div>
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
            <h1 className="mt-1 text-2xl font-bold text-navy">Order details</h1>
          </div>
          <p className="text-lg font-bold text-navy">
            ₹{order.totalAmount.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {/* Left: timeline + checklist */}
          <div className="space-y-4">
            <Card className="p-5">
              <h2 className="text-sm font-semibold text-navy">Production progress</h2>
              <ol className="mt-4 grid grid-cols-2 gap-2 text-xs">
                {[
                  { status: "DESIGN_VALIDATION", label: "Design validation", done: ["DESIGN_APPROVED", "PRODUCTION_STARTED", "QUALITY_CHECK", "PACKED", "DISPATCHED", "DELIVERED"].includes(order.status) },
                  { status: "PRODUCTION_STARTED", label: "In production", done: ["QUALITY_CHECK", "PACKED", "DISPATCHED", "DELIVERED"].includes(order.status) },
                  { status: "QUALITY_CHECK", label: "Quality check", done: ["PACKED", "DISPATCHED", "DELIVERED"].includes(order.status) },
                  { status: "PACKED", label: "Packed", done: ["DISPATCHED", "DELIVERED"].includes(order.status) },
                  { status: "DISPATCHED", label: "Dispatched", done: ["DELIVERED"].includes(order.status) },
                  { status: "DELIVERED", label: "Delivered", done: order.status === "DELIVERED" },
                ].map((step) => (
                  <li key={step.status} className="flex items-start gap-2">
                    <span
                      className={cn(
                        "mt-0.5 shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-semibold",
                        step.done
                          ? "border-green-500 bg-green-50 text-green-700"
                          : order.status === step.status
                            ? "border-navy bg-navy/10 text-navy"
                            : "border-grey-300 bg-grey-50 text-steel"
                      )}
                    >
                      {step.done ? "✓" : step.status === order.status ? "•" : ""}
                    </span>
                    <span>{step.label}</span>
                  </li>
                ))}
              </ol>
            </Card>

            <Card className="p-5">
              <h2 className="text-sm font-semibold text-navy">Production checklist</h2>

              <div className="mt-3 rounded-lg border border-grey/40 bg-grey/50 p-3">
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

              <div className="mt-3 rounded-lg border border-grey/40 bg-grey/50 p-3">
                <div className="flex items-center gap-2 text-sm">
                  <Package
                    size={16}
                    className={
                      order.inventoryStatus === "IN_STOCK" ||
                      order.inventoryStatus === "TAILORING_REQUIRED"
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

              <div className="mt-3 rounded-lg border border-grey/40 bg-grey/50 p-3">
                <div className="flex items-center gap-2 text-sm">
                  <Calendar
                    size={16}
                    className={
                      order.schedulingState === "SCHEDULED" ||
                      order.schedulingState === "RESCHEDULED"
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
                  <div className="mt-3 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Input
                        type="date"
                        value={dateValue}
                        onChange={(e) => setDateValue(e.target.value)}
                        min={new Date().toISOString().slice(0, 10)}
                        className="w-[180px]"
                        aria-label="Requested delivery date"
                      />
                      <Select
                        value={slotValue}
                        onChange={(e) => setSlotValue(e.target.value)}
                        options={[
                          { value: "Morning", label: "Morning" },
                          { value: "Afternoon", label: "Afternoon" },
                          { value: "Evening", label: "Evening" },
                        ]}
                        className="w-[130px]"
                        aria-label="Preferred delivery time slot"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={scheduleDelivery}
                        disabled={scheduling || !token}
                        leftIcon={<Calendar size={14} />}
                      >
                        {scheduling ? "Scheduling…" : "Schedule delivery"}
                      </Button>
                      {scheduleNotice && (
                        <span className="text-xs text-green-700">{scheduleNotice}</span>
                      )}
                      {scheduleError && (
                        <span className="text-xs text-red-600">{scheduleError}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Right: summary + items */}
          <div className="space-y-4">
            <Card className="p-5">
              <h2 className="text-sm font-semibold text-navy">Order summary</h2>
              <ul className="mt-3 space-y-2 text-sm">
                <li className="flex justify-between text-steel">
                  <span>Items</span>
                  <span>₹{order.itemsAmount.toLocaleString("en-IN")}</span>
                </li>
                <li className="flex justify-between text-steel">
                  <span>Discount</span>
                  <span>-₹{order.discountAmount.toLocaleString("en-IN")}</span>
                </li>
                <li className="flex justify-between text-steel">
                  <span>Shipping</span>
                  <span>{order.shippingAmount > 0 ? "+" + order.shippingAmount.toLocaleString("en-IN") : "Free"}</span>
                </li>
                <li className="flex justify-between text-steel">
                  <span>Tax</span>
                  <span>{order.taxAmount > 0 ? "+" + order.taxAmount.toLocaleString("en-IN") : "—"}</span>
                </li>
                <li className="flex justify-between font-semibold text-navy pt-2 border-t border-grey/20">
                  <span>Total</span>
                  <span>₹{order.totalAmount.toLocaleString("en-IN")}</span>
                </li>
              </ul>
            </Card>

            <Card className="p-5">
              <h2 className="text-sm font-semibold text-navy">Items</h2>
              <ul className="mt-3 divide-y divide-grey/20 text-sm">
                {order.items.map((item, idx) => (
                  <li key={idx} className="py-2 flex items-start justify-between gap-3">
                    <div>
                      <span className="font-medium text-charcoal">{item.name}</span>
                      <span className="ml-2 text-steel">
                        ×{item.quantity}
                        {item.colour ? ` · ${item.colour}` : ""}
                        {item.size ? ` · ${item.size}` : ""}
                      </span>
                      {item.designId && (
                        <p className="mt-0.5 text-xs text-steel">Custom design attached</p>
                      )}
                    </div>
                    <span className="text-right font-medium text-navy shrink-0">
                      ₹{item.lineTotal.toLocaleString("en-IN")}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="p-5">
              <h2 className="text-sm font-semibold text-navy">Delivery address</h2>
              <div className="mt-2 text-sm text-charcoal">
                <p className="font-medium">
                  {order.shippingAddress.firstName} {order.shippingAddress.lastName}
                </p>
                <p>{order.shippingAddress.addressLine1}</p>
                {order.shippingAddress.addressLine2 && (
                  <p>{order.shippingAddress.addressLine2}</p>
                )}
                {order.shippingAddress.landmark && (
                  <p className="text-steel">{order.shippingAddress.landmark}</p>
                )}
                <p>
                  {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.pincode}
                </p>
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="text-sm font-semibold text-navy">Contact & payment</h2>
              <div className="mt-2 space-y-2 text-sm">
                <div className="flex items-center gap-2 text-charcoal">
                  <Mail size={14} className="text-navy" />
                  {order.contactEmail}
                </div>
                <div className="flex items-center gap-2 text-charcoal">
                  <Phone size={14} className="text-navy" />
                  {order.contactPhone || order.shippingAddress.phone || "—"}
                </div>
                <div className="flex items-center gap-2 text-charcoal">
                  <CreditCard size={14} className="text-navy" />
                  <span className="capitalize">{order.paymentMethod?.replace("_", " ") ?? "—"}</span>
                </div>
              </div>
              {order.contactPhone && (
                <p className="mt-2 text-xs text-steel">
                  Delivery updates may be sent by SMS or email.
                </p>
              )}
            </Card>

            {order.customerNotes && (
              <Card className="p-5 border border-amber-200 bg-amber-50">
                <h2 className="text-sm font-semibold text-amber-800">Order notes</h2>
                <p className="mt-1 text-sm text-amber-900">{order.customerNotes}</p>
              </Card>
            )}

            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" asChild>
                <Link href="/orders">All orders</Link>
              </Button>
              <Button variant="ghost" asChild>
                <Link href="/">Continue shopping</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
