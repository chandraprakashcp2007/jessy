import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards } from "@nestjs/common";
import { Request as ExpressRequest } from "express";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Actor, TeamInput, TeamsService } from "./teams.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RateLimit, RateLimitGuard } from "../common/rate-limit.guard";

const actor = (req: ExpressRequest): Actor => {
  const user = req.user as { id: string; role?: string };
  return { id: user.id, role: user.role };
};

/**
 * Team management. Every route checks on the server that the caller manages the team
 * (or is staff); players linked to a team may read it and update only their own sizes.
 * Teams the caller cannot see answer 404, so ids cannot be probed.
 */
@ApiTags("teams")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("teams")
export class TeamsController {
  constructor(private readonly teams: TeamsService) {}

  @Get()
  @ApiOperation({ summary: "List teams the caller manages or plays in" })
  async list(@Req() req: ExpressRequest, @Query() q: { organisationId?: string; status?: string }) {
    return this.teams.list(actor(req), q);
  }

  @Post()
  @ApiOperation({ summary: "Create a team managed by the caller" })
  async create(@Req() req: ExpressRequest, @Body() body: TeamInput) {
    return this.teams.create(actor(req), body ?? {});
  }

  @Get(":id")
  async getOne(@Param("id") id: string, @Req() req: ExpressRequest) {
    return this.teams.findOne(id, actor(req));
  }

  @Put(":id")
  @ApiOperation({ summary: "Update a team (manager only; whitelisted fields)" })
  async update(@Param("id") id: string, @Req() req: ExpressRequest, @Body() body: TeamInput) {
    return this.teams.update(id, actor(req), body ?? {});
  }

  @Delete(":id")
  @ApiOperation({ summary: "Archive a team (manager only). Data is kept." })
  async archive(@Param("id") id: string, @Req() req: ExpressRequest) {
    return this.teams.archive(id, actor(req));
  }

  @Post(":id/logo")
  async addLogo(@Param("id") id: string, @Req() req: ExpressRequest, @Body() body: { logoUrl: string }) {
    return this.teams.addLogo(id, actor(req), body?.logoUrl);
  }

  @Get(":id/members")
  async members(@Param("id") id: string, @Req() req: ExpressRequest) {
    return this.teams.members(id, actor(req));
  }

  @Post(":id/members")
  async addMember(@Param("id") id: string, @Req() req: ExpressRequest, @Body() body: TeamInput) {
    return this.teams.addMember(id, actor(req), body ?? {});
  }

  @Put(":id/members/:memberId")
  async updateMember(
    @Param("id") id: string,
    @Param("memberId") memberId: string,
    @Req() req: ExpressRequest,
    @Body() body: TeamInput,
  ) {
    return this.teams.updateMember(id, memberId, actor(req), body ?? {});
  }

  @Delete(":id/members/:memberId")
  async removeMember(@Param("id") id: string, @Param("memberId") memberId: string, @Req() req: ExpressRequest) {
    return this.teams.removeMember(id, memberId, actor(req));
  }

  @Post(":id/size-link")
  @ApiOperation({ summary: "Issue a size-collection link (revokes the previous one)" })
  async shareSizeLink(@Param("id") id: string, @Req() req: ExpressRequest) {
    return this.teams.shareSizeCollectionLink(id, actor(req));
  }

  @Delete(":id/size-link")
  async revokeSizeLink(@Param("id") id: string, @Req() req: ExpressRequest) {
    return this.teams.revokeSizeCollectionLink(id, actor(req));
  }
}

/** Public endpoints behind an unguessable, expiring, revocable token. */
@ApiTags("teams")
@UseGuards(RateLimitGuard)
@Controller("size-collection")
export class SizeCollectionController {
  constructor(private readonly teams: TeamsService) {}

  @Get(":token")
  @RateLimit(60, 60)
  async info(@Param("token") token: string) {
    return this.teams.sizeCollectionInfo(token);
  }

  @Post(":token")
  @RateLimit(20, 600)
  async submit(@Param("token") token: string, @Body() body: TeamInput) {
    return this.teams.submitSize(token, body ?? {});
  }
}
