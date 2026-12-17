import { NextResponse } from "next/server";
import { getStore, setListClosed } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";

/** Admin closes the list to new items, or opens it again. */
export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const limited = await rateLimited(req, "write");
  if (limited) return limited;
  try {
    const { slug } = await ctx.params;
    const body = await readJson(req);
    await setListClosed(getStore(), slug, body.adminToken, body.closed);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
