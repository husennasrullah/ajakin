import { NextResponse } from "next/server";
import { finalizeSchedule, getStore } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";

/** Admin only: lock in the final slot, or `slot: null` to reopen. */
export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const limited = await rateLimited(req, "write");
  if (limited) return limited;
  try {
    const { slug } = await ctx.params;
    const body = await readJson(req);
    await finalizeSchedule(getStore(), slug, body.adminToken, body.slot ?? null);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
