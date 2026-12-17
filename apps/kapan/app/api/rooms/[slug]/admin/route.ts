import { NextResponse } from "next/server";
import { getStore, isRoomAdmin } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";

/** Tells the page whether the admin token it holds is valid, to show admin controls. */
export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const limited = await rateLimited(req, "write");
  if (limited) return limited;
  try {
    const { slug } = await ctx.params;
    const body = await readJson(req);
    return NextResponse.json({ admin: await isRoomAdmin(getStore(), slug, "schedule", body.adminToken) });
  } catch (err) {
    return errorResponse(err);
  }
}
