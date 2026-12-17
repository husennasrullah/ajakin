import { NextResponse } from "next/server";
import { createDrawRoom, getStore } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";

export async function POST(req: Request) {
  const limited = await rateLimited(req, "create");
  if (limited) return limited;
  try {
    const body = await readJson(req);
    const created = await createDrawRoom(getStore(), {
      title: body.title,
      mode: body.mode,
      names: body.names,
      groupBy: body.groupBy,
      removeWinner: body.removeWinner,
      selfJoin: body.selfJoin,
      budget: body.budget,
      date: body.date,
    });
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
