import { beforeEach, describe, expect, it } from "vitest";
import { signupSeats } from "../signup";
import { createMemoryStore } from "./memory-store";
import { getRoomSnapshot } from "./rooms";
import { createSignupRoom, getSignupIdentity, joinSignup, removeSignupSeat, updateSignupRoom } from "./signups";

beforeEach(() => { delete (globalThis as { __barengMemory?: unknown }).__barengMemory; });

describe("Ikutan", () => {
  it("validates the schedule and quota", async () => {
    const store = createMemoryStore();
    const now = new Date("2026-12-14T03:00:00Z");
    await expect(createSignupRoom(store, { title: "Futsal", quota: 0 }, now)).rejects.toMatchObject({ code: "invalid" });
    await expect(createSignupRoom(store, { title: "Futsal", quota: 4, date: "2026-12-13" }, now)).rejects.toMatchObject({ code: "invalid" });
    await expect(createSignupRoom(store, { title: "Futsal", quota: 4, time: "25:00" }, now)).rejects.toMatchObject({ code: "invalid" });
    const { slug } = await createSignupRoom(store, { title: "Futsal", quota: 4, date: "2026-12-15", time: "19:00", place: "GOR", fee: 25000 }, now);
    expect((await getRoomSnapshot(store, slug, "signup"))?.room.config).toEqual({ quota: 4, date: "2026-12-15", time: "19:00", place: "GOR", fee: 25000 });
  });

  it("promotes the first reserve after a cancellation and recalculates on quota change", async () => {
    const store = createMemoryStore();
    const { slug, adminToken } = await createSignupRoom(store, { title: "Futsal", quota: 2 });
    const a = await joinSignup(store, slug, { name: "Ani", friendName: "Budi" });
    const c = await joinSignup(store, slug, { name: "Cici" });
    let seats = signupSeats((await getRoomSnapshot(store, slug, "signup"))!.entries, 2);
    expect(seats.map((seat) => [seat.payload.name, seat.status, seat.waitNumber])).toEqual([
      ["Ani", "inti", null], ["Budi", "inti", null], ["Cici", "cadangan", 1],
    ]);
    await removeSignupSeat(store, slug, a.seatIds[1], { participantToken: a.participantToken });
    seats = signupSeats((await getRoomSnapshot(store, slug, "signup"))!.entries, 2);
    expect(seats.map((seat) => [seat.payload.name, seat.status])).toEqual([["Ani", "inti"], ["Cici", "inti"]]);
    await updateSignupRoom(store, slug, adminToken, { quota: 1 });
    seats = signupSeats((await getRoomSnapshot(store, slug, "signup"))!.entries, 1);
    expect(seats.map((seat) => seat.status)).toEqual(["inti", "cadangan"]);
    expect((await getSignupIdentity(store, slug, c.participantToken)).name).toBe("Cici");
  });

  it("allows one friend per identity and prevents duplicate self-registration", async () => {
    const store = createMemoryStore();
    const { slug } = await createSignupRoom(store, { title: "Trip", quota: 1 });
    const a = await joinSignup(store, slug, { name: "Ani" });
    await expect(joinSignup(store, slug, { name: "Ani", participantToken: a.participantToken })).rejects.toMatchObject({ code: "invalid" });
    await joinSignup(store, slug, { name: "Ani", friendName: "Budi", participantToken: a.participantToken });
    await expect(joinSignup(store, slug, { name: "Ani", friendName: "Cici", participantToken: a.participantToken })).rejects.toMatchObject({ code: "invalid" });
    await expect(joinSignup(store, slug, { name: "Ani", friendName: "Ani" })).rejects.toMatchObject({ code: "invalid" });
    expect(signupSeats((await getRoomSnapshot(store, slug, "signup"))!.entries, 1).map((seat) => seat.status)).toEqual(["inti", "cadangan"]);
  });

  it("checks ownership and lets cancellation work after registration closes", async () => {
    const store = createMemoryStore();
    const { slug, adminToken } = await createSignupRoom(store, { title: "Kelas", quota: 1 });
    const a = await joinSignup(store, slug, { name: "Ani" });
    const b = await joinSignup(store, slug, { name: "Budi" });
    await expect(removeSignupSeat(store, slug, b.seatIds[0], { participantToken: a.participantToken })).rejects.toMatchObject({ code: "forbidden" });
    await expect(updateSignupRoom(store, slug, "wrong", { quota: 2 })).rejects.toMatchObject({ code: "forbidden" });
    await updateSignupRoom(store, slug, adminToken, { closed: true });
    await expect(joinSignup(store, slug, { name: "Cici" })).rejects.toMatchObject({ code: "closed" });
    await removeSignupSeat(store, slug, a.seatIds[0], { participantToken: a.participantToken });
    const seats = signupSeats((await getRoomSnapshot(store, slug, "signup"))!.entries, 1);
    expect(seats.map((seat) => [seat.payload.name, seat.status])).toEqual([["Budi", "inti"]]);
    await updateSignupRoom(store, slug, adminToken, { closed: false });
    expect((await getRoomSnapshot(store, slug, "signup"))?.room.status).toBe("open");
  });
});
