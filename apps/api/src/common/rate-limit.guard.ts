import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable, SetMetadata } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";

/**
 * Small fixed-window rate limiter for public, unauthenticated endpoints (login, contact,
 * newsletter, size links). In-process: with several API instances each one counts
 * separately, which still bounds abuse. Put a shared limiter (e.g. at the edge) in front
 * for stricter guarantees.
 */
export const RATE_LIMIT = "spized:rate-limit";
export const RateLimit = (limit: number, windowSeconds: number) =>
  SetMetadata(RATE_LIMIT, { limit, windowMs: windowSeconds * 1000 });

const hits = new Map<string, { count: number; resetAt: number }>();
let lastSweep = Date.now();

/**
 * The caller's address. Client-supplied forwarding headers are spoofable, so they are
 * only believed when they come from the trusted web proxy (X-Spized-Proxy-Key matches
 * PROXY_SHARED_SECRET) or, for local testing, outside production.
 */
export function clientIp(req: Request) {
  const secret = process.env["PROXY_SHARED_SECRET"];
  const header = (name: string) => {
    const v = req.headers[name];
    return (Array.isArray(v) ? v[0] : v)?.split(",")[0]?.trim();
  };
  if (secret && secret.length >= 16 && header("x-spized-proxy-key") === secret) {
    const viaProxy = header("x-spized-client-ip");
    if (viaProxy) return viaProxy;
  }
  if (process.env["NODE_ENV"] !== "production") {
    const forwarded = header("x-forwarded-for");
    if (forwarded) return forwarded;
  }
  return req.socket?.remoteAddress || req.ip || "unknown";
}

@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const rule = this.reflector.getAllAndOverride<{ limit: number; windowMs: number }>(RATE_LIMIT, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!rule) return true;
    if (process.env["RATE_LIMIT_DISABLED"] === "true" && process.env["NODE_ENV"] !== "production") return true;
    const req = context.switchToHttp().getRequest<Request>();
    const now = Date.now();
    if (now - lastSweep > 60_000) {
      for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key);
      lastSweep = now;
    }
    const key = `${context.getClass().name}.${context.getHandler().name}:${clientIp(req)}`;
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + rule.windowMs });
      return true;
    }
    entry.count++;
    if (entry.count > rule.limit) {
      const retry = Math.ceil((entry.resetAt - now) / 1000);
      context.switchToHttp().getResponse().setHeader("Retry-After", String(retry));
      throw new HttpException(`Too many requests. Try again in ${retry} seconds.`, HttpStatus.TOO_MANY_REQUESTS);
    }
    return true;
  }
}
