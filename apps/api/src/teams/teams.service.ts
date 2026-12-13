import { Injectable, BadRequestException, NotFoundException } from "@nestjs/common";

// In production, Team/TeamMember use Prisma + S3 for logos.
// This stub provides realistic team management for the demo.

export interface Team {
  id: string;
  organisationId?: string;
  name: string;
  slug: string;
  type: string;
  sport?: string;
  description?: string;
  logoUrl?: string | null;
  primaryColour?: string;
  secondaryColour?: string;
  managerId?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeamMember {
  id: string;
  teamId: string;
  userId?: string;
  name: string;
  email?: string;
  phone?: string;
  jerseyNumber?: string;
  position?: string;
  shirtSize?: string;
  chestSize?: string;
  waistSize?: string;
  role: string;
  status: string;
  sizeCollectedAt?: string;
  createdAt: string;
}

const teams = new Map<string, Team>();
const membersByTeam = new Map<string, TeamMember[]>();

@Injectable()
export class TeamsService {
  async list(userId: string, options?: { organisationId?: string; status?: string }) {
    const items = Array.from(teams.values()).filter((t) => {
      if (options?.organisationId && t.organisationId !== options.organisationId) return false;
      if (options?.status && t.status !== options.status) return false;
      return true;
    });
    return { data: items, meta: { total: items.length } };
  }

  async create(userId: string, input: {
    organisationId?: string;
    name: string;
    type: string;
    sport?: string;
    description?: string;
    primaryColour?: string;
    secondaryColour?: string;
    managerId?: string;
  }) {
    if (!input.name || input.name.trim().length < 2) {
      throw new BadRequestException("Team name is required.");
    }
    const slug = this.slugify(input.name);
    const existing = Array.from(teams.values()).find((t) => t.slug === slug);
    if (existing) {
      throw new BadRequestException("A team with this name already exists.");
    }
    const id = `tm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    const team: Team = {
      id,
      organisationId: input.organisationId,
      name: input.name.trim(),
      slug,
      type: input.type,
      sport: input.sport,
      description: input.description,
      logoUrl: null,
      primaryColour: input.primaryColour || "#101B2D",
      secondaryColour: input.secondaryColour || "#C8F000",
      managerId: input.managerId || userId,
      status: "ACTIVE",
      createdAt: now,
      updatedAt: now,
    };
    teams.set(id, team);
    membersByTeam.set(id, []);
    return { success: true, data: team, message: "Team created." };
  }

  async findOne(id: string, userId: string) {
    const team = teams.get(id);
    if (!team) throw new NotFoundException("Team not found.");
    // In production: verify manager/organisation membership
    return { data: team };
  }

  async update(id: string, userId: string, input: Partial<Team>) {
    const team = teams.get(id);
    if (!team) throw new NotFoundException("Team not found.");
    Object.assign(team, input, { updatedAt: new Date().toISOString() });
    teams.set(id, team);
    return { success: true, data: team };
  }

  async addLogo(id: string, userId: string, logoUrl: string) {
    const team = teams.get(id);
    if (!team) throw new NotFoundException("Team not found.");
    team.logoUrl = logoUrl;
    team.updatedAt = new Date().toISOString();
    teams.set(id, team);
    return { success: true, data: team };
  }

  async members(teamId: string) {
    return { data: membersByTeam.get(teamId) ?? [], meta: { total: (membersByTeam.get(teamId) ?? []).length } };
  }

  async addMember(teamId: string, input: {
    userId?: string;
    name: string;
    email?: string;
    phone?: string;
    jerseyNumber?: string;
    position?: string;
    shirtSize?: string;
    chestSize?: string;
    waistSize?: string;
    role?: string;
  }) {
    if (!input.name || input.name.trim().length < 2) {
      throw new BadRequestException("Player name is required.");
    }
    if (!teams.has(teamId)) throw new NotFoundException("Team not found.");

    const jerseyDigits = input.jerseyNumber?.replace(/\D/g, "") || "";
    const existing = (membersByTeam.get(teamId) ?? []).find(
      (m) => m.jerseyNumber === jerseyDigits
    );
    if (existing) {
      throw new BadRequestException("This jersey number is already assigned in this team.");
    }

    const id = `tm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    const member: TeamMember = {
      id,
      teamId,
      userId: input.userId,
      name: input.name.trim(),
      email: input.email,
      phone: input.phone,
      jerseyNumber: jerseyDigits || undefined,
      position: input.position,
      shirtSize: input.shirtSize,
      chestSize: input.chestSize,
      waistSize: input.waistSize,
      role: input.role || "MEMBER",
      status: "ACTIVE",
      sizeCollectedAt: input.shirtSize ? now : undefined,
      createdAt: now,
    };
    const members = membersByTeam.get(teamId) ?? [];
    members.push(member);
    membersByTeam.set(teamId, members);
    return { success: true, data: member };
  }

  async updateMember(teamId: string, memberId: string, input: Partial<TeamMember>) {
    const members = membersByTeam.get(teamId);
    if (!members) throw new NotFoundException("Team not found.");
    const member = members.find((m) => m.id === memberId);
    if (!member) throw new NotFoundException("Player not found.");
    Object.assign(member, input);
    if (input.shirtSize) member.sizeCollectedAt = new Date().toISOString();
    return { success: true, data: member };
  }

  async removeMember(teamId: string, memberId: string) {
    const members = membersByTeam.get(teamId);
    if (!members) throw new NotFoundException("Team not found.");
    const idx = members.findIndex((m) => m.id === memberId);
    if (idx === -1) throw new NotFoundException("Player not found.");
    const removed = members.splice(idx, 1)[0];
    membersByTeam.set(teamId, members);
    return { success: true, message: "Player removed." };
  }

  async shareSizeCollectionLink(teamId: string, userId: string) {
    const team = teams.get(teamId);
    if (!team) throw new NotFoundException("Team not found.");
    // In production: generate a signed link scoped to the team + manager
    const link = `/collect-sizes?team=${teamId}&token=${Math.random().toString(36).slice(2)}`;
    return { success: true, data: { teamId: team.id, link, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() } };
  }

  private slugify(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60);
  }
}
