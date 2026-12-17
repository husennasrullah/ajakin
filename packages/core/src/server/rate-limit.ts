import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { hashToken } from "./tokens";

/** Local fallback for development without Supabase. */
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

const createLocal = createRateLimiter(10, 60 * 60 * 1000);
const writeLocal = createRateLimiter(60, 60 * 1000);
let db: SupabaseClient | undefined;

/** One atomic counter in Supabase is shared by every serverless instance. */
export async function allowRequest(ip: string, kind: "create" | "write"): Promise<boolean> {
  const limit = kind === "create" ? 10 : 60;
  const windowSeconds = kind === "create" ? 3600 : 60;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return (kind === "create" ? createLocal : writeLocal)(ip);
  db ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db.rpc("consume_rate_limit", {
    p_bucket: kind,
    p_key: hashToken(ip),
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) throw new Error(`Rate limiter unavailable: ${error.message}`);
  if (typeof data !== "boolean") throw new Error("Rate limiter returned an invalid result");
  return data;
}
