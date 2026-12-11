import { randomUUID } from "node:crypto";
import type { PublicEntry } from "../types";
import type { EntryInput, NewRoom, RoomPatch, RoomStore, StoredParticipant, StoredRoom } from "./store";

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
  const data = (g.__barengMemory ??= { rooms: new Map(), participants: new Map(), entries: [] });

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

    async replaceEntries(roomId, participantId, kind, entries: EntryInput[]) {
      data.entries = data.entries.filter((e) => !(e.participantId === participantId && e.kind === kind));
      for (const e of entries) {
        data.entries.push({ roomId, participantId, kind, key: e.key, payload: structuredClone(e.payload) });
      }
    },

    async updateRoom(roomId, patch: RoomPatch) {
      const room = data.rooms.get(roomId);
      if (!room) throw new Error("room_not_found");
      if (patch.status !== undefined) room.status = patch.status;
      if (patch.final !== undefined) room.final = patch.final;
    },
  };
}
