import { NextResponse } from "next/server";
import { addItem, getStore } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";

/** Add one item to the list. Returns the participant identity for this device. */
export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const limited = await rateLimited(req, "write");
  if (limited) return limited;
  try {
    const { slug } = await ctx.params;
    const body = await readJson(req);
    const result = await addItem(getStore(), slug, {
      participantToken: body.participantToken,
      name: body.name,
      item: body.item,
      qty: body.qty,
      note: body.note,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
