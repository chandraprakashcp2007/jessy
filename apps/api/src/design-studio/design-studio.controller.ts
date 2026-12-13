import { Controller, Get, Post, Body, Param, UseGuards, Req, Query } from "@nestjs/common";
import { Request as ExpressRequest } from "express";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from "@nestjs/swagger";
import { DesignStudioService } from "./design-studio.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@ApiTags("design-studio")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("design-studio")
export class DesignStudioController {
  constructor(private readonly studio: DesignStudioService) {}

  @Get("products")
  @ApiOperation({ summary: "Products available in the design studio" })
  async products() {
    return this.studio.products();
  }

  @Get("products/:slug")
  @ApiOperation({ summary: "Product details for the design studio" })
  async product(@Param("slug") slug: string) {
    const result = await this.studio.product(slug);
    if (!result?.data) return { success: false, message: "Product not found." };
    return result;
  }

  @Post("save")
  @ApiOperation({ summary: "Save the current design configuration" })
  async saveDesign(
    @Req() req: ExpressRequest,
    @Body() body: { productId: string; configuration: any; name?: string }
  ) {
    return this.studio.saveDesign((req.user as any).id, body.productId, body.configuration, body.name);
  }

  @Post("preview")
  @ApiOperation({ summary: "Generate a preview of the current design (placeholder)" })
  async preview(@Body() body: { configuration: any }) {
    return this.studio.preview(body.configuration);
  }

  @Post("export")
  @ApiOperation({ summary: "Export the design as JSON or a preview image (placeholder)" })
  async export(@Body() body: { configuration: any; format?: "png" | "json" }) {
    return this.studio.export(body.configuration, body.format || "json");
  }

  @Get("default-config/:productId")
  @ApiOperation({ summary: "Get the default configuration for a product" })
  async defaultConfig(@Param("productId") productId: string) {
    return { success: true, data: this.studio.defaultConfig(productId) };
  }
}
