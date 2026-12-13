import { Controller, Get, Post, Body, Param, Delete, UseGuards, Req } from "@nestjs/common";
import { Request as ExpressRequest } from "express";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from "@nestjs/swagger";
import { CartService } from "./cart.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@ApiTags("cart")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("cart")
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  @ApiOperation({ summary: "Get the current user's cart" })
  async getCart(@Req() req: ExpressRequest) {
    return this.cart.getCart((req.user as any).id);
  }

  @Post("items")
  @ApiOperation({ summary: "Add an item to the cart" })
  async addItem(@Req() req: ExpressRequest, @Body() body: { productId: string; variantId?: string; productSlug?: string; name: string; colour?: string; size?: string; quantity: number; unitPrice?: number; designData?: Record<string, any>; designId?: string }) {
    return this.cart.addItem((req.user as any).id, body);
  }

  @Post("items/:itemId")
  @ApiOperation({ summary: "Update a cart item's quantity" })
  async updateItem(@Req() req: ExpressRequest, @Param("itemId") itemId: string, @Body() body: { quantity: number }) {
    return this.cart.updateItem((req.user as any).id, itemId, body.quantity);
  }

  @Delete("items/:itemId")
  @ApiOperation({ summary: "Remove an item from the cart" })
  async removeItem(@Req() req: ExpressRequest, @Param("itemId") itemId: string) {
    return this.cart.removeItem((req.user as any).id, itemId);
  }

  @Post("coupon")
  @ApiOperation({ summary: "Apply a coupon code to the cart" })
  async applyCoupon(@Req() req: ExpressRequest, @Body() body: { code: string }) {
    return this.cart.applyCoupon((req.user as any).id, body.code);
  }

  @Delete("coupon")
  @ApiOperation({ summary: "Remove the coupon from the cart" })
  async removeCoupon(@Req() req: ExpressRequest) {
    return this.cart.removeCoupon((req.user as any).id);
  }

  @Post("clear")
  @ApiOperation({ summary: "Clear the cart" })
  async clearCart(@Req() req: ExpressRequest) {
    return this.cart.clearCart((req.user as any).id);
  }
}
