import { Injectable, UnauthorizedException, ConflictException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";

// In production, import PrismaClient from @prisma/client and use real models.
// This stub keeps the module self-contained and clearly labelled for the missing DB wiring.
interface UserRecord {
  id: string;
  email: string;
  passwordHash?: string;
  firstName: string;
  lastName: string;
  role: string;
  language: string;
  status: string;
  refreshTokens: Set<string>;
}

// Demo user store for local development without a running database.
// Replace with real Prisma queries before production.
const DEMO_USERS = new Map<string, UserRecord & { refreshTokens: Set<string> }>();

@Injectable()
export class AuthService {
  constructor(private readonly jwtService: JwtService) {
    // Seed a demo admin + customer so the API is usable without a database. Never in
    // production: the passwords are public in this repository.
    const env = process.env as Record<string, string | undefined>;
    if (env["NODE_ENV"] === "production" && env["SEED_DEMO_ACCOUNTS"] !== "true") return;
    DEMO_USERS.set("admin@spized.in", {
      id: "usr_admin",
      email: "admin@spized.in",
      passwordHash: bcrypt.hashSync("admin123", 12),
      firstName: "Arjun",
      lastName: "Sharma",
      role: "SUPER_ADMIN",
      language: "en-IN",
      status: "ACTIVE",
      refreshTokens: new Set<string>(),
    });
    DEMO_USERS.set("vijay@sportsclub.in", {
      id: "usr_customer",
      email: "vijay@sportsclub.in",
      passwordHash: bcrypt.hashSync("customer123", 12),
      firstName: "Vijay",
      lastName: "Kumar",
      role: "CUSTOMER",
      language: "en-IN",
      status: "ACTIVE",
      refreshTokens: new Set<string>(),
    });
  }

  async register(dto: { email: string; password: string; firstName: string; lastName: string; phone?: string; language?: string }) {
    if (DEMO_USERS.has(dto.email)) {
      throw new ConflictException("An account with this email already exists.");
    }
    if (dto.password.length < 8) {
      throw new ConflictException("Password must be at least 8 characters.");
    }
    const passwordHash = await bcrypt.hash(dto.password, 12);
    const id = `usr_${uuidv4().slice(0, 8)}`;
    const user: UserRecord & { refreshTokens: Set<string> } = {
      id,
      email: dto.email,
      passwordHash,
      firstName: dto.firstName,
      lastName: dto.lastName,
      role: "CUSTOMER",
      language: dto.language || "en-IN",
      status: "ACTIVE",
      refreshTokens: new Set<string>(),
    };
    DEMO_USERS.set(dto.email, user);
    const tokens = await this.generateTokens(user);
    return { user: this.sanitiseUser(user), ...tokens };
  }

  async validateUser(dto: { email: string; password: string }) {
    const user = DEMO_USERS.get(dto.email);
    if (!user || !user.passwordHash) {
      return null;
    }
    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      return null;
    }
    const tokens = await this.generateTokens(user);
    return { user: this.sanitiseUser(user), ...tokens };
  }

  async refreshToken(refreshToken: string) {
    // In production, verify against the stored refresh token and revoke it.
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: process.env["JWT_REFRESH_SECRET"] || "change-me-refresh-secret",
      });
      // DEMO_USERS is keyed by email, so look the user up by id.
      const user = Array.from(DEMO_USERS.values()).find(
        (candidate) => candidate.id === payload.sub
      );
      if (!user) return null;
      // Re-issue tokens
      const newAccess = this.jwtService.sign(
        { sub: user.id, email: user.email, role: user.role },
        { secret: process.env["JWT_SECRET"] || "change-me-in-production" }
      );
      const newRefresh = this.jwtService.sign(
        { sub: user.id, type: "refresh" },
        { secret: process.env["JWT_REFRESH_SECRET"] || "change-me-refresh-secret", expiresIn: "7d" }
      );
      user.refreshTokens.add(newRefresh);
      return { accessToken: newAccess, refreshToken: newRefresh };
    } catch {
      return null;
    }
  }

  async findById(id: string) {
    for (const user of DEMO_USERS.values()) {
      if (user.id === id) {
        return this.sanitiseUser(user);
      }
    }
    return null;
  }

  private async generateTokens(user: UserRecord & { refreshTokens: Set<string> }) {
    const accessToken = this.jwtService.sign(
      { sub: user.id, email: user.email, role: user.role },
      { secret: process.env["JWT_SECRET"] || "change-me-in-production" }
    );
    const refreshToken = this.jwtService.sign(
      { sub: user.id, type: "refresh" },
      { secret: process.env["JWT_REFRESH_SECRET"] || "change-me-refresh-secret", expiresIn: "7d" }
    );
    user.refreshTokens.add(refreshToken);
    return { accessToken, refreshToken };
  }

  private sanitiseUser(user: UserRecord) {
    const { passwordHash, ...safe } = user;
    return safe;
  }
}
