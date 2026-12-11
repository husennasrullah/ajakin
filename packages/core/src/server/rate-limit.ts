/**
 * Fixed-window rate limiter kept in process memory. On serverless hosts each
 * instance has its own counters, so this only blunts casual spam; move it to
 * a shared store (e.g. Upstash Redis or a Postgres table) before launch.
 */
export function createRateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return function allow(key: string, now = Date.now()): boolean {
    const hit = hits.get(key);
    if (!hit || hit.resetAt <= now) {
      if (hits.size > 10_000) {
        for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
      }
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }
    hit.count += 1;
    return hit.count <= limit;
  };
}
