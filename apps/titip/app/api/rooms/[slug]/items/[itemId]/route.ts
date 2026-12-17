import { NextResponse } from "next/server";
import { getStore, removeItem, setItemBought, setItemUnavailable } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";

type Ctx = { params: Promise<{ slug: string; itemId: string }> };

/** Shopper ticks an item as bought, or marks it as not at the store (or undoes either). */
export async function PATCH(req: Request, ctx: Ctx) {
  const limited = await rateLimited(req, "write");
  if (limited) return limited;
  try {
    const { slug, itemId } = await ctx.params;
    const body = await readJson(req);
    if ("unavailable" in body) await setItemUnavailable(getStore(), slug, body.adminToken, itemId, body.unavailable);
    else await setItemBought(getStore(), slug, body.adminToken, itemId, body.bought);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Owner removes their own item; the admin may remove any. */
export async function DELETE(req: Request, ctx: Ctx) {
  const limited = await rateLimited(req, "write");
  if (limited) return limited;
  try {
    const { slug, itemId } = await ctx.params;
    const body = await readJson(req);
    await removeItem(getStore(), slug, itemId, {
      participantToken: body.participantToken,
      adminToken: body.adminToken,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
