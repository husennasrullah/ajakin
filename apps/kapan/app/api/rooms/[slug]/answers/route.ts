import { NextResponse } from "next/server";
import { getStore, submitAvailability } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";

/** Save (or update) one participant's availability. */
export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const limited = await rateLimited(req, "write");
  if (limited) return limited;
  try {
    const { slug } = await ctx.params;
    const body = await readJson(req);
    const result = await submitAvailability(getStore(), slug, {
      participantToken: body.participantToken,
      name: body.name,
      answers: body.answers,
    });
    return NextResponse.json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
