import { NextResponse } from "next/server";
import { getStore, removeBillPerson } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";

export async function DELETE(req: Request, ctx: { params: Promise<{ slug: string; participantId: string }> }) {
  const limited = await rateLimited(req, "write");
  if (limited) return limited;
  try {
    const { slug, participantId } = await ctx.params;
    const body = await readJson(req);
    await removeBillPerson(getStore(), slug, body.adminToken, participantId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
