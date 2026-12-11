import {
  MAX_OPTIONS,
  MIN_OPTIONS,
  OPTION_LABEL_MAX,
  OPTION_URL_MAX,
  VOTE_KIND,
  isHttpUrl,
  pollOptions,
  summarizePoll,
} from "../poll";
import type { PollConfig, PollFinal, PollOption } from "../types";
import { LIMITS, RoomError, cleanText, requireRoom } from "./rooms";
import type { RoomStore, StoredRoom } from "./store";
import { generateSlug, generateToken, hashToken, tokenMatches } from "./tokens";

function cleanOption(raw: unknown, existing: PollOption[]): PollOption {
  const input = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : { label: raw };
  const label = cleanText(input.label, OPTION_LABEL_MAX, "Pilihan", true)!;
  const url = cleanText(input.url, OPTION_URL_MAX, "Link", false);
  if (url && !isHttpUrl(url)) throw new RoomError("invalid", "Link harus diawali http:// atau https://.");
  if (existing.some((o) => o.label.toLowerCase() === label.toLowerCase())) {
    throw new RoomError("invalid", `Pilihan "${label}" sudah ada.`);
  }
  let id = generateSlug(6);
  while (existing.some((o) => o.id === id)) id = generateSlug(6);
  return url ? { id, label, url } : { id, label };
}

function configOf(room: StoredRoom): PollConfig {
  const c = room.config as Partial<PollConfig>;
  return {
    options: pollOptions(c),
    multi: c.multi === true,
    allowAdd: c.allowAdd === true,
    hideResultsUntilClosed: c.hideResultsUntilClosed === true,
  };
}

function requirePoll(room: StoredRoom): PollConfig {
  if (room.type !== "poll") throw new RoomError("invalid", "Jenis voting tidak cocok.");
  return configOf(room);
}

// ---------------------------------------------------------------------------

export interface CreatePollInput {
  title: unknown;
  description?: unknown;
  /** Array of `{ label, url? }` (a bare string is accepted as a label). */
  options: unknown;
  multi?: unknown;
  allowAdd?: unknown;
  hideResultsUntilClosed?: unknown;
}

export async function createPollRoom(
  store: RoomStore,
  input: CreatePollInput,
): Promise<{ slug: string; adminToken: string }> {
  const title = cleanText(input.title, LIMITS.titleMax, "Pertanyaan", true)!;
  const description = cleanText(input.description, LIMITS.descriptionMax, "Deskripsi", false);

  if (!Array.isArray(input.options)) throw new RoomError("invalid", "Pilihan tidak valid.");
  if (input.options.length > MAX_OPTIONS) throw new RoomError("invalid", `Maksimal ${MAX_OPTIONS} pilihan.`);
  const options: PollOption[] = [];
  for (const raw of input.options) options.push(cleanOption(raw, options));
  if (options.length < MIN_OPTIONS) throw new RoomError("invalid", `Isi minimal ${MIN_OPTIONS} pilihan.`);

  const config: PollConfig = {
    options,
    multi: input.multi === true,
    allowAdd: input.allowAdd === true,
    hideResultsUntilClosed: input.hideResultsUntilClosed === true,
  };

  const adminToken = generateToken();
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const room = await store.createRoom({
        slug: generateSlug(),
        type: "poll",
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

export interface SubmitVoteInput {
  /** Token from a previous vote on this device; absent on the first vote. */
  participantToken?: unknown;
  name: unknown;
  optionIds: unknown;
}

export async function submitVote(
  store: RoomStore,
  slug: string,
  input: SubmitVoteInput,
): Promise<{ participantId: string; participantToken: string }> {
  const room = await requireRoom(store, slug);
  const config = requirePoll(room);
  if (room.status !== "open") throw new RoomError("closed", "Voting ini sudah ditutup.");

  const name = cleanText(input.name, LIMITS.nameMax, "Nama", true)!;

  if (!Array.isArray(input.optionIds)) throw new RoomError("invalid", "Pilihan tidak valid.");
  const optionIds = [...new Set(input.optionIds)];
  const known = new Set(config.options.map((o) => o.id));
  if (optionIds.some((id) => typeof id !== "string" || !known.has(id))) {
    throw new RoomError("invalid", "Pilihan itu sudah tidak ada.");
  }
  if (optionIds.length === 0) throw new RoomError("invalid", "Pilih dulu salah satu.");
  if (!config.multi && optionIds.length > 1) throw new RoomError("invalid", "Voting ini cuma boleh pilih satu.");

  let token = typeof input.participantToken === "string" && input.participantToken ? input.participantToken : null;
  const participants = await store.listParticipants(room.id);
  const existing = token ? participants.find((p) => tokenMatches(token!, p.tokenHash)) : undefined;
  if (!existing) {
    if (participants.length >= LIMITS.participantsMax) {
      throw new RoomError("full", "Voting ini sudah mencapai batas peserta.");
    }
    token = generateToken();
  }

  const participant = await store.upsertParticipant(room.id, hashToken(token!), name);
  await store.replaceEntries(
    room.id,
    participant.id,
    VOTE_KIND,
    (optionIds as string[]).map((key) => ({ key, payload: {} })),
  );
  return { participantId: participant.id, participantToken: token! };
}

export interface AddOptionInput {
  /** Needed when the poll doesn't let everyone add options. */
  adminToken?: unknown;
  label: unknown;
  url?: unknown;
}

/**
 * Add an option while the poll is open. Read-modify-write on `config`, so two
 * additions in the same instant can drop one; acceptable for a friends-sized poll.
 */
export async function addPollOption(store: RoomStore, slug: string, input: AddOptionInput): Promise<PollOption> {
  const room = await requireRoom(store, slug);
  const config = requirePoll(room);
  if (room.status !== "open") throw new RoomError("closed", "Voting ini sudah ditutup.");

  if (!config.allowAdd) {
    if (typeof input.adminToken !== "string" || !tokenMatches(input.adminToken, room.adminTokenHash)) {
      throw new RoomError("forbidden", "Pembuat voting tidak mengizinkan tambah pilihan.");
    }
  }
  if (config.options.length >= MAX_OPTIONS) throw new RoomError("invalid", `Maksimal ${MAX_OPTIONS} pilihan.`);

  const option = cleanOption({ label: input.label, url: input.url }, config.options);
  await store.updateRoom(room.id, { config: { ...config, options: [...config.options, option] } });
  return option;
}

/**
 * Admin only. `optionId` string: close with that winner. `undefined`: close
 * with the current leader (ties go to the option listed first). `null`: reopen.
 */
export async function finalizePoll(
  store: RoomStore,
  slug: string,
  adminToken: unknown,
  optionId?: unknown,
): Promise<void> {
  const room = await requireRoom(store, slug);
  const config = requirePoll(room);
  if (typeof adminToken !== "string" || !tokenMatches(adminToken, room.adminTokenHash)) {
    throw new RoomError("forbidden", "Link admin tidak valid.");
  }

  if (optionId === null) {
    await store.updateRoom(room.id, { status: "open", final: null });
    return;
  }

  let winner: string | undefined;
  if (optionId === undefined) {
    const [participants, entries] = await Promise.all([store.listParticipants(room.id), store.listEntries(room.id)]);
    winner = summarizePoll(config.options, participants, entries).leaders[0]?.id;
    if (!winner) throw new RoomError("invalid", "Belum ada suara, jadi belum bisa ditutup.");
  } else {
    if (typeof optionId !== "string" || !config.options.some((o) => o.id === optionId)) {
      throw new RoomError("invalid", "Pilihan itu tidak ada.");
    }
    winner = optionId;
  }
  await store.updateRoom(room.id, { status: "closed", final: { optionId: winner } satisfies PollFinal });
}
