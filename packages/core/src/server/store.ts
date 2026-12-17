import type { PublicEntry, PublicParticipant, PublicRoom, RoomStatus, RoomType } from "../types";

/** A room row including its secret hash; never sent to the client. */
export interface StoredRoom extends PublicRoom {
  adminTokenHash: string;
}

export interface StoredParticipant extends PublicParticipant {
  tokenHash: string;
}

export interface NewRoom {
  slug: string;
  type: RoomType;
  title: string;
  description: string | null;
  config: Record<string, unknown>;
  adminTokenHash: string;
}

export interface RoomPatch {
  status?: RoomStatus;
  config?: Record<string, unknown>;
  final?: Record<string, unknown> | null;
}

export interface EntryInput {
  key: string;
  payload: Record<string, unknown>;
}

export interface RoomEntryInput extends EntryInput {
  participantId: string;
}

export interface ParticipantEntryInput extends EntryInput {
  tokenHash: string;
  name: string;
}

/**
 * Persistence for rooms. Two adapters: Supabase (real) and in-memory (local
 * development before Supabase is configured). Callers go through
 * `rooms.ts`, which validates input and checks tokens.
 */
export interface RoomStore {
  readonly name: "supabase" | "memory";
  createRoom(input: NewRoom): Promise<StoredRoom>;
  getRoomBySlug(slug: string): Promise<StoredRoom | null>;
  listParticipants(roomId: string): Promise<StoredParticipant[]>;
  listEntries(roomId: string): Promise<PublicEntry[]>;
  /** Insert or rename the participant identified by `tokenHash` in the room. */
  upsertParticipant(roomId: string, tokenHash: string, name: string): Promise<StoredParticipant>;
  /** Insert new participants and one entry each in batches. */
  insertParticipantsWithEntries(roomId: string, kind: string, entries: ParticipantEntryInput[]): Promise<void>;
  /** Replace every entry of `kind` for the participant with `entries`. */
  replaceEntries(roomId: string, participantId: string, kind: string, entries: EntryInput[]): Promise<void>;
  /** Replace one private kind for the entire room in a single operation. */
  replaceRoomEntries(roomId: string, kind: string, entries: RoomEntryInput[]): Promise<void>;
  /**
   * Single-entry writes for lists that many people edit at once (replacing a
   * whole set would let two writers overwrite each other).
   */
  putEntry(roomId: string, participantId: string, kind: string, entry: EntryInput): Promise<void>;
  /** Overwrite the payload of the entry found by `kind` + `key`, whoever owns it. */
  updateEntryPayload(roomId: string, kind: string, key: string, payload: Record<string, unknown>): Promise<void>;
  deleteEntry(roomId: string, kind: string, key: string): Promise<void>;
  updateRoom(roomId: string, patch: RoomPatch): Promise<void>;
}
