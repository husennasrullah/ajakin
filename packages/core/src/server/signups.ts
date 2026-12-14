import { isISODate, todayWIB } from "../dates";
import { SEAT_KIND, signupSeats, type SignupConfig } from "../signup";
import { isTime } from "../slots";
import { createRoomWithAdmin } from "./create-room";
import { LIMITS, RoomError, cleanText, requireRoom } from "./rooms";
import type { RoomStore, StoredRoom } from "./store";
import { generateToken, hashToken, tokenMatches } from "./tokens";

const MAX_SEATS = 400;

function requireSignup(room: StoredRoom): SignupConfig {
  if (room.type !== "signup") throw new RoomError("not_found", "Daftar Ikutan tidak ditemukan.");
  return room.config as unknown as SignupConfig;
}

function isAdmin(room: StoredRoom, token: unknown): boolean {
  return typeof token === "string" && tokenMatches(token, room.adminTokenHash);
}

export async function createSignupRoom(store: RoomStore, input: {
  title: unknown; quota: unknown; date?: unknown; time?: unknown; place?: unknown; fee?: unknown;
}, now: Date = new Date()): Promise<{ slug: string; adminToken: string }> {
  const title = cleanText(input.title, LIMITS.titleMax, "Judul kegiatan", true)!;
  if (typeof input.quota !== "number" || !Number.isInteger(input.quota) || input.quota < 1 || input.quota > 200) {
    throw new RoomError("invalid", "Kuota harus 1 sampai 200 orang.");
  }
  const config: SignupConfig = { quota: input.quota };
  if (input.date !== undefined && input.date !== null && input.date !== "") {
    if (typeof input.date !== "string" || !isISODate(input.date) || input.date < todayWIB(now)) throw new RoomError("invalid", "Tanggal kegiatan tidak valid.");
    config.date = input.date;
  }
  if (input.time !== undefined && input.time !== null && input.time !== "") {
    if (typeof input.time !== "string" || !isTime(input.time)) throw new RoomError("invalid", "Jam kegiatan tidak valid.");
    config.time = input.time;
  }
  const place = cleanText(input.place, 120, "Tempat", false);
  if (place) config.place = place;
  if (input.fee !== undefined && input.fee !== null && input.fee !== "") {
    if (typeof input.fee !== "number" || !Number.isSafeInteger(input.fee) || input.fee < 0 || input.fee > 1_000_000_000) {
      throw new RoomError("invalid", "Biaya harus berupa rupiah bulat.");
    }
    config.fee = input.fee;
  }
  return createRoomWithAdmin(store, { type: "signup", title, description: null, config: { ...config } });
}

export async function joinSignup(store: RoomStore, slug: string, input: {
  name: unknown; friendName?: unknown; participantToken?: unknown;
}): Promise<{ participantId: string; participantToken: string; seatIds: string[] }> {
  const room = await requireRoom(store, slug);
  requireSignup(room);
  if (room.status !== "open") throw new RoomError("closed", "Pendaftaran sudah ditutup.");
  const name = cleanText(input.name, LIMITS.nameMax, "Namamu", true)!;
  const friendName = cleanText(input.friendName, LIMITS.nameMax, "Nama teman", false);
  if (friendName && friendName.toLowerCase() === name.toLowerCase()) throw new RoomError("invalid", "Nama teman harus berbeda dari namamu.");
  const participants = await store.listParticipants(room.id);
  const existing = typeof input.participantToken === "string"
    ? participants.find((person) => tokenMatches(input.participantToken as string, person.tokenHash))
    : undefined;
  if (!existing && participants.length >= LIMITS.participantsMax) throw new RoomError("full", "Pendaftar sudah penuh.");
  const seats = signupSeats(await store.listEntries(room.id), 0);
  const own = existing ? seats.filter((seat) => seat.participantId === existing.id) : [];
  const hasSelf = own.some((seat) => seat.payload.self === true);
  const hasFriend = own.some((seat) => seat.payload.self !== true);
  if (hasFriend && friendName) throw new RoomError("invalid", "Kamu sudah mendaftarkan satu teman.");
  if (hasSelf && !friendName) throw new RoomError("invalid", "Kamu sudah terdaftar.");
  const adding = (hasSelf ? 0 : 1) + (friendName ? 1 : 0);
  if (seats.length + adding > MAX_SEATS) throw new RoomError("full", "Daftar peserta sudah penuh.");
  const token = existing ? input.participantToken as string : generateToken();
  const person = existing && hasSelf ? existing : await store.upsertParticipant(room.id, hashToken(token), name);
  const seatIds: string[] = [];
  if (!own.length) {
    const selfId = `${person.id}:0-self`;
    const friendId = `${person.id}:1-friend`;
    await store.replaceEntries(room.id, person.id, SEAT_KIND, [
      { key: selfId, payload: { name, self: true } },
      ...(friendName ? [{ key: friendId, payload: { name: friendName, self: false } }] : []),
    ]);
    return { participantId: person.id, participantToken: token, seatIds: friendName ? [selfId, friendId] : [selfId] };
  }
  if (!hasSelf) {
    const id = `${person.id}:0-self`;
    await store.putEntry(room.id, person.id, SEAT_KIND, { key: id, payload: { name, self: true } });
    seatIds.push(id);
  }
  if (friendName) {
    const id = `${person.id}:1-friend`;
    await store.putEntry(room.id, person.id, SEAT_KIND, { key: id, payload: { name: friendName, self: false } });
    seatIds.push(id);
  }
  return { participantId: person.id, participantToken: token, seatIds };
}

export async function getSignupIdentity(store: RoomStore, slug: string, token: unknown): Promise<{ participantId: string; name: string }> {
  const room = await requireRoom(store, slug);
  requireSignup(room);
  const person = typeof token === "string" ? (await store.listParticipants(room.id)).find((p) => tokenMatches(token, p.tokenHash)) : undefined;
  if (!person) throw new RoomError("forbidden", "Link pribadimu tidak valid.");
  return { participantId: person.id, name: person.name };
}

export async function removeSignupSeat(store: RoomStore, slug: string, seatId: unknown, input: {
  adminToken?: unknown; participantToken?: unknown;
}): Promise<void> {
  const room = await requireRoom(store, slug);
  requireSignup(room);
  const seat = typeof seatId === "string" ? (await store.listEntries(room.id)).find((entry) => entry.kind === SEAT_KIND && entry.key === seatId) : undefined;
  if (!seat) throw new RoomError("not_found", "Nama sudah tidak ada di daftar.");
  if (!isAdmin(room, input.adminToken)) {
    const owner = (await store.listParticipants(room.id)).find((person) => person.id === seat.participantId);
    if (!owner || typeof input.participantToken !== "string" || !tokenMatches(input.participantToken, owner.tokenHash)) {
      throw new RoomError("forbidden", "Kamu hanya bisa membatalkan namamu sendiri.");
    }
  }
  await store.deleteEntry(room.id, SEAT_KIND, seat.key);
}

export async function updateSignupRoom(store: RoomStore, slug: string, token: unknown, input: {
  quota?: unknown; closed?: unknown;
}): Promise<void> {
  const room = await requireRoom(store, slug);
  const config = requireSignup(room);
  if (!isAdmin(room, token)) throw new RoomError("forbidden", "Link admin tidak valid.");
  if (input.quota === undefined && input.closed === undefined) throw new RoomError("invalid", "Tidak ada perubahan.");
  const patch: { config?: Record<string, unknown>; status?: "open" | "closed" } = {};
  if (input.quota !== undefined) {
    if (typeof input.quota !== "number" || !Number.isInteger(input.quota) || input.quota < 1 || input.quota > 200) {
      throw new RoomError("invalid", "Kuota harus 1 sampai 200 orang.");
    }
    patch.config = { ...config, quota: input.quota };
  }
  if (input.closed !== undefined) {
    if (typeof input.closed !== "boolean") throw new RoomError("invalid", "Status pendaftaran tidak valid.");
    patch.status = input.closed ? "closed" : "open";
  }
  await store.updateRoom(room.id, patch);
}
