import { beforeEach, describe, expect, it } from "vitest";
import { createMemoryStore } from "./memory-store";
import { createDrawRoom } from "./draws";
import { createListRoom } from "./lists";
import { createPollRoom } from "./polls";
import { RoomError, createScheduleRoom, finalizeSchedule, getRoomSnapshot, isRoomAdmin, submitAvailability } from "./rooms";

const NOW = new Date("2026-12-11T03:00:00Z");
const DATES = ["2027-01-16", "2027-01-09"];

beforeEach(() => {
  delete (globalThis as { __barengMemory?: unknown }).__barengMemory;
});

async function setup() {
  const store = createMemoryStore();
  const created = await createScheduleRoom(store, { title: "  Bukber   SMA 2015 ", dates: DATES }, NOW);
  return { store, ...created };
}

describe("createScheduleRoom", () => {
  it("normalises title and sorts dates", async () => {
    const { store, slug } = await setup();
    const snap = await getRoomSnapshot(store, slug, "schedule");
    expect(snap?.room.title).toBe("Bukber SMA 2015");
    expect(snap?.room.config).toEqual({ dates: ["2027-01-09", "2027-01-16"] });
    expect(JSON.stringify(snap)).not.toContain("adminTokenHash");
  });

  it("rejects past or invalid dates", async () => {
    const store = createMemoryStore();
    await expect(createScheduleRoom(store, { title: "x", dates: ["2026-12-01"] }, NOW)).rejects.toThrow(RoomError);
    await expect(createScheduleRoom(store, { title: "x", dates: ["nope"] }, NOW)).rejects.toThrow(RoomError);
    await expect(createScheduleRoom(store, { title: "", dates: DATES }, NOW)).rejects.toThrow(RoomError);
  });

  it("stores sorted, de-duplicated times", async () => {
    const store = createMemoryStore();
    const { slug } = await createScheduleRoom(store, { title: "x", dates: DATES, times: ["19:00", "16:00", "19:00"] }, NOW);
    expect((await getRoomSnapshot(store, slug, "schedule"))?.room.config).toEqual({
      dates: ["2027-01-09", "2027-01-16"],
      times: ["16:00", "19:00"],
    });
  });

  it("rejects bad times and too many combinations", async () => {
    const store = createMemoryStore();
    await expect(createScheduleRoom(store, { title: "x", dates: DATES, times: ["25:00"] }, NOW)).rejects.toThrow(RoomError);
    const many = Array.from({ length: 31 }, (_, i) => `2027-01-${String(i + 1).padStart(2, "0")}`);
    await expect(
      createScheduleRoom(store, { title: "x", dates: many, times: ["10:00", "13:00", "16:00"] }, NOW),
    ).rejects.toThrow(/maksimal/);
  });
});

describe("submitAvailability", () => {
  it("creates a participant, then edits the same one with its token", async () => {
    const { store, slug } = await setup();
    const first = await submitAvailability(store, slug, { name: "Sari", answers: { "2027-01-09": "yes" } });
    const second = await submitAvailability(store, slug, {
      participantToken: first.participantToken,
      name: "Sari P",
      answers: { "2027-01-09": "no", "2027-01-16": "maybe" },
    });
    expect(second.participantId).toBe(first.participantId);
    const snap = await getRoomSnapshot(store, slug, "schedule");
    expect(snap?.participants).toEqual([{ id: first.participantId, name: "Sari P" }]);
    expect(snap?.entries).toHaveLength(2);
  });

  it("treats an unknown token as a new participant", async () => {
    const { store, slug } = await setup();
    const a = await submitAvailability(store, slug, { participantToken: "forged", name: "A", answers: { "2027-01-09": "yes" } });
    expect(a.participantToken).not.toBe("forged");
  });

  it("accepts date+time slots only when the event has times", async () => {
    const store = createMemoryStore();
    const { slug, adminToken } = await createScheduleRoom(store, { title: "x", dates: DATES, times: ["19:00"] }, NOW);
    await submitAvailability(store, slug, { name: "A", answers: { "2027-01-09T19:00": "yes" } });
    await expect(
      submitAvailability(store, slug, { name: "B", answers: { "2027-01-09": "yes" } }),
    ).rejects.toThrow(RoomError);
    await finalizeSchedule(store, slug, adminToken, "2027-01-09T19:00");
    expect((await getRoomSnapshot(store, slug, "schedule"))?.room.final).toEqual({ slot: "2027-01-09T19:00" });
  });

  it("rejects dates outside the candidates", async () => {
    const { store, slug } = await setup();
    await expect(
      submitAvailability(store, slug, { name: "A", answers: { "2027-03-01": "yes" } }),
    ).rejects.toThrow(RoomError);
  });

  it("refuses answers once the room is finalized", async () => {
    const { store, slug, adminToken } = await setup();
    await finalizeSchedule(store, slug, adminToken, "2027-01-09");
    await expect(
      submitAvailability(store, slug, { name: "A", answers: { "2027-01-09": "yes" } }),
    ).rejects.toMatchObject({ code: "closed" });
  });
});

describe("finalizeSchedule", () => {
  it("requires the admin token", async () => {
    const { store, slug, adminToken } = await setup();
    await expect(finalizeSchedule(store, slug, "wrong", "2027-01-09")).rejects.toMatchObject({ code: "forbidden" });
    expect(await isRoomAdmin(store, slug, "schedule", adminToken)).toBe(true);
    expect(await isRoomAdmin(store, slug, "schedule", "wrong")).toBe(false);
  });

  it("closes and reopens", async () => {
    const { store, slug, adminToken } = await setup();
    await finalizeSchedule(store, slug, adminToken, "2027-01-16");
    expect((await getRoomSnapshot(store, slug, "schedule"))?.room).toMatchObject({ status: "closed", final: { slot: "2027-01-16" } });
    await finalizeSchedule(store, slug, adminToken, null);
    expect((await getRoomSnapshot(store, slug, "schedule"))?.room).toMatchObject({ status: "open", final: null });
  });
});

describe("room type and private entry isolation", () => {
  it("rejects snapshots and admin checks from another app", async () => {
    const store = createMemoryStore();
    const rooms = [
      { type: "schedule", ...await createScheduleRoom(store, { title: "Kumpul", dates: DATES }, NOW) },
      { type: "poll", ...await createPollRoom(store, { title: "Makan?", options: ["Sate", "Bakso"] }) },
      { type: "list", ...await createListRoom(store, { title: "Belanja" }) },
      { type: "draw", ...await createDrawRoom(store, { title: "Acak", mode: "wheel" }) },
    ] as const;

    for (const room of rooms) {
      expect((await getRoomSnapshot(store, room.slug, room.type))?.room.type).toBe(room.type);
      expect(await isRoomAdmin(store, room.slug, room.type, room.adminToken)).toBe(true);
      for (const wrongType of ["schedule", "poll", "list", "draw"] as const) {
        if (wrongType === room.type) continue;
        expect(await getRoomSnapshot(store, room.slug, wrongType)).toBeNull();
        expect(await isRoomAdmin(store, room.slug, wrongType, room.adminToken)).toBe(false);
      }
    }
  });

  it("does not let schedule finalize or reopen rooms from other apps", async () => {
    const store = createMemoryStore();
    for (const room of [
      await createPollRoom(store, { title: "Makan?", options: ["Sate", "Bakso"] }),
      await createListRoom(store, { title: "Belanja" }),
      await createDrawRoom(store, { title: "Acak", mode: "wheel" }),
    ]) {
      const before = await store.getRoomBySlug(room.slug);
      await expect(finalizeSchedule(store, room.slug, room.adminToken, null)).rejects.toMatchObject({ code: "not_found" });
      await expect(finalizeSchedule(store, room.slug, room.adminToken, "2027-01-09")).rejects.toMatchObject({ code: "not_found" });
      expect(await store.getRoomBySlug(room.slug)).toEqual(before);
    }
  });

  it("never includes gift entries in a snapshot, even with a token", async () => {
    const { store, slug, adminToken } = await setup();
    const { participantId, participantToken } = await submitAvailability(store, slug, {
      name: "Sari",
      answers: { "2027-01-09": "yes" },
    });
    const room = (await store.getRoomBySlug(slug))!;
    await store.putEntry(room.id, participantId, "gift", { key: "sari", payload: { target: "Raka" } });

    for (const token of [undefined, participantToken, adminToken]) {
      const snap = await getRoomSnapshot(store, slug, "schedule", token);
      expect(snap?.entries).toHaveLength(1);
      expect(snap?.entries.every((entry) => entry.kind !== "gift")).toBe(true);
      expect(JSON.stringify(snap)).not.toContain("Raka");
    }
  });
});

describe("shared room storage", () => {
  it("retries a slug collision when creating a room", async () => {
    const store = createMemoryStore();
    const create = store.createRoom.bind(store);
    let calls = 0;
    store.createRoom = async (input) => {
      if (++calls === 1) throw new Error("slug_taken");
      return create(input);
    };
    const room = await createScheduleRoom(store, { title: "Kumpul", dates: DATES }, NOW);
    expect(calls).toBe(2);
    expect((await getRoomSnapshot(store, room.slug, "schedule"))?.room.title).toBe("Kumpul");
  });

  it("keeps an entry's position when its payload is updated", async () => {
    const { store, slug } = await setup();
    const room = (await store.getRoomBySlug(slug))!;
    const participant = await store.upsertParticipant(room.id, "test-hash", "Sari");
    await store.putEntry(room.id, participant.id, "item", { key: "first", payload: { name: "A" } });
    await store.putEntry(room.id, participant.id, "item", { key: "second", payload: { name: "B" } });
    await store.putEntry(room.id, participant.id, "item", { key: "first", payload: { name: "Updated" } });
    expect((await store.listEntries(room.id)).map(({ key, payload }) => [key, payload.name])).toEqual([
      ["first", "Updated"],
      ["second", "B"],
    ]);
  });
});
