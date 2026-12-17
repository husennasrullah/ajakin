import { NextResponse } from "next/server";
import { createSignupRoom, getStore } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";
export async function POST(req: Request) {
  const limited = await rateLimited(req, "create"); if (limited) return limited;
  try { const body = await readJson(req); return NextResponse.json(await createSignupRoom(getStore(), { title: body.title, quota: body.quota, date: body.date, time: body.time, place: body.place, fee: body.fee }), { status: 201 }); }
  catch (err) { return errorResponse(err); }
}
