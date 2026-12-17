import { NextResponse } from "next/server";
import { getStore, submitVote } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";

/** Save (or change) one participant's vote. */
export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const limited = await rateLimited(req, "write");
  if (limited) return limited;
  try {
    const { slug } = await ctx.params;
    const body = await readJson(req);
    const result = await submitVote(getStore(), slug, {
      participantToken: body.participantToken,
      name: body.name,
      optionIds: body.optionIds,
    });
    return NextResponse.json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
