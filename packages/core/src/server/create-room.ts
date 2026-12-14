import type { NewRoom, RoomStore } from "./store";
import { generateSlug, generateToken, hashToken } from "./tokens";

/** Create a room with a unique public slug and a private admin token. */
export async function createRoomWithAdmin(
  store: RoomStore,
  input: Omit<NewRoom, "slug" | "adminTokenHash">,
): Promise<{ slug: string; adminToken: string }> {
  const adminToken = generateToken();
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const room = await store.createRoom({ ...input, slug: generateSlug(), adminTokenHash: hashToken(adminToken) });
      return { slug: room.slug, adminToken };
    } catch (err) {
      if (err instanceof Error && err.message === "slug_taken") continue;
      throw err;
    }
  }
  throw new Error("Could not allocate a unique slug");
}
