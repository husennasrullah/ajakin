import { NextResponse } from "next/server";
import { createScheduleRoom, getStore } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";

/** Create a Kapan Nih? event. Returns the public slug and the secret admin token. */
export async function POST(req: Request) {
  const limited = await rateLimited(req, "create");
  if (limited) return limited;
  try {
    const body = await readJson(req);
    const result = await createScheduleRoom(getStore(), {
      title: body.title,
      description: body.description,
      dates: body.dates,
      times: body.times,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
