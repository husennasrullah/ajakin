import { NextResponse } from "next/server";
import { getStore, joinSignup } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";
export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const limited = await rateLimited(req, "write"); if (limited) return limited;
  try { const { slug } = await ctx.params; const body = await readJson(req); return NextResponse.json(await joinSignup(getStore(), slug, { name: body.name, friendName: body.friendName, participantToken: body.participantToken }), { status: 201 }); }
  catch (err) { return errorResponse(err); }
}
