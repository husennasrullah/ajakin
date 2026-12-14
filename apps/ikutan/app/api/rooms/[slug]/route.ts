import { NextResponse } from "next/server";
import { getRoomSnapshot, getStore } from "@bareng/core/server";
import { errorResponse } from "@/lib/api";
export const dynamic = "force-dynamic";
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  try { const { slug } = await ctx.params; const snapshot = await getRoomSnapshot(getStore(), slug, "signup");
    return snapshot ? NextResponse.json(snapshot, { headers: { "Cache-Control": "no-store" } }) : NextResponse.json({ error: "Daftar tidak ditemukan." }, { status: 404 }); }
  catch (err) { return errorResponse(err); }
}
