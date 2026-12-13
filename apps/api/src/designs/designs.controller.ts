import { Controller, Get, Post, Body, Param, UseGuards, Req, Delete, Put } from "@nestjs/common";
import { Request as ExpressRequest } from "express";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { DesignsService } from "./designs.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@ApiTags("designs")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("designs")
export class DesignsController {
  constructor(private readonly designs: DesignsService) {}

  @Get()
  @ApiOperation({ summary: "List saved designs for the current user" })
  async list(@Req() req: ExpressRequest) {
    return this.designs.list((req.user as any).id);
  }

  @Post()
  @ApiOperation({ summary: "Save a new design" })
  async create(
    @Req() req: ExpressRequest,
    @Body()
    body: {
      productId?: string;
      name?: string;
      description?: string;
      type?: string;
      configuration: any;
      previewUrl?: string;
      isPublic?: boolean;
      usesAI?: boolean;
    }
  ) {
    return this.designs.create((req.user as any).id, { ...body, name: body.name || "Untitled design" });
  }

  @Post("assets")
  @ApiOperation({ summary: "Validate and store an uploaded logo/sponsor image" })
  async uploadAsset(
    @Req() req: ExpressRequest,
    @Body() body: { dataUrl: string; fileName?: string; mimeType?: string }
  ) {
    return this.designs.storeAsset((req.user as any).id, body);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get a single design" })
  async getOne(@Param("id") id: string, @Req() req: ExpressRequest) {
    const result = await this.designs.findOne(id, (req.user as any).id);
    if (!result) return { success: false, message: "Design not found." };
    return result;
  }

  @Put(":id")
  @ApiOperation({ summary: "Update a design" })
  async update(
    @Param("id") id: string,
    @Req() req: ExpressRequest,
    @Body() body: { name?: string; description?: string; configuration?: any; status?: string; previewUrl?: string | null }
  ) {
    const result = await this.designs.update(id, (req.user as any).id, body);
    if (!result) return { success: false, message: "Design not found." };
    return result;
  }

  @Post(":id/preview")
  @ApiOperation({ summary: "Attach a captured viewport preview to a design" })
  async attachPreview(
    @Param("id") id: string,
    @Req() req: ExpressRequest,
    @Body() body: { dataUrl: string; side?: "front" | "back" | "combined" }
  ) {
    const result = await this.designs.attachPreview(id, (req.user as any).id, body.dataUrl, body.side ?? "front");
    if (!result) return { success: false, message: "Design not found." };
    return result;
  }

  @Post(":id/duplicate")
  @ApiOperation({ summary: "Duplicate a design" })
  async duplicate(@Param("id") id: string, @Req() req: ExpressRequest) {
    const result = await this.designs.duplicate(id, (req.user as any).id);
    if (!result) return { success: false, message: "Design not found." };
    return result;
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete a design" })
  async delete(@Param("id") id: string, @Req() req: ExpressRequest) {
    const result = await this.designs.delete(id, (req.user as any).id);
    if (!result) return { success: false, message: "Design not found." };
    return result;
  }
}
