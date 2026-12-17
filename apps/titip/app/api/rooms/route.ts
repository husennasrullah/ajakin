import { NextResponse } from "next/server";
import { createListRoom, getStore } from "@bareng/core/server";
import { errorResponse, rateLimited, readJson } from "@/lib/api";

/** Create a Titip list. Returns the public slug and the secret admin token. */
export async function POST(req: Request) {
  const limited = await rateLimited(req, "create");
  if (limited) return limited;
  try {
    const body = await readJson(req);
    const result = await createListRoom(getStore(), {
      title: body.title,
      shopper: body.shopper,
      store: body.store,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
