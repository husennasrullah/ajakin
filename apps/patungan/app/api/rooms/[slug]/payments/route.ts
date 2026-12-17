import { NextResponse } from "next/server";
import { getStore, setBillPayment } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";
export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const limited = await rateLimited(req, "write"); if (limited) return limited;
  try { const { slug } = await ctx.params; const body = await readJson(req); await setBillPayment(getStore(), slug, { participantToken: body.participantToken, adminToken: body.adminToken, participantId: body.participantId, status: body.status }); return NextResponse.json({ ok: true }); }
  catch (err) { return errorResponse(err); }
}
