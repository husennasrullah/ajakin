import { createMemoryStore } from "./memory-store";
import type { RoomStore } from "./store";
import { createSupabaseStore } from "./supabase-store";

export * from "./store";
export * from "./create-room";
export * from "./rooms";
export * from "./polls";
export * from "./lists";
export * from "./draws";
export * from "./bills";
export * from "./signups";
export * from "./tokens";
export { createRateLimiter, allowRequest } from "./rate-limit";
export { createMemoryStore } from "./memory-store";
export { createSupabaseStore } from "./supabase-store";

let cached: RoomStore | undefined;

/**
 * Supabase when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set; otherwise
 * the in-memory store, which is refused in production unless
 * ALLOW_MEMORY_STORE=1 (data would vanish on every restart).
 */
export function getStore(env: NodeJS.ProcessEnv = process.env): RoomStore {
  if (cached) return cached;
  const url = env.SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) {
    cached = createSupabaseStore(url, key);
  } else if (env.NODE_ENV !== "production" || env.ALLOW_MEMORY_STORE === "1") {
    console.warn("[bareng] Supabase belum dikonfigurasi: memakai penyimpanan memori (data hilang saat restart).");
    cached = createMemoryStore();
  } else {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in production");
  }
  return cached;
}
