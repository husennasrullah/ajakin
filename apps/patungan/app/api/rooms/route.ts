import { NextResponse } from "next/server";
import { createBillRoom, getStore } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";
export async function POST(req: Request) {
  const limited = await rateLimited(req, "create"); if (limited) return limited;
  try { const body = await readJson(req); return NextResponse.json(await createBillRoom(getStore(), { title: body.title, mode: body.mode, adminName: body.adminName, total: body.total, target: body.target, fixedAmount: body.fixedAmount, taxPercent: body.taxPercent, servicePercent: body.servicePercent, tax: body.tax, service: body.service, discount: body.discount, payTo: body.payTo }), { status: 201 }); }
  catch (err) { return errorResponse(err); }
}
