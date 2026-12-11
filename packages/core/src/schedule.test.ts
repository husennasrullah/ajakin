import { describe, expect, it } from "vitest";
import { formatDateLong, isISODate, monthGrid, todayWIB } from "./dates";
import { summarizeSchedule } from "./schedule";
import { formatSlotLong, isSlotKey, parseSlot, scheduleSlots, slotKey } from "./slots";
import type { PublicEntry } from "./types";

const people = [
  { id: "a", name: "Raka" },
  { id: "b", name: "Sari" },
  { id: "c", name: "Dimas" },
];
const av = (participantId: string, key: string, status: string): PublicEntry => ({
  participantId,
  kind: "availability",
  key,
  payload: { status },
});

describe("summarizeSchedule", () => {
  it("ranks by yes, then maybe, then earliest date", () => {
    const dates = ["2027-01-09", "2027-01-10", "2027-01-16"];
    const s = summarizeSchedule(dates, people, [
      av("a", "2027-01-09", "yes"),
      av("b", "2027-01-09", "maybe"),
      av("a", "2027-01-16", "yes"),
      av("b", "2027-01-16", "yes"),
      av("c", "2027-01-10", "yes"),
      av("a", "2027-01-10", "maybe"),
    ]);
    expect(s.ranked.map((t) => t.slot)).toEqual(["2027-01-16", "2027-01-09", "2027-01-10"]);
    expect(s.best?.yes).toEqual(["Raka", "Sari"]);
    expect(s.respondents).toBe(3);
  });

  it("has no best date when nobody can come", () => {
    const s = summarizeSchedule(["2027-01-09"], people, [av("a", "2027-01-09", "no")]);
    expect(s.best).toBeNull();
    expect(s.ranked[0]?.no).toEqual(["Raka"]);
  });

  it("ignores entries for unknown dates, people or statuses", () => {
    const s = summarizeSchedule(["2027-01-09"], people, [
      av("a", "2027-02-01", "yes"),
      av("zzz", "2027-01-09", "yes"),
      av("b", "2027-01-09", "sure"),
    ]);
    expect(s.respondents).toBe(0);
    expect(s.best).toBeNull();
  });
});

describe("dates", () => {
  it("validates real calendar dates only", () => {
    expect(isISODate("2027-01-16")).toBe(true);
    expect(isISODate("2027-02-30")).toBe(false);
    expect(isISODate("16-01-2027")).toBe(false);
  });

  it("formats in Indonesian", () => {
    expect(formatDateLong("2027-01-16")).toBe("Sabtu, 16 Jan");
  });

  it("builds a Monday-first month grid", () => {
    const grid = monthGrid(2027, 0); // January 2027 starts on a Friday
    expect(grid.slice(0, 5)).toEqual([null, null, null, null, "2027-01-01"]);
    expect(grid.filter(Boolean)).toHaveLength(31);
  });

  it("uses WIB for today", () => {
    expect(todayWIB(new Date("2026-12-11T18:00:00Z"))).toBe("2026-12-12");
  });
});

describe("slots", () => {
  it("uses plain dates when there are no times", () => {
    expect(scheduleSlots({ dates: ["2027-01-09", "2027-01-10"] })).toEqual(["2027-01-09", "2027-01-10"]);
  });

  it("crosses dates with times in chronological order", () => {
    const slots = scheduleSlots({ dates: ["2027-01-09", "2027-01-10"], times: ["16:00", "19:00"] });
    expect(slots).toEqual(["2027-01-09T16:00", "2027-01-09T19:00", "2027-01-10T16:00", "2027-01-10T19:00"]);
    expect([...slots].sort()).toEqual(slots);
  });

  it("round-trips and validates keys", () => {
    expect(parseSlot(slotKey("2027-01-16", "19:00"))).toEqual({ date: "2027-01-16", time: "19:00" });
    expect(parseSlot("2027-01-16")).toEqual({ date: "2027-01-16", time: null });
    expect(isSlotKey("2027-01-16T19:00")).toBe(true);
    expect(isSlotKey("2027-01-16T24:00")).toBe(false);
  });

  it("formats with an Indonesian time", () => {
    expect(formatSlotLong("2027-01-16T19:00")).toBe("Sabtu, 16 Jan · 19.00");
  });
});
