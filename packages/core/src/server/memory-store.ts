import { randomUUID } from "node:crypto";
import type { PublicEntry } from "../types";
import type { EntryInput, NewRoom, ParticipantEntryInput, RoomEntryInput, RoomPatch, RoomStore, StoredParticipant, StoredRoom } from "./store";

interface StoredEntry extends PublicEntry {
  roomId: string;
}

interface MemoryData {
  rooms: Map<string, StoredRoom>; // by id
  participants: Map<string, StoredParticipant & { roomId: string }>;
  entries: StoredEntry[];
}

/**
 * Development-only store. Data lives in the Node process and is lost on
 * restart. Kept on `globalThis` so Next.js hot reloads don't wipe it.
 */
export function createMemoryStore(): RoomStore {
  const g = globalThis as typeof globalThis & { __barengMemory?: MemoryData };
  const data: MemoryData = (g.__barengMemory ??= { rooms: new Map(), participants: new Map(), entries: [] });

  return {
    name: "memory",

    async createRoom(input: NewRoom) {
      for (const r of data.rooms.values()) {
        if (r.slug === input.slug) throw new Error("slug_taken");
      }
      const room: StoredRoom = {
        id: randomUUID(),
        slug: input.slug,
        type: input.type,
        title: input.title,
        description: input.description,
        config: structuredClone(input.config),
        status: "open",
        final: null,
        createdAt: new Date().toISOString(),
        adminTokenHash: input.adminTokenHash,
      };
      data.rooms.set(room.id, room);
      return structuredClone(room);
    },

    async getRoomBySlug(slug) {
      for (const r of data.rooms.values()) if (r.slug === slug) return structuredClone(r);
      return null;
    },

    async listParticipants(roomId) {
      return [...data.participants.values()]
        .filter((p) => p.roomId === roomId)
        .map(({ roomId: _, ...p }) => ({ ...p }));
    },

    async listEntries(roomId) {
      return data.entries
        .filter((e) => e.roomId === roomId)
        .map(({ roomId: _, ...e }) => structuredClone(e));
    },

    async upsertParticipant(roomId, tokenHash, name) {
      for (const p of data.participants.values()) {
        if (p.roomId === roomId && p.tokenHash === tokenHash) {
          p.name = name;
          return { id: p.id, name: p.name, tokenHash: p.tokenHash };
        }
      }
      const p = { id: randomUUID(), name, tokenHash, roomId };
      data.participants.set(p.id, p);
      return { id: p.id, name, tokenHash };
    },

    async insertParticipantsWithEntries(roomId, kind, entries: ParticipantEntryInput[]) {
      for (const entry of entries) {
        const participantId = randomUUID();
        data.participants.set(participantId, { id: participantId, roomId, name: entry.name, tokenHash: entry.tokenHash });
        data.entries.push({ roomId, participantId, kind, key: entry.key, payload: structuredClone(entry.payload) });
      }
    },

    async replaceEntries(roomId, participantId, kind, entries: EntryInput[]) {
      data.entries = data.entries.filter((e) => !(e.participantId === participantId && e.kind === kind));
      for (const e of entries) {
        data.entries.push({ roomId, participantId, kind, key: e.key, payload: structuredClone(e.payload) });
      }
    },

    async replaceRoomEntries(roomId, kind, entries: RoomEntryInput[]) {
      if (entries.some((entry) => ![...data.participants.values()].some((p) => p.id === entry.participantId && p.roomId === roomId))) {
        throw new Error("participant_not_in_room");
      }
      data.entries = data.entries.filter((entry) => !(entry.roomId === roomId && entry.kind === kind));
      for (const entry of entries) {
        data.entries.push({ roomId, participantId: entry.participantId, kind, key: entry.key, payload: structuredClone(entry.payload) });
      }
    },

    async putEntry(roomId, participantId, kind, entry: EntryInput) {
      const existing = data.entries.find((e) => e.roomId === roomId && e.participantId === participantId && e.kind === kind && e.key === entry.key);
      if (existing) {
        existing.payload = structuredClone(entry.payload);
      } else {
        data.entries.push({ roomId, participantId, kind, key: entry.key, payload: structuredClone(entry.payload) });
      }
    },

    async updateEntryPayload(roomId, kind, key, payload) {
      const e = data.entries.find((x) => x.roomId === roomId && x.kind === kind && x.key === key);
      if (e) e.payload = structuredClone(payload);
    },

    async deleteEntry(roomId, kind, key) {
      data.entries = data.entries.filter((e) => !(e.roomId === roomId && e.kind === kind && e.key === key));
    },

    async updateRoom(roomId, patch: RoomPatch) {
      const room = data.rooms.get(roomId);
      if (!room) throw new Error("room_not_found");
      if (patch.status !== undefined) room.status = patch.status;
      if (patch.config !== undefined) room.config = structuredClone(patch.config);
      if (patch.final !== undefined) room.final = patch.final;
    },
  };
}
