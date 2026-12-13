import { Controller, Get, Put, Post, Delete, Body, Param, UseGuards, Req, Query } from "@nestjs/common";
import { Request as ExpressRequest } from "express";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from "@nestjs/swagger";
import { UsersService } from "./users.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@ApiTags("users")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("users")
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get("profile")
  @ApiOperation({ summary: "Get the current user profile" })
  async profile(@Req() req: ExpressRequest) {
    const result = await this.users.profile((req.user as any).id);
    if (!result?.data) return { success: false, message: "Profile not found." };
    return result;
  }

  @Put("profile")
  @ApiOperation({ summary: "Update the current user profile" })
  async updateProfile(@Req() req: ExpressRequest, @Body() body: any) {
    return this.users.updateProfile((req.user as any).id, body);
  }

  @Get("addresses")
  @ApiOperation({ summary: "List saved addresses" })
  async addresses(@Req() req: ExpressRequest) {
    return this.users.addresses((req.user as any).id);
  }

  @Post("addresses")
  @ApiOperation({ summary: "Add a new address" })
  async addAddress(@Req() req: ExpressRequest, @Body() body: any) {
    return this.users.addAddress((req.user as any).id, body);
  }

  @Put("addresses/:id")
  @ApiOperation({ summary: "Update an address" })
  async updateAddress(@Param("id") id: string, @Body() body: any, @Req() req: ExpressRequest) {
    return this.users.updateAddress((req.user as any).id, id, body);
  }

  @Post("addresses/:id/default")
  @ApiOperation({ summary: "Set an address as default" })
  async setDefault(@Param("id") id: string, @Req() req: ExpressRequest) {
    return this.users.setDefaultAddress((req.user as any).id, id);
  }

  @Delete("addresses/:id")
  @ApiOperation({ summary: "Delete an address" })
  async deleteAddress(@Param("id") id: string, @Req() req: ExpressRequest) {
    return this.users.deleteAddress((req.user as any).id, id);
  }

  @Get("pin-code/validate")
  @ApiOperation({ summary: "Validate a PIN code and check delivery availability" })
  async validatePinCode(@Query("pincode") pincode: string) {
    if (!pincode) return { success: false, message: "PIN code is required." };
    const result = await this.users.validatePinCode(pincode);
    return { success: true, data: result };
  }
}
