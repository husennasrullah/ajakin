import { NextResponse } from "next/server";
import { createPollRoom, getStore } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";

/** Create a Sepakat poll. Returns the public slug and the secret admin token. */
export async function POST(req: Request) {
  const limited = await rateLimited(req, "create");
  if (limited) return limited;
  try {
    const body = await readJson(req);
    const result = await createPollRoom(getStore(), {
      title: body.title,
      options: body.options,
      multi: body.multi,
      allowAdd: body.allowAdd,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
