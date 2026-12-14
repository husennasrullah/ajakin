import { NextResponse } from "next/server";
import { getStore, joinBill } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";
export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const limited = rateLimited(req, "write"); if (limited) return limited;
  try { const { slug } = await ctx.params; const body = await readJson(req); return NextResponse.json(await joinBill(getStore(), slug, { name: body.name, participantToken: body.participantToken, amount: body.amount }), { status: 201 }); }
  catch (err) { return errorResponse(err); }
}
