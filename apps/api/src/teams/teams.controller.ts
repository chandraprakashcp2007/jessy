import { Controller, Get, Post, Body, Param, UseGuards, Req, Delete, Put, Query } from "@nestjs/common";
import { Request as ExpressRequest } from "express";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse, ApiConsumes, ApiBody } from "@nestjs/swagger";
import { TeamsService } from "./teams.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@ApiTags("teams")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("teams")
export class TeamsController {
  constructor(private readonly teams: TeamsService) {}

  @Get()
  @ApiOperation({ summary: "List teams the user can access" })
  async list(@Req() req: ExpressRequest, @Query() q: { organisationId?: string; status?: string }) {
    return this.teams.list((req.user as any).id, q);
  }

  @Post()
  @ApiOperation({ summary: "Create a new team" })
  async create(@Req() req: ExpressRequest, @Body() body: { organisationId?: string; name: string; type: string; sport?: string; description?: string; primaryColour?: string; secondaryColour?: string; managerId?: string }) {
    return this.teams.create((req.user as any).id, body);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get a single team" })
  async getOne(@Param("id") id: string, @Req() req: ExpressRequest) {
    return this.teams.findOne(id, (req.user as any).id);
  }

  @Put(":id")
  @ApiOperation({ summary: "Update a team" })
  async update(@Param("id") id: string, @Req() req: ExpressRequest, @Body() body: any) {
    return this.teams.update(id, (req.user as any).id, body);
  }

  @Post(":id/logo")
  @ApiConsumes("multipart/form-data")
  @ApiOperation({ summary: "Upload a team logo (returns the stored URL)" })
  async addLogo(@Param("id") id: string, @Req() req: ExpressRequest, @Body() body: { logoUrl: string }) {
    return this.teams.addLogo(id, (req.user as any).id, body.logoUrl);
  }

  @Get(":id/members")
  @ApiOperation({ summary: "List team members" })
  async members(@Param("id") id: string) {
    return this.teams.members(id);
  }

  @Post(":id/members")
  @ApiOperation({ summary: "Add a player to the team" })
  async addMember(@Param("id") id: string, @Req() req: ExpressRequest, @Body() body: any) {
    return this.teams.addMember(id, body);
  }

  @Put(":id/members/:memberId")
  @ApiOperation({ summary: "Update a team member" })
  async updateMember(@Param("id") id: string, @Param("memberId") memberId: string, @Body() body: any) {
    return this.teams.updateMember(id, memberId, body);
  }

  @Delete(":id/members/:memberId")
  @ApiOperation({ summary: "Remove a player from the team" })
  async removeMember(@Param("id") id: string, @Param("memberId") memberId: string) {
    return this.teams.removeMember(id, memberId);
  }

  @Post(":id/size-link")
  @ApiOperation({ summary: "Generate a size collection share link for the team" })
  async shareSizeLink(@Param("id") id: string, @Req() req: ExpressRequest) {
    return this.teams.shareSizeCollectionLink(id, (req.user as any).id);
  }
}
