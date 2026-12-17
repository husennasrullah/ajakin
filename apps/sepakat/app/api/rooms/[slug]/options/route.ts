import { NextResponse } from "next/server";
import { addPollOption, getStore } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";

/** Add an option: anyone if the poll allows it, otherwise the admin only. */
export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const limited = await rateLimited(req, "write");
  if (limited) return limited;
  try {
    const { slug } = await ctx.params;
    const body = await readJson(req);
    const option = await addPollOption(getStore(), slug, { adminToken: body.adminToken, label: body.label });
    return NextResponse.json(option, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
