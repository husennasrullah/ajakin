import { NextResponse } from "next/server";
import { getStore, updateBillSettings } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";

export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const limited = await rateLimited(req, "write");
  if (limited) return limited;
  try {
    const { slug } = await ctx.params;
    const body = await readJson(req);
    await updateBillSettings(getStore(), slug, body.adminToken, {
      total: body.total,
      target: body.target,
      taxPercent: body.taxPercent,
      servicePercent: body.servicePercent,
      discount: body.discount,
      payTo: body.payTo,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
