import { NextResponse } from "next/server";
import { getStore, removeDrawMember } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";

export async function DELETE(req: Request, ctx: { params: Promise<{ slug: string; memberId: string }> }) {
  const limited = await rateLimited(req, "write");
  if (limited) return limited;
  try {
    const { slug, memberId } = await ctx.params;
    const body = await readJson(req);
    await removeDrawMember(getStore(), slug, memberId, body.adminToken, body.participantToken);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
