import { NextResponse } from "next/server";
import { getStore, removeSignupSeat } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";
export async function DELETE(req: Request, ctx: { params: Promise<{ slug: string; seatId: string }> }) {
  const limited = await rateLimited(req, "write"); if (limited) return limited;
  try { const { slug, seatId } = await ctx.params; const body = await readJson(req); await removeSignupSeat(getStore(), slug, seatId, { adminToken: body.adminToken, participantToken: body.participantToken }); return NextResponse.json({ ok: true }); }
  catch (err) { return errorResponse(err); }
}
