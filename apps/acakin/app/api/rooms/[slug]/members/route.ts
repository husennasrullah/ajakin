import { NextResponse } from "next/server";
import { addDrawMember, getStore } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";

export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const limited = await rateLimited(req, "write");
  if (limited) return limited;
  try {
    const { slug } = await ctx.params;
    const body = await readJson(req);
    const member = await addDrawMember(getStore(), slug, {
      name: body.name,
      wishlist: body.wishlist,
      participantToken: body.participantToken,
      adminToken: body.adminToken,
    });
    return NextResponse.json(member, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
