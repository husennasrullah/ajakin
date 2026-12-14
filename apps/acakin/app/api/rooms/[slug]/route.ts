import { NextResponse } from "next/server";
import { getRoomSnapshot, getStore } from "@bareng/core/server";
import { errorResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await ctx.params;
    const snapshot = await getRoomSnapshot(getStore(), slug, "draw");
    if (!snapshot) return NextResponse.json({ error: "Acakan tidak ditemukan." }, { status: 404 });
    return NextResponse.json(snapshot, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return errorResponse(err);
  }
}
