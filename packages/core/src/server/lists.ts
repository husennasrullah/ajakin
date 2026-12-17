import {
  ITEM_KIND,
  ITEM_NAME_MAX,
  ITEM_NOTE_MAX,
  MAX_ITEMS,
  QTY_MAX,
  STORE_MAX,
} from "../list";
import type { ListConfig, PublicEntry } from "../types";
import { createRoomWithAdmin } from "./create-room";
import { LIMITS, RoomError, cleanText, requireRoom } from "./rooms";
import type { RoomStore, StoredRoom } from "./store";
import { generateSlug, generateToken, hashToken, tokenMatches } from "./tokens";

function requireList(room: StoredRoom): void {
  if (room.type !== "list") throw new RoomError("invalid", "Jenis daftar tidak cocok.");
}

function isAdmin(room: StoredRoom, adminToken: unknown): boolean {
  return typeof adminToken === "string" && tokenMatches(adminToken, room.adminTokenHash);
}

function cleanQty(value: unknown): number {
  if (value === undefined || value === null || value === "") return 1;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > QTY_MAX) {
    throw new RoomError("invalid", `Jumlah harus 1 sampai ${QTY_MAX}.`);
  }
  return value;
}

async function findItem(store: RoomStore, room: StoredRoom, itemId: unknown): Promise<PublicEntry> {
  const entries = await store.listEntries(room.id);
  const item = typeof itemId === "string" ? entries.find((e) => e.kind === ITEM_KIND && e.key === itemId) : undefined;
  if (!item) throw new RoomError("not_found", "Barang itu sudah tidak ada di daftar.");
  return item;
}

// ---------------------------------------------------------------------------

export interface CreateListInput {
  title: unknown;
  /** Name of whoever is going shopping (the creator, by default). */
  shopper?: unknown;
  /** Where they are going. */
  store?: unknown;
}

export async function createListRoom(
  store: RoomStore,
  input: CreateListInput,
): Promise<{ slug: string; adminToken: string }> {
  const title = cleanText(input.title, LIMITS.titleMax, "Judul daftar", true)!;
  const shopper = cleanText(input.shopper, LIMITS.nameMax, "Nama pembeli", false);
  const place = cleanText(input.store, STORE_MAX, "Tempat belanja", false);
  const config: ListConfig = { ...(shopper ? { shopper } : {}), ...(place ? { store: place } : {}) };

  return createRoomWithAdmin(store, { type: "list", title, description: null, config: { ...config } });
}

export interface AddItemInput {
  /** Token from a previous action on this device; absent the first time. */
  participantToken?: unknown;
  /** Who is asking; also renames the participant if it changed. */
  name: unknown;
  item: unknown;
  qty?: unknown;
  note?: unknown;
}

/** Add one item. Each item is its own entry, so many people can add at once without overwriting each other. */
export async function addItem(
  store: RoomStore,
  slug: string,
  input: AddItemInput,
): Promise<{ participantId: string; participantToken: string; itemId: string }> {
  const room = await requireRoom(store, slug);
  requireList(room);
  if (room.status !== "open") throw new RoomError("closed", "Daftar ini sudah ditutup.");

  const name = cleanText(input.name, LIMITS.nameMax, "Nama", true)!;
  const itemName = cleanText(input.item, ITEM_NAME_MAX, "Nama barang", true)!;
  const note = cleanText(input.note, ITEM_NOTE_MAX, "Catatan", false);
  const qty = cleanQty(input.qty);

  const [participants, entries] = await Promise.all([store.listParticipants(room.id), store.listEntries(room.id)]);
  if (entries.filter((e) => e.kind === ITEM_KIND).length >= MAX_ITEMS) {
    throw new RoomError("full", `Daftar ini sudah penuh (maksimal ${MAX_ITEMS} barang).`);
  }

  let token = typeof input.participantToken === "string" && input.participantToken ? input.participantToken : null;
  const existing = token ? participants.find((p) => tokenMatches(token!, p.tokenHash)) : undefined;
  if (!existing) {
    if (participants.length >= LIMITS.participantsMax) {
      throw new RoomError("full", "Daftar ini sudah mencapai batas peserta.");
    }
    token = generateToken();
  }

  const participant = await store.upsertParticipant(room.id, hashToken(token!), name);
  const itemId = generateSlug(8);
  await store.putEntry(room.id, participant.id, ITEM_KIND, {
    key: itemId,
    payload: { name: itemName, qty, ...(note ? { note } : {}), bought: false },
  });
  return { participantId: participant.id, participantToken: token!, itemId };
}

/** Shopper (admin) ticks an item as bought or puts it back. Still allowed after the list is closed. */
export async function setItemBought(
  store: RoomStore,
  slug: string,
  adminToken: unknown,
  itemId: unknown,
  bought: unknown,
): Promise<void> {
  const room = await requireRoom(store, slug);
  requireList(room);
  if (!isAdmin(room, adminToken)) throw new RoomError("forbidden", "Cuma pembeli yang bisa menandai barang.");
  if (typeof bought !== "boolean") throw new RoomError("invalid", "Status tidak valid.");
  const item = await findItem(store, room, itemId);
  // Bought and unavailable exclude each other.
  await store.updateEntryPayload(room.id, ITEM_KIND, item.key, {
    ...item.payload,
    bought,
    ...(bought ? { unavailable: false } : {}),
  });
}

/** Shopper (admin) marks an item as not found at the store, or undoes it. Still allowed after the list is closed. */
export async function setItemUnavailable(
  store: RoomStore,
  slug: string,
  adminToken: unknown,
  itemId: unknown,
  unavailable: unknown,
): Promise<void> {
  const room = await requireRoom(store, slug);
  requireList(room);
  if (!isAdmin(room, adminToken)) throw new RoomError("forbidden", "Cuma pembeli yang bisa menandai barang.");
  if (typeof unavailable !== "boolean") throw new RoomError("invalid", "Status tidak valid.");
  const item = await findItem(store, room, itemId);
  await store.updateEntryPayload(room.id, ITEM_KIND, item.key, {
    ...item.payload,
    unavailable,
    ...(unavailable ? { bought: false } : {}),
  });
}

export interface RemoveItemInput {
  participantToken?: unknown;
  adminToken?: unknown;
}

/** The owner may remove their own item until it is bought; the admin may remove any. */
export async function removeItem(
  store: RoomStore,
  slug: string,
  itemId: unknown,
  input: RemoveItemInput,
): Promise<void> {
  const room = await requireRoom(store, slug);
  requireList(room);
  if (room.status !== "open") throw new RoomError("closed", "Daftar ini sudah ditutup.");
  const item = await findItem(store, room, itemId);

  if (!isAdmin(room, input.adminToken)) {
    const participants = await store.listParticipants(room.id);
    const owner = participants.find((p) => p.id === item.participantId);
    const token = input.participantToken;
    if (!owner || typeof token !== "string" || !tokenMatches(token, owner.tokenHash)) {
      throw new RoomError("forbidden", "Kamu cuma bisa menghapus titipanmu sendiri.");
    }
    if (item.payload.bought === true) throw new RoomError("invalid", "Barang ini sudah dibeli.");
  }
  await store.deleteEntry(room.id, ITEM_KIND, item.key);
}

/** Admin only: stop taking new items (`closed: true`) or take them again. */
export async function setListClosed(
  store: RoomStore,
  slug: string,
  adminToken: unknown,
  closed: unknown,
): Promise<void> {
  const room = await requireRoom(store, slug);
  requireList(room);
  if (!isAdmin(room, adminToken)) throw new RoomError("forbidden", "Link admin tidak valid.");
  if (typeof closed !== "boolean") throw new RoomError("invalid", "Status tidak valid.");
  await store.updateRoom(room.id, { status: closed ? "closed" : "open" });
}
