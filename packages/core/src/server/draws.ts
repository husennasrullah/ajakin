import { randomInt } from "node:crypto";
import { isISODate, todayWIB } from "../dates";
import { DRAW_KIND, GIFT_KIND, MEMBER_KIND, balancedGroups, drawMembers, giftCircle, shuffled } from "../draw";
import type { DrawConfig, DrawFinal } from "../types";
import { createRoomWithAdmin } from "./create-room";
import { LIMITS, RoomError, cleanText, requireRoom } from "./rooms";
import type { RoomStore, StoredRoom } from "./store";
import { generateSlug, generateToken, hashToken, tokenMatches } from "./tokens";

const WISHLIST_MAX = 280;
const INITIAL_NAMES_MAX = 100;
const MEMBERS_MAX = 200;

function requireDraw(room: StoredRoom): DrawConfig {
  if (room.type !== "draw") throw new RoomError("not_found", "Acakan tidak ditemukan.");
  return room.config as unknown as DrawConfig;
}

function isAdmin(room: StoredRoom, token: unknown): token is string {
  return typeof token === "string" && tokenMatches(token, room.adminTokenHash);
}

export interface CreateDrawInput {
  title: unknown;
  mode: unknown;
  names?: unknown;
  groupBy?: unknown;
  removeWinner?: unknown;
  selfJoin?: unknown;
  budget?: unknown;
  date?: unknown;
}

export async function createDrawRoom(
  store: RoomStore,
  input: CreateDrawInput,
  now: Date = new Date(),
): Promise<{ slug: string; adminToken: string }> {
  const title = cleanText(input.title, LIMITS.titleMax, "Judul acakan", true)!;
  if (input.mode !== "wheel" && input.mode !== "groups" && input.mode !== "gift") {
    throw new RoomError("invalid", "Pilih jenis acakan.");
  }
  const mode = input.mode;
  let groupBy: DrawConfig["groupBy"];
  if (mode === "groups") {
    const raw = input.groupBy;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new RoomError("invalid", "Atur jumlah kelompok.");
    const value = (raw as Record<string, unknown>).value;
    const by = (raw as Record<string, unknown>).by;
    if ((by !== "groups" && by !== "size") || !Number.isInteger(value) || (value as number) < 2 || (value as number) > 100) {
      throw new RoomError("invalid", "Jumlah kelompok atau anggota harus 2 sampai 100.");
    }
    groupBy = { by, value: value as number };
  }
  let budget: number | undefined;
  if (mode === "gift" && input.budget !== undefined && input.budget !== null && input.budget !== "") {
    if (typeof input.budget !== "number" || !Number.isInteger(input.budget) || input.budget < 0 || input.budget > 1_000_000_000) {
      throw new RoomError("invalid", "Budget harus berupa rupiah bulat.");
    }
    budget = input.budget;
  }
  let date: string | undefined;
  if (mode === "gift" && input.date !== undefined && input.date !== null && input.date !== "") {
    if (typeof input.date !== "string" || !isISODate(input.date) || input.date < todayWIB(now)) {
      throw new RoomError("invalid", "Tanggal tukar kado tidak valid.");
    }
    date = input.date;
  }
  const names = input.names ?? [];
  if (!Array.isArray(names) || names.length > INITIAL_NAMES_MAX) throw new RoomError("invalid", "Nama awal terlalu banyak.");
  if (mode === "gift" && names.length) throw new RoomError("invalid", "Untuk tukar kado, tiap orang harus bergabung sendiri.");
  const cleanNames = names.map((name) => cleanText(name, LIMITS.nameMax, "Nama", true)!);
  const config: DrawConfig = {
    mode,
    ...(groupBy ? { groupBy } : {}),
    ...(mode === "wheel" ? { removeWinner: input.removeWinner === true } : {}),
    ...(mode !== "gift" ? { selfJoin: input.selfJoin !== false } : {}),
    ...(budget !== undefined ? { budget } : {}),
    ...(date ? { date } : {}),
  };
  const created = await createRoomWithAdmin(store, { type: "draw", title, description: null, config: { ...config } });
  if (cleanNames.length) {
    const room = await requireRoom(store, created.slug);
    await store.insertParticipantsWithEntries(room.id, MEMBER_KIND, cleanNames.map((name, index) => ({
      name,
      tokenHash: hashToken(generateToken()),
      // Bulk inserts share a timestamp; the prefix keeps the typed order stable.
      key: `${String(index).padStart(3, "0")}-${generateSlug(10)}`,
      payload: { name },
    })));
  }
  return created;
}

export interface AddDrawMemberInput {
  name: unknown;
  wishlist?: unknown;
  participantToken?: unknown;
  adminToken?: unknown;
}

export async function addDrawMember(
  store: RoomStore,
  slug: string,
  input: AddDrawMemberInput,
): Promise<{ participantId: string; participantToken?: string; memberId: string }> {
  const room = await requireRoom(store, slug);
  const config = requireDraw(room);
  if (room.status !== "open") throw new RoomError("closed", "Acakan ini sudah ditutup.");
  const name = cleanText(input.name, LIMITS.nameMax, "Nama", true)!;
  const wishlist = config.mode === "gift" ? cleanText(input.wishlist, WISHLIST_MAX, "Wishlist", false) : null;
  const addingAsAdmin = input.adminToken !== undefined;
  if (addingAsAdmin && !isAdmin(room, input.adminToken)) throw new RoomError("forbidden", "Link admin tidak valid.");
  if (addingAsAdmin && config.mode === "gift") throw new RoomError("invalid", "Peserta tukar kado harus bergabung sendiri.");
  if (!addingAsAdmin && config.mode !== "gift" && config.selfJoin === false) {
    throw new RoomError("forbidden", "Daftar nama diatur admin. Minta admin menambahkan namamu.");
  }

  const current = await store.listParticipants(room.id);
  const existing = typeof input.participantToken === "string"
    ? current.find((p) => tokenMatches(input.participantToken as string, p.tokenHash))
    : undefined;
  if (!existing && current.length >= LIMITS.participantsMax) throw new RoomError("full", "Peserta sudah penuh.");
  const entries = await store.listEntries(room.id);
  // Someone joining via the room link holds one name; joining again renames it.
  const ownMember = !addingAsAdmin && existing
    ? entries.find((entry) => entry.kind === MEMBER_KIND && entry.participantId === existing.id)
    : undefined;
  if (!ownMember && entries.filter((entry) => entry.kind === MEMBER_KIND).length >= MEMBERS_MAX) {
    throw new RoomError("full", "Nama sudah penuh.");
  }
  const token = addingAsAdmin ? generateToken() : existing ? input.participantToken as string : generateToken();
  const participant = await store.upsertParticipant(room.id, hashToken(token), name);
  const memberId = ownMember?.key ?? generateSlug(10);
  await store.putEntry(room.id, participant.id, MEMBER_KIND, {
    key: memberId,
    payload: { name, ...(wishlist ? { wishlist } : {}) },
  });
  return { participantId: participant.id, ...(addingAsAdmin ? {} : { participantToken: token }), memberId };
}

export async function removeDrawMember(
  store: RoomStore,
  slug: string,
  memberId: unknown,
  adminToken: unknown,
  participantToken: unknown,
): Promise<void> {
  const room = await requireRoom(store, slug);
  const config = requireDraw(room);
  const entries = await store.listEntries(room.id);
  const member = typeof memberId === "string" ? entries.find((entry) => entry.kind === MEMBER_KIND && entry.key === memberId) : undefined;
  if (!member) throw new RoomError("not_found", "Nama sudah tidak ada.");
  const admin = isAdmin(room, adminToken);
  const participant = typeof participantToken === "string"
    ? (await store.listParticipants(room.id)).find((p) => p.id === member.participantId && tokenMatches(participantToken, p.tokenHash))
    : undefined;
  if (!admin && !participant) throw new RoomError("forbidden", "Kamu hanya bisa menghapus namamu sendiri.");

  if (config.mode === "gift" && room.status === "closed") {
    await store.updateRoom(room.id, { status: "open", final: null });
    await store.replaceRoomEntries(room.id, GIFT_KIND, []);
  }
  await store.deleteEntry(room.id, MEMBER_KIND, member.key);
}

function finalNumber(room: StoredRoom): number | undefined {
  const final = room.final;
  return final && "number" in final && typeof final.number === "number" ? final.number : undefined;
}

function nextDrawNumber(entries: Awaited<ReturnType<RoomStore["listEntries"]>>, room: StoredRoom): number {
  const previous = entries
    .filter((entry) => entry.kind === DRAW_KIND && typeof entry.payload.number === "number")
    .map((entry) => entry.payload.number as number);
  return Math.max(finalNumber(room) ?? 0, ...previous, 0) + 1;
}

export async function performDraw(store: RoomStore, slug: string, adminToken: unknown): Promise<DrawFinal> {
  const room = await requireRoom(store, slug);
  const config = requireDraw(room);
  if (!isAdmin(room, adminToken)) throw new RoomError("forbidden", "Link admin tidak valid.");
  if (config.mode === "gift" && room.status === "closed") throw new RoomError("closed", "Tukar kado sudah dikocok.");
  const entries = await store.listEntries(room.id);
  const members = drawMembers(entries);
  const minimum = config.mode === "gift" ? 3 : 2;
  if (members.length < minimum) throw new RoomError("invalid", `Butuh minimal ${minimum} nama untuk mengocok.`);
  const number = nextDrawNumber(entries, room);

  if (config.mode === "gift") {
    const assignments = giftCircle(members.map((m) => m.id), randomInt);
    await store.replaceRoomEntries(room.id, GIFT_KIND, members.map((member) => ({
      participantId: member.participantId,
      key: member.id,
      payload: { targetId: assignments.get(member.id)! },
    })));
    const result: DrawFinal = { number };
    const owner = await store.upsertParticipant(room.id, hashToken(adminToken as string), "Admin");
    await store.putEntry(room.id, owner.id, DRAW_KIND, { key: String(number).padStart(6, "0"), payload: { number } });
    await store.updateRoom(room.id, { status: "closed", final: { ...result } });
    return result;
  }

  let result: DrawFinal;
  if (config.mode === "wheel") {
    const previousWinners = new Set(entries.filter((entry) => entry.kind === DRAW_KIND && typeof entry.payload.winnerId === "string").map((entry) => entry.payload.winnerId));
    const eligible = config.removeWinner ? members.filter((member) => !previousWinners.has(member.id)) : members;
    if (!eligible.length) throw new RoomError("invalid", "Semua nama sudah terpilih. Buat roda baru untuk mulai lagi.");
    const winner = shuffled(eligible, randomInt)[0]!;
    result = { number, winnerId: winner.id, winnerName: winner.name };
  } else {
    const groupBy = config.groupBy!;
    const count = groupBy.by === "groups" ? groupBy.value : Math.ceil(members.length / groupBy.value);
    if (count > members.length || count < 2) throw new RoomError("invalid", "Jumlah kelompok harus 2 sampai jumlah peserta.");
    const ids = balancedGroups(members.map((member) => member.id), count, randomInt);
    const names = new Map(members.map((member) => [member.id, member.name]));
    result = { number, groups: ids.map((group) => group.map((id) => names.get(id)!)) };
  }
  const owner = await store.upsertParticipant(room.id, hashToken(adminToken as string), "Admin");
  await store.putEntry(room.id, owner.id, DRAW_KIND, { key: String(number).padStart(6, "0"), payload: { ...result } });
  await store.updateRoom(room.id, { final: { ...result } });
  return result;
}

export async function getGiftAssignment(
  store: RoomStore,
  slug: string,
  participantToken: unknown,
): Promise<{ number: number; target: { name: string; wishlist?: string } }> {
  const room = await requireRoom(store, slug);
  const config = requireDraw(room);
  if (config.mode !== "gift") throw new RoomError("not_found", "Tukar kado tidak ditemukan.");
  const number = finalNumber(room);
  if (room.status !== "closed" || number === undefined) throw new RoomError("closed", "Tukar kado belum dikocok.");
  const participant = typeof participantToken === "string"
    ? (await store.listParticipants(room.id)).find((p) => tokenMatches(participantToken, p.tokenHash))
    : undefined;
  if (!participant) throw new RoomError("forbidden", "Link pribadimu tidak valid.");
  const entries = await store.listEntries(room.id);
  const member = drawMembers(entries).find((item) => item.participantId === participant.id);
  if (!member) throw new RoomError("forbidden", "Link pribadimu tidak valid.");
  const gift = entries.find((entry) => entry.kind === GIFT_KIND && entry.participantId === participant.id && entry.key === member?.id);
  const target = drawMembers(entries).find((item) => item.id === gift?.payload.targetId);
  if (!member || !gift || !target) throw new RoomError("not_found", "Hasil kadomu belum tersedia.");
  return { number, target: { name: target.name, ...(target.wishlist ? { wishlist: target.wishlist } : {}) } };
}

export async function getDrawMemberIdentity(
  store: RoomStore,
  slug: string,
  participantToken: unknown,
): Promise<{ participantId: string; memberId: string; name: string; wishlist?: string }> {
  const room = await requireRoom(store, slug);
  requireDraw(room);
  const participant = typeof participantToken === "string"
    ? (await store.listParticipants(room.id)).find((p) => tokenMatches(participantToken, p.tokenHash))
    : undefined;
  if (!participant) throw new RoomError("forbidden", "Link pribadimu tidak valid.");
  const member = drawMembers(await store.listEntries(room.id)).find((item) => item.participantId === participant.id);
  if (!member) throw new RoomError("not_found", "Nama sudah tidak ada.");
  return { participantId: participant.id, memberId: member.id, name: member.name, ...(member.wishlist ? { wishlist: member.wishlist } : {}) };
}
