import { NextResponse } from "next/server";
import { finalizePoll, getStore } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";

/** Admin only: close the poll with the leading option, or `reopen: true` to open it again. */
export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const limited = await rateLimited(req, "write");
  if (limited) return limited;
  try {
    const { slug } = await ctx.params;
    const body = await readJson(req);
    await finalizePoll(getStore(), slug, body.adminToken, body.reopen === true ? null : undefined);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
