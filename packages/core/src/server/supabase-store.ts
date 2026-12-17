import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { PublicEntry, RoomStatus, RoomType } from "../types";
import type { EntryInput, NewRoom, ParticipantEntryInput, RoomEntryInput, RoomPatch, RoomStore, StoredParticipant, StoredRoom } from "./store";

interface RoomRow {
  id: string;
  slug: string;
  type: RoomType;
  title: string;
  description: string | null;
  config: Record<string, unknown>;
  status: RoomStatus;
  final: Record<string, unknown> | null;
  created_at: string;
  admin_token_hash: string;
}

const ROOM_COLUMNS = "id, slug, type, title, description, config, status, final, created_at, admin_token_hash";

function toRoom(r: RoomRow): StoredRoom {
  return {
    id: r.id,
    slug: r.slug,
    type: r.type,
    title: r.title,
    description: r.description,
    config: r.config,
    status: r.status,
    final: r.final,
    createdAt: r.created_at,
    adminTokenHash: r.admin_token_hash,
  };
}

/**
 * Server-only adapter. Uses the service-role key, which bypasses Row Level
 * Security, so it must never be imported into client code. All tables have
 * RLS enabled with no anon policies: the browser can't touch them directly.
 */
export function createSupabaseStore(url: string, serviceRoleKey: string): RoomStore {
  const db: SupabaseClient = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return {
    name: "supabase",

    async createRoom(input: NewRoom) {
      const { data, error } = await db
        .from("rooms")
        .insert({
          slug: input.slug,
          type: input.type,
          title: input.title,
          description: input.description,
          config: input.config,
          admin_token_hash: input.adminTokenHash,
        })
        .select(ROOM_COLUMNS)
        .single<RoomRow>();
      if (error) throw new Error(error.code === "23505" ? "slug_taken" : error.message);
      return toRoom(data);
    },

    async getRoomBySlug(slug) {
      const { data, error } = await db
        .from("rooms")
        .select(ROOM_COLUMNS)
        .eq("slug", slug)
        .gt("expires_at", new Date().toISOString())
        .maybeSingle<RoomRow>();
      if (error) throw new Error(error.message);
      return data ? toRoom(data) : null;
    },

    async listParticipants(roomId) {
      const { data, error } = await db
        .from("participants")
        .select("id, name, token_hash")
        .eq("room_id", roomId)
        .order("created_at");
      if (error) throw new Error(error.message);
      return data.map((p): StoredParticipant => ({ id: p.id, name: p.name, tokenHash: p.token_hash }));
    },

    async listEntries(roomId) {
      // Oldest first, so lists keep the order items were added in. Updates below
      // never touch updated_at for that reason.
      const { data, error } = await db
        .from("entries")
        .select("participant_id, kind, key, payload")
        .eq("room_id", roomId)
        .order("updated_at")
        .order("key");
      if (error) throw new Error(error.message);
      return data.map(
        (e): PublicEntry => ({ participantId: e.participant_id, kind: e.kind, key: e.key, payload: e.payload }),
      );
    },

    async upsertParticipant(roomId, tokenHash, name) {
      const { data, error } = await db
        .from("participants")
        .upsert({ room_id: roomId, token_hash: tokenHash, name }, { onConflict: "room_id,token_hash" })
        .select("id, name, token_hash")
        .single();
      if (error) throw new Error(error.message);
      return { id: data.id, name: data.name, tokenHash: data.token_hash };
    },

    async insertParticipantsWithEntries(roomId, kind, entries: ParticipantEntryInput[]) {
      if (!entries.length) return;
      const { data: participants, error: participantError } = await db
        .from("participants")
        .insert(entries.map(({ tokenHash, name }) => ({ room_id: roomId, token_hash: tokenHash, name })))
        .select("id, token_hash");
      if (participantError) throw new Error(participantError.message);
      const ids = new Map(participants.map((participant) => [participant.token_hash, participant.id]));
      if (ids.size !== entries.length) throw new Error("Incomplete participant batch insert");
      const { error: entryError } = await db.from("entries").insert(entries.map((entry) => ({
        room_id: roomId,
        participant_id: ids.get(entry.tokenHash)!,
        kind,
        key: entry.key,
        payload: entry.payload,
      })));
      if (entryError) throw new Error(entryError.message);
    },

    async replaceEntries(roomId, participantId, kind, entries: EntryInput[]) {
      // Done in one database function so a reader never sees a half-replaced set.
      const { error } = await db.rpc("replace_entries", {
        p_room_id: roomId,
        p_participant_id: participantId,
        p_kind: kind,
        p_entries: entries,
      });
      if (error) throw new Error(error.message);
    },

    async replaceRoomEntries(roomId, kind, entries: RoomEntryInput[]) {
      const { error } = await db.rpc("replace_room_entries", {
        p_room_id: roomId,
        p_kind: kind,
        p_entries: entries,
      });
      if (error) throw new Error(error.message);
    },

    async putEntry(roomId, participantId, kind, entry: EntryInput) {
      const { error } = await db
        .from("entries")
        .upsert(
          { room_id: roomId, participant_id: participantId, kind, key: entry.key, payload: entry.payload },
          { onConflict: "participant_id,kind,key" },
        );
      if (error) throw new Error(error.message);
    },

    async updateEntryPayload(roomId, kind, key, payload) {
      const { error } = await db.from("entries").update({ payload }).eq("room_id", roomId).eq("kind", kind).eq("key", key);
      if (error) throw new Error(error.message);
    },

    async deleteEntry(roomId, kind, key) {
      const { error } = await db.from("entries").delete().eq("room_id", roomId).eq("kind", kind).eq("key", key);
      if (error) throw new Error(error.message);
    },

    async updateRoom(roomId, patch: RoomPatch) {
      const { error } = await db.from("rooms").update(patch).eq("id", roomId);
      if (error) throw new Error(error.message);
    },
  };
}
