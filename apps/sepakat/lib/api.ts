import { NextResponse } from "next/server";
import { RoomError, createRateLimiter } from "@bareng/core/server";

const STATUS: Record<RoomError["code"], number> = {
  invalid: 400,
  forbidden: 403,
  not_found: 404,
  closed: 409,
  full: 409,
};

/** Turn thrown errors into JSON responses; unexpected ones are logged, not leaked. */
export function errorResponse(err: unknown): NextResponse {
  if (err instanceof RoomError) {
    return NextResponse.json({ error: err.message, code: err.code }, { status: STATUS[err.code] });
  }
  console.error(err);
  return NextResponse.json({ error: "Ada yang error di server. Coba lagi sebentar." }, { status: 500 });
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await req.json();
    if (body && typeof body === "object" && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {
    // fall through
  }
  throw new RoomError("invalid", "Permintaan tidak valid.");
}

function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

const createLimiter = createRateLimiter(10, 60 * 60 * 1000); // 10 polls / hour / IP
const writeLimiter = createRateLimiter(60, 60 * 1000); // 60 writes / minute / IP

export function rateLimited(req: Request, kind: "create" | "write"): NextResponse | null {
  const allow = kind === "create" ? createLimiter : writeLimiter;
  if (allow(clientIp(req))) return null;
  return NextResponse.json({ error: "Kebanyakan permintaan. Tunggu sebentar ya." }, { status: 429 });
}
