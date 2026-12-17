import { NextResponse } from "next/server";
import { addBillPerson, getStore, joinBill } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";

export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const limited = await rateLimited(req, "write");
  if (limited) return limited;
  try {
    const { slug } = await ctx.params;
    const body = await readJson(req);
    // With an admin token: the admin joins as payer (`self`) or adds someone else.
    const member = body.adminToken !== undefined
      ? await addBillPerson(getStore(), slug, body.adminToken, { name: body.name, amount: body.amount, self: body.self })
      : await joinBill(getStore(), slug, { name: body.name, participantToken: body.participantToken, amount: body.amount });
    return NextResponse.json(member, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
