import { afterEach, describe, expect, it, vi } from "vitest";
import { allowRequest, createRateLimiter } from "./rate-limit";

afterEach(() => vi.unstubAllEnvs());

describe("rate limiting", () => {
  it("resets a fixed window after it expires", () => {
    const allow = createRateLimiter(2, 1000);
    expect(allow("one", 0)).toBe(true);
    expect(allow("one", 100)).toBe(true);
    expect(allow("one", 200)).toBe(false);
    expect(allow("two", 200)).toBe(true);
    expect(allow("one", 1000)).toBe(true);
  });

  it("uses separate create and write limits without Supabase", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const ip = `test-${Date.now()}-${Math.random()}`;
    for (let i = 0; i < 10; i++) expect(await allowRequest(ip, "create")).toBe(true);
    expect(await allowRequest(ip, "create")).toBe(false);
    expect(await allowRequest(ip, "write")).toBe(true);
  });
});
