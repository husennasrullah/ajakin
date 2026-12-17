import { NextResponse } from "next/server";
import { RoomError, allowRequest } from "@bareng/core/server";

const STATUS: Record<RoomError["code"], number> = {
  invalid: 400,
  forbidden: 403,
  not_found: 404,
  closed: 409,
  full: 409,
};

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

export async function rateLimited(req: Request, kind: "create" | "write"): Promise<NextResponse | null> {
  try {
    if (await allowRequest(clientIp(req), kind)) return null;
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Layanan sedang sibuk. Coba lagi sebentar ya." }, { status: 503 });
  }
  return NextResponse.json({ error: "Kebanyakan permintaan. Tunggu sebentar ya." }, { status: 429 });
}
