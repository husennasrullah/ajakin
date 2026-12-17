import { NextResponse } from "next/server";
import { getStore, removeBillItem } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";
export async function DELETE(req: Request, ctx: { params: Promise<{ slug: string; itemId: string }> }) {
  const limited = await rateLimited(req, "write"); if (limited) return limited;
  try { const { slug, itemId } = await ctx.params; const body = await readJson(req); await removeBillItem(getStore(), slug, body.adminToken ?? body.participantToken, itemId); return NextResponse.json({ ok: true }); }
  catch (err) { return errorResponse(err); }
}
