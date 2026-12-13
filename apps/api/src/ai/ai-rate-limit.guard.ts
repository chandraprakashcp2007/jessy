import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable } from "@nestjs/common";

/**
 * Simple sliding-window rate limit for customer AI endpoints, per authenticated
 * user (or IP for anonymous callers). Default 12 requests per minute; override
 * with AI_RATE_LIMIT_PER_MINUTE. This is a burst limit, separate from the daily
 * quotas enforced in ProviderStore.consumeQuota().
 */
@Injectable()
export class AiRateLimitGuard implements CanActivate {
  private readonly windowMs = 60_000;
  private readonly max = parseInt(process.env["AI_RATE_LIMIT_PER_MINUTE"] ?? "12", 10) || 12;
  private readonly hits = new Map<string, number[]>();

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user?: { id?: string }; ip?: string }>();
    const key = request.user?.id ?? request.ip ?? "anonymous";
    const now = Date.now();
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);

    if (recent.length >= this.max) {
      throw new HttpException(
        `Too many AI requests. Wait a moment and try again (limit: ${this.max} per minute).`,
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    recent.push(now);
    this.hits.set(key, recent);
    return true;
  }
}
