import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Put,
  UseGuards,
  Req,
} from "@nestjs/common";
import { Request as ExpressRequest } from "express";
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from "@nestjs/swagger";
import { OrdersService } from "./orders.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles } from "../ai/roles.decorator";
import { RolesGuard } from "../ai/roles.guard";

/** Staff who run fulfilment. Customers can never move their own order through these states. */
const FULFILMENT_STAFF = ["SUPER_ADMIN", "PRODUCTION_MANAGER", "QUALITY_CONTROL", "INVENTORY_MANAGER", "SALES_MANAGER"];
const isStaff = (req: ExpressRequest) => FULFILMENT_STAFF.includes((req.user as { role?: string } | undefined)?.role ?? "");

@ApiTags("orders")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("orders")
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  @ApiOperation({ summary: "Place an order from the cart" })
  @ApiResponse({
    status: 201,
    description:
      "Creates an order and returns a payment intent placeholder.",
  })
  async placeOrder(
    @Req() req: ExpressRequest,
    @Body()
    body: {
      items: any[];
      contactEmail: string;
      contactPhone: string;
      shippingAddress: any;
      paymentMethod: string;
      customerNotes?: string;
      preferredDeliveryDate?: string;
      preferredDeliveryTimeSlot?: string;
      teamId?: string;
      organisationId?: string;
    }
  ) {
    // In production, clear the cart atomically with the order creation via a DB transaction.
    const order = await this.orders.createOrder(
      (req.user as any).id,
      {
        items: body.items,
        contactEmail: body.contactEmail,
        contactPhone: body.contactPhone,
        shippingAddress: body.shippingAddress,
        paymentMethod: body.paymentMethod as any,
        customerNotes: body.customerNotes,
        preferredDeliveryDate: body.preferredDeliveryDate,
        preferredDeliveryTimeSlot: body.preferredDeliveryTimeSlot,
        teamId: body.teamId,
        organisationId: body.organisationId,
      }
    );
    return {
      success: true,
      data: order,
      message:
        "Order placed. In production, this returns a payment gateway intent and the frontend completes payment. The order is marked paid only after server-side payment verification.",
    };
  }

  @Get()
  @ApiOperation({ summary: "Get orders for the current user" })
  async list(@Req() req: ExpressRequest) {
    return this.orders.findByUser((req.user as any).id);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get a single order by ID" })
  async getOne(
    @Param("id") id: string,
    @Req() req: ExpressRequest
  ) {
    const order = await this.orders.findOne(id);
    if (!order)
      return { success: false, message: "Order not found." };
    if (order.userId !== (req.user as any).id) {
      // In production, also allow org/team managers to view their org's orders.
      return { success: false, message: "Order not found." };
    }
    return { success: true, data: order };
  }

  @Post(":id/status")
  @Roles(...FULFILMENT_STAFF)
  @ApiOperation({
    summary:
      "Update order status (staff only in production: PRODUCTION_MANAGER, QUALITY_CONTROL, etc.)",
  })
  async updateStatus(
    @Param("id") id: string,
    @Req() req: ExpressRequest,
    @Body() body: { status: string }
  ) {
    return this.orders.updateStatus(id, body.status as any);
  }

  @Post(":id/payment/confirm")
  @Roles("SUPER_ADMIN", "SALES_MANAGER")
  @ApiOperation({
    summary:
      "Staff reconciliation of a payment received outside checkout. Customer payments go through /payments/checkout/verify.",
  })
  async confirmPayment(
    @Param("id") id: string,
    @Req() req: ExpressRequest,
    @Body() body: { providerPaymentId: string; provider: string }
  ) {
    return this.orders.confirmPayment(
      id,
      body.providerPaymentId,
      body.provider as any
    );
  }

  @Post(":id/quality-check")
  @Roles("SUPER_ADMIN", "QUALITY_CONTROL", "PRODUCTION_MANAGER")
  @ApiOperation({
    summary:
      "Record a quality check result for an order (staff only in production)",
  })
  async recordQualityCheck(
    @Param("id") id: string,
    @Req() req: ExpressRequest,
    @Body() body: { status: "PASSED" | "FAILED"; notes?: string }
  ) {
    return this.orders.recordQualityCheck(id, body);
  }

  @Post(":id/schedule")
  @ApiOperation({
    summary:
      "Request a scheduled delivery date/time for an order (customer-facing)",
  })
  async setScheduledDelivery(
    @Param("id") id: string,
    @Req() req: ExpressRequest,
    @Body() body: { deliveryDate: string; timeSlot?: string }
  ) {
    const order = await this.orders.findOne(id);
    if (!order || (order.userId !== (req.user as any).id && !isStaff(req))) {
      return { success: false, message: "Order not found." };
    }
    return this.orders.setScheduledDelivery(id, body);
  }

  @Get(":id/inventory")
  @ApiOperation({
    summary:
      "Get inventory + quality status for an order (stubbed; production: real stock + QC service)",
  })
  async getInventoryStatus(
    @Param("id") id: string,
    @Req() req: ExpressRequest
  ) {
    const order = await this.orders.findOne(id);
    if (!order || (order.userId !== (req.user as any).id && !isStaff(req))) {
      return { success: false, message: "Order not found." };
    }
    return this.orders.getInventoryStatus(id);
  }
}
