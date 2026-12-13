import {
  BadRequestException,
  ForbiddenException,
  GoneException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomBytes } from "crypto";
import { PersistentMap } from "../persistence/store";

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
  source?: "MANAGER" | "SIZE_LINK";
  sizeCollectedAt?: string;
  createdAt: string;
}

interface SizeLink {
  token: string;
  teamId: string;
  createdBy: string;
  createdAt: string;
  expiresAt: string;
}

/** Untrusted request body: every field optional and unknown until validated. */
export interface TeamInput {
  name?: unknown; type?: unknown; status?: unknown; sport?: unknown; description?: unknown;
  primaryColour?: unknown; secondaryColour?: unknown; organisationId?: unknown; managerId?: unknown;
  userId?: unknown; email?: unknown; phone?: unknown; jerseyNumber?: unknown; position?: unknown;
  shirtSize?: unknown; chestSize?: unknown; waistSize?: unknown; role?: unknown;
}

/** Who is asking: id plus role, from the verified JWT. */
export interface Actor {
  id: string;
  role?: string;
}

const teams = new PersistentMap<Team>("teams");
const membersByTeam = new PersistentMap<TeamMember[]>("team_members");
const sizeLinks = new PersistentMap<SizeLink>("team_size_links");

/** Staff who may see and manage every team. */
const TEAM_STAFF = new Set(["SUPER_ADMIN", "SALES_MANAGER", "PRODUCTION_MANAGER"]);
const TEAM_TYPES = new Set(["SCHOOL", "COLLEGE", "CLUB", "CORPORATE", "ACADEMY", "OTHER"]);
const TEAM_STATUSES = new Set(["ACTIVE", "ARCHIVED"]);
const MEMBER_ROLES = new Set(["MEMBER", "CAPTAIN", "VICE_CAPTAIN", "COACH"]);
const SIZES = new Set(["XS", "S", "M", "L", "XL", "XXL", "3XL"]);
const MAX_MEMBERS = 200;
const LINK_DAYS = 14;

const clean = (v: unknown, max = 120) =>
  typeof v === "string" ? v.trim().slice(0, max) : undefined;

function cleanSize(v: unknown) {
  const s = clean(v, 4)?.toUpperCase();
  if (!s) return undefined;
  if (!SIZES.has(s)) throw new BadRequestException(`Size must be one of ${Array.from(SIZES).join(", ")}.`);
  return s;
}

function cleanColour(v: unknown) {
  const s = clean(v, 7);
  if (s === undefined) return undefined;
  if (!/^#[0-9a-fA-F]{6}$/.test(s)) throw new BadRequestException("Colours must be #RRGGBB.");
  return s;
}

function cleanEmail(v: unknown) {
  const s = clean(v, 160)?.toLowerCase();
  if (!s) return undefined;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new BadRequestException("Enter a valid email address.");
  return s;
}

@Injectable()
export class TeamsService {
  // ── access ────────────────────────────────────────────────────────────────
  private isStaff(actor: Actor) {
    return !!actor.role && TEAM_STAFF.has(actor.role);
  }

  private isManager(team: Team, actor: Actor) {
    return team.managerId === actor.id || this.isStaff(actor);
  }

  private isMember(teamId: string, actor: Actor) {
    return (membersByTeam.get(teamId) ?? []).some((m) => m.userId === actor.id);
  }

  /** Not-found for teams the actor cannot see, so ids cannot be probed. */
  private viewable(id: string, actor: Actor) {
    const team = teams.get(id);
    if (!team || !(this.isManager(team, actor) || this.isMember(id, actor))) {
      throw new NotFoundException("Team not found.");
    }
    return team;
  }

  private managed(id: string, actor: Actor) {
    const team = this.viewable(id, actor);
    if (!this.isManager(team, actor)) {
      throw new ForbiddenException("Only the team manager can change this team.");
    }
    return team;
  }

  // ── teams ─────────────────────────────────────────────────────────────────
  async list(actor: Actor, options?: { organisationId?: string; status?: string }) {
    const items = Array.from(teams.values())
      .filter((t) => this.isManager(t, actor) || this.isMember(t.id, actor))
      .filter((t) => !options?.organisationId || t.organisationId === options.organisationId)
      .filter((t) => !options?.status || t.status === options.status)
      .map((t) => ({
        ...t,
        memberCount: (membersByTeam.get(t.id) ?? []).length,
        sizesCollected: (membersByTeam.get(t.id) ?? []).filter((m) => m.shirtSize).length,
        access: this.isManager(t, actor) ? "MANAGER" : "MEMBER",
      }))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return { data: items, meta: { total: items.length } };
  }

  async create(actor: Actor, input: TeamInput) {
    const name = clean(input.name, 80);
    if (!name || name.length < 2) throw new BadRequestException("Team name is required.");
    const type = (clean(input.type, 20) || "CLUB").toUpperCase();
    if (!TEAM_TYPES.has(type)) throw new BadRequestException("Unknown team type.");
    const slug = this.slugify(name);
    // Names are unique per manager, not globally (one school's "U16 Cricket" must not block another's).
    const clash = Array.from(teams.values()).find((t) => t.slug === slug && t.managerId === actor.id);
    if (clash) throw new BadRequestException("You already have a team with this name.");

    const id = `team_${Date.now().toString(36)}_${randomBytes(3).toString("hex")}`;
    const now = new Date().toISOString();
    const team: Team = {
      id,
      organisationId: clean(input.organisationId, 60),
      name,
      slug,
      type,
      sport: clean(input.sport, 40),
      description: clean(input.description, 500),
      logoUrl: null,
      primaryColour: cleanColour(input.primaryColour) || "#101B2D",
      secondaryColour: cleanColour(input.secondaryColour) || "#C8F000",
      // Only staff may create a team on someone else's behalf.
      managerId: this.isStaff(actor) && clean(input.managerId, 60) ? clean(input.managerId, 60) : actor.id,
      status: "ACTIVE",
      createdAt: now,
      updatedAt: now,
    };
    teams.set(id, team);
    membersByTeam.set(id, []);
    return { success: true, data: team, message: "Team created." };
  }

  async findOne(id: string, actor: Actor) {
    const team = this.viewable(id, actor);
    return { data: { ...team, access: this.isManager(team, actor) ? "MANAGER" : "MEMBER" } };
  }

  async update(id: string, actor: Actor, input: TeamInput) {
    const team = this.managed(id, actor);
    const name = clean(input.name, 80);
    if (name !== undefined) {
      if (name.length < 2) throw new BadRequestException("Team name is required.");
      team.name = name;
      team.slug = this.slugify(name);
    }
    if (input.type !== undefined) {
      const type = String(input.type).toUpperCase();
      if (!TEAM_TYPES.has(type)) throw new BadRequestException("Unknown team type.");
      team.type = type;
    }
    if (input.status !== undefined) {
      const status = String(input.status).toUpperCase();
      if (!TEAM_STATUSES.has(status)) throw new BadRequestException("Unknown status.");
      team.status = status;
    }
    if (input.sport !== undefined) team.sport = clean(input.sport, 40);
    if (input.description !== undefined) team.description = clean(input.description, 500);
    if (input.primaryColour !== undefined) team.primaryColour = cleanColour(input.primaryColour);
    if (input.secondaryColour !== undefined) team.secondaryColour = cleanColour(input.secondaryColour);
    // managerId, organisationId, id and timestamps are never client-writable here.
    team.updatedAt = new Date().toISOString();
    teams.set(id, team);
    return { success: true, data: team };
  }

  async addLogo(id: string, actor: Actor, logoUrl: string) {
    const team = this.managed(id, actor);
    if (typeof logoUrl !== "string" || !/^(https:\/\/|\/|data:image\/(png|jpeg|webp);base64,)/.test(logoUrl)) {
      throw new BadRequestException("Logo must be an https URL or a PNG, JPEG or WebP image.");
    }
    if (logoUrl.length > 2_000_000) throw new BadRequestException("Logo is too large (2 MB max).");
    team.logoUrl = logoUrl;
    team.updatedAt = new Date().toISOString();
    teams.set(id, team);
    return { success: true, data: team };
  }

  async archive(id: string, actor: Actor) {
    return this.update(id, actor, { status: "ARCHIVED" });
  }

  // ── members ───────────────────────────────────────────────────────────────
  async members(teamId: string, actor: Actor) {
    const team = this.viewable(teamId, actor);
    const list = membersByTeam.get(teamId) ?? [];
    // Members see the roster but not each other's contact details.
    const data = this.isManager(team, actor)
      ? list
      : list.map(({ email, phone, ...rest }) => (rest.userId === actor.id ? { ...rest, email, phone } : rest));
    return { data, meta: { total: list.length, sizesCollected: list.filter((m) => m.shirtSize).length } };
  }

  private memberFields(input: TeamInput) {
    const jersey = input.jerseyNumber === undefined ? undefined : String(input.jerseyNumber).replace(/\D/g, "").slice(0, 3);
    const role = input.role === undefined ? undefined : String(input.role).toUpperCase();
    if (role !== undefined && !MEMBER_ROLES.has(role)) throw new BadRequestException("Unknown member role.");
    return {
      name: clean(input.name, 80),
      email: input.email === undefined ? undefined : cleanEmail(input.email),
      phone: clean(input.phone, 20),
      jerseyNumber: jersey,
      position: clean(input.position, 40),
      shirtSize: input.shirtSize === undefined ? undefined : cleanSize(input.shirtSize),
      chestSize: clean(input.chestSize, 10),
      waistSize: clean(input.waistSize, 10),
      role,
    };
  }

  private insertMember(teamId: string, input: TeamInput, source: TeamMember["source"]) {
    const f = this.memberFields(input);
    if (!f.name || f.name.length < 2) throw new BadRequestException("Player name is required.");
    const members = membersByTeam.get(teamId) ?? [];
    if (members.length >= MAX_MEMBERS) throw new BadRequestException(`A team can have at most ${MAX_MEMBERS} players.`);
    if (f.jerseyNumber && members.some((m) => m.jerseyNumber === f.jerseyNumber)) {
      throw new BadRequestException("This jersey number is already assigned in this team.");
    }
    const now = new Date().toISOString();
    const member: TeamMember = {
      id: `mem_${Date.now().toString(36)}_${randomBytes(3).toString("hex")}`,
      teamId,
      userId: undefined,
      name: f.name,
      email: f.email,
      phone: f.phone,
      jerseyNumber: f.jerseyNumber || undefined,
      position: f.position,
      shirtSize: f.shirtSize,
      chestSize: f.chestSize,
      waistSize: f.waistSize,
      role: f.role || "MEMBER",
      status: "ACTIVE",
      source,
      sizeCollectedAt: f.shirtSize ? now : undefined,
      createdAt: now,
    };
    members.push(member);
    membersByTeam.set(teamId, members);
    const team = teams.get(teamId);
    if (team) {
      team.updatedAt = now;
      teams.set(teamId, team);
    }
    return member;
  }

  async addMember(teamId: string, actor: Actor, input: TeamInput) {
    this.managed(teamId, actor);
    const member = this.insertMember(teamId, input, "MANAGER");
    // A manager may link a roster entry to an account (so that player can see the team).
    const userId = clean(input.userId, 60);
    if (userId) {
      member.userId = userId;
      membersByTeam.touch(teamId);
    }
    return { success: true, data: member };
  }

  async updateMember(teamId: string, memberId: string, actor: Actor, input: TeamInput) {
    const team = this.viewable(teamId, actor);
    const members = membersByTeam.get(teamId) ?? [];
    const member = members.find((m) => m.id === memberId);
    if (!member) throw new NotFoundException("Player not found.");
    const manager = this.isManager(team, actor);
    if (!manager && member.userId !== actor.id) {
      throw new ForbiddenException("You can only update your own sizes.");
    }
    const f = this.memberFields(input);
    if (manager) {
      if (f.name !== undefined) {
        if (f.name.length < 2) throw new BadRequestException("Player name is required.");
        member.name = f.name;
      }
      if (f.email !== undefined) member.email = f.email;
      if (f.phone !== undefined) member.phone = f.phone;
      if (f.position !== undefined) member.position = f.position;
      if (f.role !== undefined) member.role = f.role;
      if (f.jerseyNumber !== undefined) {
        if (f.jerseyNumber && members.some((m) => m.id !== memberId && m.jerseyNumber === f.jerseyNumber)) {
          throw new BadRequestException("This jersey number is already assigned in this team.");
        }
        member.jerseyNumber = f.jerseyNumber || undefined;
      }
    }
    // Sizes: the manager or the player themself.
    if (f.shirtSize !== undefined) {
      member.shirtSize = f.shirtSize;
      member.sizeCollectedAt = new Date().toISOString();
    }
    if (f.chestSize !== undefined) member.chestSize = f.chestSize;
    if (f.waistSize !== undefined) member.waistSize = f.waistSize;
    membersByTeam.touch(teamId);
    return { success: true, data: member };
  }

  async removeMember(teamId: string, memberId: string, actor: Actor) {
    this.managed(teamId, actor);
    const members = membersByTeam.get(teamId) ?? [];
    const idx = members.findIndex((m) => m.id === memberId);
    if (idx === -1) throw new NotFoundException("Player not found.");
    members.splice(idx, 1);
    membersByTeam.set(teamId, members);
    return { success: true, message: "Player removed." };
  }

  // ── size collection link ─────────────────────────────────────────────────
  async shareSizeCollectionLink(teamId: string, actor: Actor) {
    const team = this.managed(teamId, actor);
    // One live link per team: issuing a new one revokes the old.
    for (const [token, link] of Array.from(sizeLinks.entries())) {
      if (link.teamId === teamId) sizeLinks.delete(token);
    }
    const token = randomBytes(24).toString("base64url");
    const now = new Date();
    const link: SizeLink = {
      token,
      teamId,
      createdBy: actor.id,
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + LINK_DAYS * 24 * 60 * 60 * 1000).toISOString(),
    };
    sizeLinks.set(token, link);
    return { success: true, data: { teamId: team.id, link: `/collect-sizes/${token}`, token, expiresAt: link.expiresAt } };
  }

  async revokeSizeCollectionLink(teamId: string, actor: Actor) {
    this.managed(teamId, actor);
    let revoked = 0;
    for (const [token, link] of Array.from(sizeLinks.entries())) {
      if (link.teamId === teamId) {
        sizeLinks.delete(token);
        revoked++;
      }
    }
    return { success: true, data: { revoked } };
  }

  private liveLink(token: string) {
    const link = typeof token === "string" && token.length >= 20 ? sizeLinks.get(token) : undefined;
    if (!link) throw new NotFoundException("This size link is not valid.");
    if (Date.parse(link.expiresAt) < Date.now()) throw new GoneException("This size link has expired. Ask your team manager for a new one.");
    const team = teams.get(link.teamId);
    if (!team || team.status !== "ACTIVE") throw new GoneException("This team is no longer collecting sizes.");
    return { link, team };
  }

  /** Public: what a player sees when opening the link. No other players' details. */
  async sizeCollectionInfo(token: string) {
    const { link, team } = this.liveLink(token);
    const members = membersByTeam.get(team.id) ?? [];
    return {
      data: {
        teamName: team.name,
        sport: team.sport,
        primaryColour: team.primaryColour,
        secondaryColour: team.secondaryColour,
        logoUrl: team.logoUrl,
        expiresAt: link.expiresAt,
        takenJerseyNumbers: members.map((m) => m.jerseyNumber).filter(Boolean),
        sizes: Array.from(SIZES),
      },
    };
  }

  /** Public: a player submits their own name, number and size. */
  async submitSize(token: string, input: TeamInput) {
    const { team } = this.liveLink(token);
    if (!clean(input.shirtSize, 4)) throw new BadRequestException("Choose a shirt size.");
    // Only player-owned fields are accepted from the public form.
    const member = this.insertMember(
      team.id,
      {
        name: input.name,
        email: input.email,
        jerseyNumber: input.jerseyNumber,
        position: input.position,
        shirtSize: input.shirtSize,
        chestSize: input.chestSize,
        waistSize: input.waistSize,
      },
      "SIZE_LINK",
    );
    return {
      success: true,
      data: { name: member.name, jerseyNumber: member.jerseyNumber, shirtSize: member.shirtSize },
      message: `Thanks, ${member.name}. Your size is recorded for ${team.name}.`,
    };
  }

  /** Admin overview. */
  allTeamsForStaff() {
    return Array.from(teams.values()).map((t) => ({
      ...t,
      memberCount: (membersByTeam.get(t.id) ?? []).length,
    }));
  }

  private slugify(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60);
  }
}
