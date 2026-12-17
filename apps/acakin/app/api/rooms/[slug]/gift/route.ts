import { NextResponse } from "next/server";
import { getGiftAssignment, getStore } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";

export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const limited = await rateLimited(req, "write");
  if (limited) return limited;
  try {
    const { slug } = await ctx.params;
    const body = await readJson(req);
    return NextResponse.json(await getGiftAssignment(getStore(), slug, body.participantToken), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
