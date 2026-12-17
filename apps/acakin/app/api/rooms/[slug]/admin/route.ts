import { NextResponse } from "next/server";
import { getStore, isRoomAdmin } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";

export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const limited = await rateLimited(req, "write");
  if (limited) return limited;
  try {
    const { slug } = await ctx.params;
    const body = await readJson(req);
    return NextResponse.json({ admin: await isRoomAdmin(getStore(), slug, "draw", body.adminToken) });
  } catch (err) {
    return errorResponse(err);
  }
}
