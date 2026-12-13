import { Injectable, BadRequestException } from "@nestjs/common";
import { CartService } from "../cart/cart.service";
import { PersistentMap } from "../persistence/store";

// In production, Orders use the Order/OrderItem/Payment/Invoice models with DB transactions.
// This stub provides a realistic order placement flow for the demo checkout.
export type OrderStatus =
  | "PENDING"
  | "PAID"
  | "DESIGN_VALIDATION"
  | "DESIGN_APPROVED"
  | "PRODUCTION_STARTED"
  | "QUALITY_CHECK"
  | "PACKED"
  | "DISPATCHED"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";

const ORDER_STATUSES = new Set<string>([
  "PENDING", "PAID", "DESIGN_VALIDATION", "DESIGN_APPROVED", "PRODUCTION_STARTED",
  "QUALITY_CHECK", "PACKED", "DISPATCHED", "DELIVERED", "CANCELLED", "REFUNDED",
]);
const FULFILMENT_STEPS = new Set<string>([
  "DESIGN_VALIDATION", "DESIGN_APPROVED", "PRODUCTION_STARTED", "QUALITY_CHECK", "PACKED", "DISPATCHED", "DELIVERED",
]);

export type PaymentStatus = "PENDING" | "AUTHORIZED" | "CAPTURED" | "FAILED" | "EXPIRED";

export type InventoryStatus =
  | "IN_STOCK"
  | "LOW_STOCK"
  | "OUT_OF_STOCK"
  | "PREORDER"
  | "TAILORING_REQUIRED"
  | "UNKNOWN";

export type SchedulingState =
  | "NOT_SCHEDULED"
  | "SCHEDULED"
  | "RESCHEDULED"
  | "FULFILLED";

export interface OrderItemInput {
  productId: string;
  name: string;
  colour?: string;
  size?: string;
  quantity: number;
  unitPrice: number;
  designData?: Record<string, any>;
  designId?: string;
}

export interface CreateOrderInput {
  items: OrderItemInput[];
  contactEmail: string;
  contactPhone: string;
  shippingAddress: {
    firstName: string;
    lastName: string;
    addressLine1: string;
    addressLine2?: string;
    landmark?: string;
    city: string;
    state: string;
    pincode: string;
    country?: string;
    phone?: string;
  };
  paymentMethod: "UPI" | "DEBIT_CARD" | "CREDIT_CARD" | "NET_BANKING" | "WALLET";
  customerNotes?: string;
  preferredDeliveryDate?: string; // ISO date the customer asked for
  preferredDeliveryTimeSlot?: string;
  // For B2B
  teamId?: string;
  organisationId?: string;
}

export interface OrderResult {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  itemsAmount: number;
  discountAmount: number;
  shippingAmount: number;
  taxAmount: number;
  totalAmount: number;
  items: Array<{
    name: string;
    colour?: string;
    size?: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    designData?: Record<string, any>;
    designId?: string;
  }>;
  shippingAddress: CreateOrderInput["shippingAddress"];
  contactEmail: string;
  contactPhone: string;
  customerNotes?: string;
  preferredDeliveryDate?: string;
  preferredDeliveryTimeSlot?: string;
  // Inventory / quality (stubbed; in production would come from a real stock + QC service)
  inventoryStatus: InventoryStatus;
  qualityStatus: "PENDING" | "PASSED" | "FAILED" | "NOT_YET_CHECKED";
  qualityNotes?: string;
  // Scheduling
  schedulingState: SchedulingState;
  scheduledDeliveryDate?: string;
  scheduledDeliveryTimeSlot?: string;
  // Payment
  paymentIntent?: string;
  /** Razorpay order id this order is paid against. */
  providerOrderId?: string;
  providerPaymentId?: string;
  /** LIVE = verified gateway payment, TEST = local simulation, MANUAL = staff reconciled. */
  paymentMode?: "LIVE" | "TEST" | "MANUAL";
  paidAt?: string;
  createdAt: string;
  // Internal (not returned to the frontend)
  userId?: string;
}

/** Seeded demo customer (see auth.service.ts). */
const DEMO_CUSTOMER_ID = "usr_customer";

const DEMO_SHIPPING_ADDRESS = {
  firstName: "Vijay",
  lastName: "Kumar",
  addressLine1: "12, Palm Grove Society",
  addressLine2: "Andheri West",
  landmark: "Near Metro Station",
  city: "Mumbai",
  state: "Maharashtra",
  pincode: "400058",
  country: "India",
  phone: "9876543210",
};

@Injectable()
export class OrdersService {
  // Durable: Postgres (DATABASE_URL) or embedded PGlite under DATA_DIR.
  private orders = new PersistentMap<any>("orders");

  constructor(private readonly cart: CartService) {
    // Sample history for the demo customer: development only, never in production.
    if (process.env["NODE_ENV"] !== "production") this.seedDemoOrders();
  }

  /** Appends to the order's status history (who changed what, when) and persists. */
  private record(order: any, status: string, by: string, note?: string) {
    order.statusHistory = Array.isArray(order.statusHistory) ? order.statusHistory : [];
    order.statusHistory.push({ status, at: new Date().toISOString(), by, ...(note ? { note } : {}) });
    order.updatedAt = new Date().toISOString();
    this.orders.set(order.id, order);
  }

  private nextOrderNumber() {
    const year = new Date().getFullYear();
    let max = 0;
    for (const o of this.orders.values()) {
      const m = /^SPZ-(\d{4})-(\d{6})$/.exec(o.orderNumber ?? "");
      if (m && Number(m[1]) === year) max = Math.max(max, Number(m[2]));
    }
    return `SPZ-${year}-${String(max + 1).padStart(6, "0")}`;
  }

  /**
   * Order history for the demo customer so the account, tracking and order-detail
   * screens have something to show on a fresh start. In-memory only, like the rest
   * of this stub store: the rows reset when the API restarts.
   */
  private seedDemoOrders() {
    this.seedOrder({
      id: "ord_demo_1001",
      orderNumber: "SPZ-2026-000001",
      status: "DELIVERED",
      createdAt: "2026-10-14T09:20:00.000Z",
      deliveredAt: "2026-10-28T11:05:00.000Z",
      paymentMethod: "UPI",
      items: [
        {
          productId: "pro-cricket-jersey-navy",
          name: "Pro Cricket Jersey — Navy",
          colour: "Navy",
          size: "L",
          quantity: 3,
          unitPrice: 1899,
          designData: { playerNames: ["V. Kumar", "R. Iyer", "S. Patil"], numbers: [7, 18, 45] },
        },
      ],
      inventoryStatus: "IN_STOCK",
      qualityStatus: "PASSED",
      schedulingState: "FULFILLED",
      scheduledDeliveryDate: "2026-10-28",
      customerNotes: "Names and numbers printed as listed.",
    });

    this.seedOrder({
      id: "ord_demo_1002",
      orderNumber: "SPZ-2026-000002",
      status: "DISPATCHED",
      createdAt: "2026-11-08T06:45:00.000Z",
      paymentMethod: "CREDIT_CARD",
      items: [
        {
          productId: "kabaddi-competition-kit-blue",
          name: "Kabaddi Competition Kit — Blue",
          colour: "Blue",
          size: "M",
          quantity: 6,
          unitPrice: 1199,
        },
      ],
      inventoryStatus: "IN_STOCK",
      qualityStatus: "PASSED",
      schedulingState: "SCHEDULED",
      scheduledDeliveryDate: "2026-12-08",
    });

    this.seedOrder({
      id: "ord_demo_1003",
      orderNumber: "SPZ-2026-000003",
      status: "PRODUCTION_STARTED",
      createdAt: "2026-11-16T12:10:00.000Z",
      paymentMethod: "NET_BANKING",
      items: [
        {
          productId: "action-football-kit-green",
          name: "Action Football Kit — Green",
          colour: "Green",
          size: "L",
          quantity: 10,
          unitPrice: 2199,
          designData: { pattern: "sash", colours: { primary: "green", secondary: "white" } },
        },
        {
          productId: "team-grip-sports-socks",
          name: "Team Grip Sports Socks (Pair)",
          colour: "White",
          size: "Free",
          quantity: 2,
          unitPrice: 199,
        },
      ],
      inventoryStatus: "TAILORING_REQUIRED",
      qualityStatus: "PENDING",
      schedulingState: "NOT_SCHEDULED",
      customerNotes: "Club crest on the left chest, sponsor on the back.",
    });

    this.seedOrder({
      id: "ord_demo_1004",
      orderNumber: "SPZ-2026-000004",
      status: "QUALITY_CHECK",
      createdAt: "2026-11-24T08:30:00.000Z",
      paymentMethod: "WALLET",
      items: [
        {
          productId: "street-basketball-jersey-black",
          name: "Street Basketball Jersey — Black",
          colour: "Black",
          size: "XL",
          quantity: 2,
          unitPrice: 1499,
        },
      ],
      inventoryStatus: "LOW_STOCK",
      qualityStatus: "PENDING",
      schedulingState: "NOT_SCHEDULED",
    });

    this.seedOrder({
      id: "ord_demo_1005",
      orderNumber: "SPZ-2026-000005",
      status: "DESIGN_VALIDATION",
      createdAt: "2026-11-29T15:05:00.000Z",
      paymentMethod: "UPI",
      items: [
        {
          productId: "volleyball-match-jersey-white",
          name: "Volleyball Match Jersey — White",
          colour: "White",
          size: "M",
          quantity: 4,
          unitPrice: 1299,
          designData: { pattern: "stripes", colours: { primary: "white", secondary: "blue" } },
        },
      ],
      inventoryStatus: "TAILORING_REQUIRED",
      qualityStatus: "NOT_YET_CHECKED",
      schedulingState: "NOT_SCHEDULED",
    });
  }

  private seedOrder(input: {
    id: string;
    orderNumber: string;
    status: OrderStatus;
    createdAt: string;
    paymentMethod: CreateOrderInput["paymentMethod"];
    items: Array<{
      productId: string;
      name: string;
      colour?: string;
      size?: string;
      quantity: number;
      unitPrice: number;
      designData?: Record<string, any>;
    }>;
    inventoryStatus: InventoryStatus;
    qualityStatus: "PENDING" | "PASSED" | "FAILED" | "NOT_YET_CHECKED";
    schedulingState: SchedulingState;
    scheduledDeliveryDate?: string;
    deliveredAt?: string;
    customerNotes?: string;
  }) {
    const items = input.items.map((item) => ({
      ...item,
      lineTotal: item.unitPrice * item.quantity,
    }));
    const itemsAmount = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const shippingAmount = itemsAmount > 1999 ? 0 : 99;

    const order = {
      id: input.id,
      orderNumber: input.orderNumber,
      userId: DEMO_CUSTOMER_ID,
      status: input.status,
      paymentStatus: "CAPTURED" as PaymentStatus,
      itemsAmount,
      discountAmount: 0,
      shippingAmount,
      taxAmount: 0,
      totalAmount: itemsAmount + shippingAmount,
      items,
      shippingAddress: DEMO_SHIPPING_ADDRESS,
      contactEmail: "vijay@sportsclub.in",
      contactPhone: "9876543210",
      paymentMethod: input.paymentMethod,
      customerNotes: input.customerNotes,
      inventoryStatus: input.inventoryStatus,
      qualityStatus: input.qualityStatus,
      schedulingState: input.schedulingState,
      scheduledDeliveryDate: input.scheduledDeliveryDate,
      scheduledDeliveryTimeSlot: input.scheduledDeliveryDate ? "Morning (9am – 1pm)" : undefined,
      createdAt: input.createdAt,
      deliveredAt: input.deliveredAt,
      paymentIntent: `pi_demo_seed_${input.id}`,
      paymentMode: "TEST",
      statusHistory: [{ status: input.status, at: input.createdAt, by: "demo-seed" }],
    };

    this.orders.set(order.id, order);
  }

  async createOrder(
    userId: string,
    input: CreateOrderInput
  ): Promise<OrderResult> {
    // Prices come from the server-side cart, which reprices every line from the
    // catalogue. Prices sent by the browser are never trusted.
    const cart = await this.cart.getCart(userId);
    const serverItems = cart.data;
    if (serverItems.length === 0) {
      throw new BadRequestException("Cart is empty.");
    }
    input = {
      ...input,
      items: serverItems.map((line) => ({
        productId: line.productId,
        name: line.name,
        colour: line.colour,
        size: line.size,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        designData: line.designData,
        designId: line.designId,
      })),
    };

    const itemsAmount = input.items.reduce(
      (s, i) => s + i.unitPrice * i.quantity,
      0
    );
    // Discount comes from the coupon the server applied to this cart.
    const discountAmount = cart.summary.discount;
    const shippingAmount =
      itemsAmount > 1999 ? 0 : 99;
    const taxAmount = 0; // GST configured in env before production
    const totalAmount =
      itemsAmount - discountAmount + shippingAmount + taxAmount;

    if (!/^\d{6}$/.test(input.shippingAddress.pincode)) {
      throw new BadRequestException(
        "Please provide a valid 6-digit PIN code."
      );
    }

    const id = `ord_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    const orderNumber = this.nextOrderNumber();

    // Stub inventory logic: custom designs need tailoring → TAILORING_REQUIRED,
    // bulk low-quantity → LOW_STOCK, otherwise IN_STOCK. Production would hit a real stock service.
    const firstItem = input.items[0];
    const isCustom = Boolean(
      firstItem.designData || firstItem.designId
    );
    const quantity = input.items.reduce((s, i) => s + i.quantity, 0);
    const inventoryStatus: InventoryStatus = isCustom
      ? "TAILORING_REQUIRED"
      : quantity <= 2
        ? "LOW_STOCK"
        : "IN_STOCK";

    const order = {
      id,
      orderNumber,
      userId,
      // An order is only "PAID" once the payment is confirmed.
      status: "PENDING" as OrderStatus,
      paymentStatus: "PENDING" as PaymentStatus,
      itemsAmount,
      discountAmount,
      shippingAmount,
      taxAmount,
      totalAmount,
      items: input.items.map((i) => ({
        name: i.name,
        colour: i.colour,
        size: i.size,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        lineTotal: i.unitPrice * i.quantity,
        designData: i.designData,
        designId: i.designId,
      })),
      shippingAddress: input.shippingAddress,
      contactEmail: input.contactEmail,
      contactPhone: input.contactPhone,
      paymentMethod: input.paymentMethod,
      customerNotes: input.customerNotes,
      preferredDeliveryDate: input.preferredDeliveryDate,
      preferredDeliveryTimeSlot: input.preferredDeliveryTimeSlot,
      inventoryStatus,
      qualityStatus: "NOT_YET_CHECKED",
      schedulingState: "NOT_SCHEDULED",
      createdAt: new Date().toISOString(),
      statusHistory: [{ status: "PENDING", at: new Date().toISOString(), by: "customer", note: "Order placed" }],
    };

    this.orders.set(id, order);
    return order as unknown as OrderResult;
  }

  async findOne(orderId: string) {
    return this.orders.get(orderId) ?? null;
  }

  async findByUser(userId: string) {
    const orders = Array.from(this.orders.values())
      .filter((o) => o.userId === userId)
      // Newest first: the account dashboard highlights the most recent order.
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    return {
      data: orders,
      meta: { total: orders.length },
    };
  }

  async updateStatus(orderId: string, status: OrderStatus, by = "staff", note?: string) {
    const order = this.orders.get(orderId);
    if (!order) return null;
    if (!ORDER_STATUSES.has(status)) throw new BadRequestException("Unknown order status.");
    if (order.status === "REFUNDED") throw new BadRequestException("A refunded order cannot change status.");
    // Fulfilment steps require a confirmed payment; cancelling does not.
    if (FULFILMENT_STEPS.has(status) && order.paymentStatus !== "CAPTURED") {
      throw new BadRequestException("This order has no confirmed payment yet.");
    }
    order.status = status;
    if (status === "DELIVERED") {
      order.deliveredAt = new Date().toISOString();
    }
    if (status === "CANCELLED") {
      order.cancelledAt = new Date().toISOString();
    }
    // Moving into quality check marks the quality step as in-progress if it was not checked
    if (status === "QUALITY_CHECK" && order.qualityStatus === "NOT_YET_CHECKED") {
      order.qualityStatus = "PENDING";
    }
    this.record(order, status, by, note);
    return { success: true, data: order };
  }

  // Quality check performed by staff (production: guarded by QUALITY_CONTROL role)
  async recordQualityCheck(
    orderId: string,
    body: { status: "PASSED" | "FAILED"; notes?: string }
  ) {
    const order = this.orders.get(orderId);
    if (!order) return null;
    order.qualityStatus = body.status;
    order.qualityNotes = body.notes;
    if (body.status === "PASSED") {
      order.status = "PACKED";
    } else {
      order.status = "DESIGN_VALIDATION"; // route failed items back for rework in this stub
    }
    this.record(order, order.status, "quality-control", `Quality check ${body.status.toLowerCase()}${body.notes ? `: ${body.notes}` : ""}`);
    return { success: true, data: order };
  }

  // Scheduling: customer requests a delivery date/time; staff or system honours it when possible.
  async setScheduledDelivery(
    orderId: string,
    body: {
      deliveryDate: string; // ISO date
      timeSlot?: string;
    }
  ) {
    const order = this.orders.get(orderId);
    if (!order) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.deliveryDate)) {
      throw new BadRequestException(
        "deliveryDate must be an ISO date (YYYY-MM-DD)."
      );
    }
    const target = new Date(body.deliveryDate);
    if (target < new Date()) {
      throw new BadRequestException(
        "Scheduled delivery date cannot be in the past."
      );
    }
    order.scheduledDeliveryDate = body.deliveryDate;
    order.scheduledDeliveryTimeSlot = body.timeSlot ?? "Morning";
    order.schedulingState =
      order.schedulingState === "NOT_SCHEDULED"
        ? "SCHEDULED"
        : "RESCHEDULED";
    this.orders.set(orderId, order);
    return { success: true, data: order };
  }

  // Inventory snapshot for an order (stubbed; production: real stock + QC service call).
  async getInventoryStatus(orderId: string) {
    const order = this.orders.get(orderId);
    if (!order) return null;
    return {
      orderId: order.orderNumber,
      inventoryStatus: order.inventoryStatus,
      qualityStatus: order.qualityStatus,
      qualityNotes: order.qualityNotes,
      // In production this would also include per-SKU stock, ETA, QC checkpoint history.
      timestamp: new Date().toISOString(),
      source: "demo-memory",
    };
  }

  async attachProviderOrder(orderId: string, providerOrderId: string) {
    const order = this.orders.get(orderId);
    if (order) {
      order.providerOrderId = providerOrderId;
      this.orders.touch(orderId);
    }
  }

  /**
   * Marks an order paid. Callers must already have verified the payment: a Razorpay
   * checkout signature, a signed webhook, or a staff member reconciling a transfer.
   */
  async markPaid(
    orderId: string,
    payment: { provider: "razorpay" | "cashfree"; providerPaymentId: string; mode: "LIVE" | "TEST" | "MANUAL" }
  ) {
    const order = this.orders.get(orderId);
    if (!order) return null;
    if (order.paymentStatus !== "CAPTURED") {
      order.paymentStatus = "CAPTURED";
      order.status = "PAID";
      order.providerPaymentId = payment.providerPaymentId;
      order.paymentProvider = payment.provider;
      order.paymentMode = payment.mode;
      order.paidAt = new Date().toISOString();
      this.record(order, "PAID", payment.mode === "MANUAL" ? "staff" : "payment-gateway", `Payment ${payment.mode.toLowerCase()} ${payment.providerPaymentId}`);
      // The lines now live on the order.
      if (order.userId) await this.cart.clearCart(order.userId);
    }
    return order;
  }

  async markPaidByProviderOrder(providerOrderId: string, providerPaymentId: string) {
    const order = Array.from(this.orders.values()).find((o) => o.providerOrderId === providerOrderId);
    if (!order) return null;
    return this.markPaid(order.id, { provider: "razorpay", providerPaymentId, mode: "LIVE" });
  }

  /**
   * Public tracking: order number plus the email used at checkout. Returns progress only,
   * never the address, phone or payment references. Mismatches look identical to unknown
   * orders so order numbers cannot be enumerated.
   */
  async track(orderNumber: string, email: string) {
    const number = String(orderNumber ?? "").trim().toUpperCase();
    const mail = String(email ?? "").trim().toLowerCase();
    if (!number || !mail) return null;
    const order = Array.from(this.orders.values()).find(
      (o) => o.orderNumber === number && String(o.contactEmail ?? "").toLowerCase() === mail
    );
    if (!order) return null;
    return {
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.paymentStatus,
      createdAt: order.createdAt,
      paidAt: order.paidAt,
      deliveredAt: order.deliveredAt,
      scheduledDeliveryDate: order.scheduledDeliveryDate,
      itemCount: (order.items ?? []).reduce((n: number, i: any) => n + (i.quantity ?? 0), 0),
      city: order.shippingAddress?.city,
      history: (order.statusHistory ?? []).map((h: any) => ({ status: h.status, at: h.at })),
    };
  }

  /** Staff: every order, newest first, with optional filters. */
  async listAll(filter: { status?: string; paymentStatus?: string; q?: string } = {}) {
    const q = filter.q?.trim().toLowerCase();
    const data = Array.from(this.orders.values())
      .filter((o) => !filter.status || o.status === filter.status)
      .filter((o) => !filter.paymentStatus || o.paymentStatus === filter.paymentStatus)
      .filter(
        (o) =>
          !q ||
          String(o.orderNumber).toLowerCase().includes(q) ||
          String(o.contactEmail ?? "").toLowerCase().includes(q) ||
          String(o.shippingAddress?.fullName ?? "").toLowerCase().includes(q)
      )
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return { data, meta: { total: data.length } };
  }

  /** Staff dashboard numbers, computed from stored orders. */
  stats() {
    const all = Array.from(this.orders.values());
    const paid = all.filter((o) => o.paymentStatus === "CAPTURED");
    const byStatus: Record<string, number> = {};
    for (const o of all) byStatus[o.status] = (byStatus[o.status] ?? 0) + 1;
    const since = Date.now() - 30 * 24 * 60 * 60 * 1000;
    return {
      orders: all.length,
      paidOrders: paid.length,
      pendingPayment: all.filter((o) => o.paymentStatus !== "CAPTURED" && o.status !== "CANCELLED").length,
      revenue: paid.reduce((s, o) => s + (o.totalAmount ?? 0), 0),
      revenueLast30Days: paid
        .filter((o) => Date.parse(o.paidAt ?? o.createdAt) >= since)
        .reduce((s, o) => s + (o.totalAmount ?? 0), 0),
      testModeOrders: paid.filter((o) => o.paymentMode === "TEST").length,
      byStatus,
    };
  }

  /** Staff reconciliation for payments received outside checkout (bank transfer, PO). */
  async confirmPayment(orderId: string, providerPaymentId: string, provider: "razorpay" | "cashfree") {
    if (!providerPaymentId) throw new BadRequestException("A payment reference is required.");
    const order = await this.markPaid(orderId, { provider, providerPaymentId, mode: "MANUAL" });
    if (!order) return { success: false, message: "Order not found." };
    return { success: true, data: order, message: "Payment reconciled by staff." };
  }
}
