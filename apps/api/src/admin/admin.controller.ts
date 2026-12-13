import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Put, Query, Req, UseGuards } from "@nestjs/common";
import { Request as ExpressRequest } from "express";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../ai/roles.guard";
import { Roles } from "../ai/roles.decorator";
import { AuthService } from "../auth/auth.service";
import { OrdersService } from "../orders/orders.service";
import { ProductsService } from "../products/products.service";
import { TeamsService } from "../teams/teams.service";
import { EnquiriesService } from "../enquiries/enquiries.service";
import { PaymentsService } from "../payments/payments.service";
import { CartService } from "../cart/cart.service";

const ALL_ROLES = [
  "SUPER_ADMIN", "SALES_MANAGER", "DESIGN_TEAM", "PRODUCTION_MANAGER", "QUALITY_CONTROL",
  "INVENTORY_MANAGER", "CUSTOMER_SUPPORT", "ORGANISATION_ADMIN", "TEAM_MANAGER", "CUSTOMER",
];
/** Anyone on staff may open the dashboard; each section narrows further. */
const STAFF = ["SUPER_ADMIN", "SALES_MANAGER", "PRODUCTION_MANAGER", "QUALITY_CONTROL", "INVENTORY_MANAGER", "CUSTOMER_SUPPORT"];

const by = (req: ExpressRequest) => (req.user as { email?: string } | undefined)?.email ?? "staff";

/**
 * Admin dashboard API. Every number here is computed from stored records: nothing is
 * hard-coded. Every route requires a signed-in staff account, checked on the server.
 */
@ApiTags("admin")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("admin")
export class AdminController {
  constructor(
    private readonly auth: AuthService,
    private readonly orders: OrdersService,
    private readonly products: ProductsService,
    private readonly teams: TeamsService,
    private readonly enquiries: EnquiriesService,
    private readonly payments: PaymentsService,
    private readonly cart: CartService,
  ) {}

  @Get("overview")
  @Roles(...STAFF)
  @ApiOperation({ summary: "Dashboard numbers from stored data" })
  async overview() {
    const users = this.auth.listUsers();
    return {
      success: true,
      data: {
        orders: this.orders.stats(),
        customers: users.filter((u) => u.role === "CUSTOMER").length,
        staff: users.filter((u) => u.role !== "CUSTOMER").length,
        teams: this.teams.allTeamsForStaff().length,
        ...this.enquiries.counts(),
        payments: this.payments.status(),
        coupons: this.cart.couponCodes(),
        generatedAt: new Date().toISOString(),
      },
    };
  }

  @Get("orders")
  @Roles(...STAFF)
  async orderList(@Query() q: { status?: string; paymentStatus?: string; q?: string }) {
    return this.orders.listAll(q);
  }

  @Get("orders/:id")
  @Roles(...STAFF)
  async orderDetail(@Param("id") id: string) {
    const order = await this.orders.findOne(id);
    if (!order) throw new NotFoundException("Order not found.");
    return { success: true, data: order };
  }

  @Get("customers")
  @Roles("SUPER_ADMIN", "SALES_MANAGER", "CUSTOMER_SUPPORT")
  async customers() {
    const orders = (await this.orders.listAll()).data;
    const data = this.auth.listUsers().map((u) => {
      const mine = orders.filter((o) => o.userId === u.id);
      return {
        ...u,
        orderCount: mine.length,
        totalSpent: mine.filter((o) => o.paymentStatus === "CAPTURED").reduce((s, o) => s + (o.totalAmount ?? 0), 0),
      };
    });
    return { data, meta: { total: data.length } };
  }

  @Put("users/:id/role")
  @Roles("SUPER_ADMIN")
  @ApiOperation({ summary: "Change a user's role (signs that user out everywhere)" })
  async setRole(@Param("id") id: string, @Req() req: ExpressRequest, @Body() body: { role?: string }) {
    const role = String(body?.role ?? "").toUpperCase();
    if (!ALL_ROLES.includes(role)) throw new BadRequestException("Unknown role.");
    if ((req.user as { id?: string }).id === id && role !== "SUPER_ADMIN") {
      // Prevents the last admin locking everyone out by demoting themself.
      throw new BadRequestException("You cannot remove your own admin role.");
    }
    const user = this.auth.setRole(id, role);
    if (!user) throw new NotFoundException("User not found.");
    return { success: true, data: user };
  }

  @Get("products")
  @Roles("SUPER_ADMIN", "INVENTORY_MANAGER", "SALES_MANAGER", "PRODUCTION_MANAGER")
  async productList() {
    const data = this.products.adminList();
    return { data, meta: { total: data.length } };
  }

  @Put("products/:id/inventory")
  @Roles("SUPER_ADMIN", "INVENTORY_MANAGER")
  async setInventory(@Param("id") id: string, @Req() req: ExpressRequest, @Body() body: { stockStatus?: unknown; active?: unknown }) {
    const product = this.products.setInventory(id, body ?? {}, by(req));
    if (!product) throw new NotFoundException("Product not found.");
    return { success: true, data: product };
  }

  @Get("teams")
  @Roles("SUPER_ADMIN", "SALES_MANAGER", "PRODUCTION_MANAGER")
  async teamList() {
    const data = this.teams.allTeamsForStaff();
    return { data, meta: { total: data.length } };
  }

  @Get("enquiries")
  @Roles("SUPER_ADMIN", "SALES_MANAGER", "CUSTOMER_SUPPORT")
  async enquiryList(@Query() q: { status?: string; kind?: string }) {
    return this.enquiries.list(q);
  }

  @Put("enquiries/:id")
  @Roles("SUPER_ADMIN", "SALES_MANAGER", "CUSTOMER_SUPPORT")
  async updateEnquiry(@Param("id") id: string, @Req() req: ExpressRequest, @Body() body: { status?: unknown; notes?: unknown }) {
    const enquiry = this.enquiries.update(id, body ?? {}, by(req));
    if (!enquiry) throw new NotFoundException("Enquiry not found.");
    return { success: true, data: enquiry };
  }

  @Get("subscribers")
  @Roles("SUPER_ADMIN", "SALES_MANAGER")
  async subscriberList() {
    return this.enquiries.subscribersList();
  }
}
