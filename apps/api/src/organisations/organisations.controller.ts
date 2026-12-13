import { Controller, Get, Post, Body, Param, UseGuards, Req, Res, Put, Query, ForbiddenException, BadRequestException, NotFoundException } from "@nestjs/common";
import { Request as ExpressRequest, Response as ExpressResponse } from "express";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { OrganisationsService } from "./organisations.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

const ADMIN_ROLES = ["SUPER_ADMIN", "SALES_MANAGER"];

@ApiTags("organisations")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("organisations")
export class OrganisationsController {
  constructor(private readonly organisations: OrganisationsService) {}

  @Get()
  @ApiOperation({ summary: "List organisations the user can access" })
  async list(@Req() req: ExpressRequest, @Query() q: { status?: string }) {
    return this.organisations.list((req.user as any).id, q);
  }

  @Post()
  @ApiOperation({ summary: "Register a new organisation" })
  async create(@Req() req: ExpressRequest, @Body() body: { name: string; type: string; description?: string; registrationNumber?: string; gstNumber?: string; primaryEmail?: string; primaryPhone?: string; city?: string; state?: string; pincode?: string }) {
    return this.organisations.create((req.user as any).id, body);
  }

  // Admin routes must be declared before ":id" so they are not read as an id.
  @Get("admin/quotations")
  @ApiOperation({ summary: "List every quotation request (admin)" })
  async adminQuotations(@Req() req: ExpressRequest) {
    this.assertAdmin(req);
    return this.organisations.adminQuotations();
  }

  @Put("admin/quotations/:id/status")
  @ApiOperation({ summary: "Update a quotation status (admin)" })
  async setQuotationStatus(@Req() req: ExpressRequest, @Param("id") id: string, @Body() body: { status: string }) {
    this.assertAdmin(req);
    if (!body?.status) throw new BadRequestException("A status is required.");
    return this.organisations.setQuotationStatus(id, body.status);
  }

  @Get("admin/purchase-orders")
  @ApiOperation({ summary: "List every purchase order (admin)" })
  async adminPurchaseOrders(@Req() req: ExpressRequest) {
    this.assertAdmin(req);
    return this.organisations.adminPurchaseOrders();
  }

  @Get("admin/purchase-orders/:id/document")
  @ApiOperation({ summary: "Download an uploaded purchase order document (admin)" })
  async downloadDocument(@Req() req: ExpressRequest, @Param("id") id: string, @Res() res: ExpressResponse) {
    this.assertAdmin(req);
    const file = this.organisations.documentPath(id);
    if (!file) throw new NotFoundException("This purchase order has no document.");
    return res.download(file.path, file.name);
  }

  @Put("admin/purchase-orders/:id/status")
  @ApiOperation({ summary: "Update a purchase order status (admin)" })
  async setPurchaseOrderStatus(@Req() req: ExpressRequest, @Param("id") id: string, @Body() body: { status: string }) {
    this.assertAdmin(req);
    if (!body?.status) throw new BadRequestException("A status is required.");
    return this.organisations.setPurchaseOrderStatus(id, body.status);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get a single organisation" })
  async getOne(@Param("id") id: string) {
    return this.organisations.findOne(id);
  }

  @Put(":id")
  @ApiOperation({ summary: "Update an organisation" })
  async update(@Param("id") id: string, @Body() body: any) {
    return this.organisations.update(id, body);
  }

  @Get(":id/quotations")
  @ApiOperation({ summary: "List quotations for an organisation" })
  async quotations(@Param("id") id: string) {
    return this.organisations.quotations(id);
  }

  @Post(":id/quotations")
  @ApiOperation({ summary: "Request a new quotation" })
  async createQuotation(@Param("id") id: string, @Req() req: ExpressRequest, @Body() body: any) {
    return this.organisations.createQuotation(id, { ...body, requestedByEmail: body.requestedByEmail || (req.user as any).email });
  }

  @Get(":id/purchase-orders")
  @ApiOperation({ summary: "List purchase orders for an organisation" })
  async purchaseOrders(@Param("id") id: string) {
    return this.organisations.purchaseOrders(id);
  }

  @Post(":id/purchase-orders")
  @ApiOperation({ summary: "Create a purchase order" })
  async createPurchaseOrder(@Param("id") id: string, @Req() req: ExpressRequest, @Body() body: any) {
    return this.organisations.createPurchaseOrder(id, { ...body, requestedByEmail: body.requestedByEmail || (req.user as any).email });
  }

  private assertAdmin(req: ExpressRequest) {
    const role = (req.user as any)?.role;
    if (!ADMIN_ROLES.includes(role)) {
      throw new ForbiddenException("Only an administrator can view or manage organisation requests.");
    }
  }
}
