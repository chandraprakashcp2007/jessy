import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { AuthService } from "./auth.service";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly authService: AuthService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env["JWT_SECRET"] || "change-me-in-production",
    });
  }

  async validate(payload: any) {
    // In production, lookup the user by ID and verify it still exists and is active.
    const user = await this.authService.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException("User no longer exists.");
    }
    return {
      id: payload.sub,
      email: payload.email,
      // The stored role, not the token claim, so a role change applies immediately.
      role: (user as { role?: string }).role ?? payload.role,
    };
  }
}
