import { TRPCError } from '@trpc/server';
import { redis } from '@devvit/web/server';

export type RateLimitRule = {
  action: string;
  limit: number;
  windowSeconds: number;
};

function rateLimitKey(action: string, username: string, windowBucket: number): string {
  return `pinit:ratelimit:${action}:${username.toLowerCase()}:${windowBucket}`;
}

/**
 * Fixed-window counter backed by Redis incrBy/expire (the only primitives
 * available in this environment). Throws TOO_MANY_REQUESTS once a caller
 * exceeds `rule.limit` calls within the current `rule.windowSeconds` window.
 */
export async function enforceRateLimit(username: string, rule: RateLimitRule): Promise<void> {
  const windowBucket = Math.floor(Date.now() / 1000 / rule.windowSeconds);
  const key = rateLimitKey(rule.action, username, windowBucket);

  const count = await redis.incrBy(key, 1);
  if (count === 1) {
    await redis.expire(key, rule.windowSeconds);
  }

  if (count > rule.limit) {
    throw new TRPCError({
      code: 'TOO_MANY_REQUESTS',
      message: `Too many requests for "${rule.action}". Please slow down and try again shortly.`,
    });
  }
}
