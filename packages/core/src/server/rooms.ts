import { isISODate, todayWIB } from "../dates";
import { resultsHidden } from "../poll";
import { AVAILABILITY_KIND, MAX_DATES, isAvailability } from "../schedule";
import { MAX_SLOTS, MAX_TIMES, isTime, scheduleSlots } from "../slots";
import type { Availability, RoomSnapshot, ScheduleConfig, ScheduleFinal } from "../types";
import type { RoomStore, StoredRoom } from "./store";
import { generateSlug, generateToken, hashToken, tokenMatches } from "./tokens";

export const LIMITS = {
  titleMax: 80,
  descriptionMax: 280,
  nameMax: 40,
  participantsMax: 200,
} as const;

export type RoomErrorCode = "invalid" | "not_found" | "forbidden" | "closed" | "full";

/** Expected failure with a message safe to show the user (Indonesian). */
export class RoomError extends Error {
  constructor(
    public readonly code: RoomErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "RoomError";
  }
}

export function cleanText(value: unknown, max: number, field: string, required: boolean): string | null {
  if (value === undefined || value === null || value === "") {
    if (required) throw new RoomError("invalid", `${field} wajib diisi.`);
    return null;
  }
  if (typeof value !== "string") throw new RoomError("invalid", `${field} tidak valid.`);
  const text = value.replace(/\s+/g, " ").trim();
  if (!text) {
    if (required) throw new RoomError("invalid", `${field} wajib diisi.`);
    return null;
  }
  if (text.length > max) throw new RoomError("invalid", `${field} maksimal ${max} karakter.`);
  return text;
}

export async function requireRoom(store: RoomStore, slug: string): Promise<StoredRoom> {
  const room = await store.getRoomBySlug(slug);
  if (!room) throw new RoomError("not_found", "Acara tidak ditemukan atau sudah kedaluwarsa.");
  return room;
}

function slotsOf(room: StoredRoom): string[] {
  return scheduleSlots(room.config as Partial<ScheduleConfig>);
}

// ---------------------------------------------------------------------------

export interface CreateScheduleInput {
  title: unknown;
  description?: unknown;
  dates: unknown;
  /** Optional `HH:MM` times offered on every date. */
  times?: unknown;
}

export async function createScheduleRoom(
  store: RoomStore,
  input: CreateScheduleInput,
  now: Date = new Date(),
): Promise<{ slug: string; adminToken: string }> {
  const title = cleanText(input.title, LIMITS.titleMax, "Nama acara", true)!;
  const description = cleanText(input.description, LIMITS.descriptionMax, "Deskripsi", false);

  if (!Array.isArray(input.dates) || input.dates.length === 0) {
    throw new RoomError("invalid", "Pilih minimal satu tanggal.");
  }
  const dates = [...new Set(input.dates)];
  if (dates.length > MAX_DATES) throw new RoomError("invalid", `Maksimal ${MAX_DATES} tanggal.`);
  const today = todayWIB(now);
  for (const d of dates) {
    if (typeof d !== "string" || !isISODate(d)) throw new RoomError("invalid", "Tanggal tidak valid.");
    if (d < today) throw new RoomError("invalid", "Tanggal yang sudah lewat tidak bisa dipilih.");
  }
  (dates as string[]).sort();

  let times: string[] = [];
  if (input.times !== undefined && input.times !== null) {
    if (!Array.isArray(input.times)) throw new RoomError("invalid", "Jam tidak valid.");
    times = [...new Set(input.times)] as string[];
    if (times.length > MAX_TIMES) throw new RoomError("invalid", `Maksimal ${MAX_TIMES} pilihan jam.`);
    for (const t of times) {
      if (typeof t !== "string" || !isTime(t)) throw new RoomError("invalid", "Jam tidak valid.");
    }
    times.sort();
  }
  if (dates.length * Math.max(1, times.length) > MAX_SLOTS) {
    throw new RoomError("invalid", `Kebanyakan pilihan: maksimal ${MAX_SLOTS} kombinasi tanggal dan jam.`);
  }
  const config: ScheduleConfig = times.length ? { dates: dates as string[], times } : { dates: dates as string[] };

  const adminToken = generateToken();
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const room = await store.createRoom({
        slug: generateSlug(),
        type: "schedule",
        title,
        description,
        config: { ...config },
        adminTokenHash: hashToken(adminToken),
      });
      return { slug: room.slug, adminToken };
    } catch (err) {
      if (err instanceof Error && err.message === "slug_taken") continue;
      throw err;
    }
  }
  throw new Error("Could not allocate a unique slug");
}

/**
 * `viewerToken` is the caller's participant token, if any. While a poll hides
 * its results, the viewer still gets their own entries so they can edit them.
 */
export async function getRoomSnapshot(
  store: RoomStore,
  slug: string,
  viewerToken?: unknown,
): Promise<RoomSnapshot | null> {
  const room = await store.getRoomBySlug(slug);
  if (!room) return null;
  const [participants, allEntries] = await Promise.all([store.listParticipants(room.id), store.listEntries(room.id)]);
  let entries = allEntries;
  if (resultsHidden(room)) {
    const viewer =
      typeof viewerToken === "string" && viewerToken
        ? participants.find((p) => tokenMatches(viewerToken, p.tokenHash))
        : undefined;
    entries = viewer ? allEntries.filter((e) => e.participantId === viewer.id) : [];
  }
  const { adminTokenHash: _, ...publicRoom } = room;
  return {
    room: publicRoom,
    participants: participants.map((p) => ({ id: p.id, name: p.name })),
    entries,
  };
}

export async function isRoomAdmin(store: RoomStore, slug: string, adminToken: unknown): Promise<boolean> {
  if (typeof adminToken !== "string" || !adminToken) return false;
  const room = await store.getRoomBySlug(slug);
  return !!room && tokenMatches(adminToken, room.adminTokenHash);
}

export interface SubmitAvailabilityInput {
  /** Token from a previous submit on this device; absent on first submit. */
  participantToken?: unknown;
  name: unknown;
  /** slot key → answer. Slots left out (or null) count as unanswered. */
  answers: unknown;
}

export async function submitAvailability(
  store: RoomStore,
  slug: string,
  input: SubmitAvailabilityInput,
): Promise<{ participantId: string; participantToken: string }> {
  const room = await requireRoom(store, slug);
  if (room.type !== "schedule") throw new RoomError("invalid", "Jenis acara tidak cocok.");
  if (room.status !== "open") throw new RoomError("closed", "Acara ini sudah ditutup.");

  const name = cleanText(input.name, LIMITS.nameMax, "Nama", true)!;

  if (typeof input.answers !== "object" || input.answers === null || Array.isArray(input.answers)) {
    throw new RoomError("invalid", "Jawaban tidak valid.");
  }
  const allowed = new Set(slotsOf(room));
  const entries: { key: string; payload: { status: Availability } }[] = [];
  for (const [slot, status] of Object.entries(input.answers)) {
    if (status === null) continue;
    if (!allowed.has(slot) || !isAvailability(status)) throw new RoomError("invalid", "Jawaban tidak valid.");
    entries.push({ key: slot, payload: { status } });
  }
  if (entries.length === 0) throw new RoomError("invalid", "Pilih jawaban untuk minimal satu pilihan.");

  let token = typeof input.participantToken === "string" && input.participantToken ? input.participantToken : null;
  const participants = await store.listParticipants(room.id);
  const existing = token ? participants.find((p) => tokenMatches(token!, p.tokenHash)) : undefined;
  if (!existing) {
    if (participants.length >= LIMITS.participantsMax) {
      throw new RoomError("full", "Acara ini sudah mencapai batas peserta.");
    }
    token = generateToken();
  }

  const participant = await store.upsertParticipant(room.id, hashToken(token!), name);
  await store.replaceEntries(room.id, participant.id, AVAILABILITY_KIND, entries);
  return { participantId: participant.id, participantToken: token! };
}

/** Lock in the final slot (closes the room), or pass `null` to reopen it. */
export async function finalizeSchedule(
  store: RoomStore,
  slug: string,
  adminToken: unknown,
  slot: unknown,
): Promise<void> {
  const room = await requireRoom(store, slug);
  if (typeof adminToken !== "string" || !tokenMatches(adminToken, room.adminTokenHash)) {
    throw new RoomError("forbidden", "Link admin tidak valid.");
  }
  if (slot === null) {
    await store.updateRoom(room.id, { status: "open", final: null });
    return;
  }
  if (typeof slot !== "string" || !slotsOf(room).includes(slot)) {
    throw new RoomError("invalid", "Pilihan itu tidak ada di daftar kandidat.");
  }
  await store.updateRoom(room.id, { status: "closed", final: { slot } satisfies ScheduleFinal });
}
