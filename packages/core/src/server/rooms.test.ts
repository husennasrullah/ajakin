import { beforeEach, describe, expect, it } from "vitest";
import { createMemoryStore } from "./memory-store";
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
    const snap = await getRoomSnapshot(store, slug);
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
    expect((await getRoomSnapshot(store, slug))?.room.config).toEqual({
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
    const snap = await getRoomSnapshot(store, slug);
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
    expect((await getRoomSnapshot(store, slug))?.room.final).toEqual({ slot: "2027-01-09T19:00" });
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
    expect(await isRoomAdmin(store, slug, adminToken)).toBe(true);
    expect(await isRoomAdmin(store, slug, "wrong")).toBe(false);
  });

  it("closes and reopens", async () => {
    const { store, slug, adminToken } = await setup();
    await finalizeSchedule(store, slug, adminToken, "2027-01-16");
    expect((await getRoomSnapshot(store, slug))?.room).toMatchObject({ status: "closed", final: { slot: "2027-01-16" } });
    await finalizeSchedule(store, slug, adminToken, null);
    expect((await getRoomSnapshot(store, slug))?.room).toMatchObject({ status: "open", final: null });
  });
});
