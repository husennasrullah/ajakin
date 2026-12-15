import { beforeEach, describe, expect, it } from "vitest";
import { allocateRupiah, billBreakdown, billMembers, billPaymentStatus, BILL_PAYMENT, type BillConfig } from "../bill";
import {
  addBillItem, addBillPerson, claimBillItem, createBillRoom, getBillIdentity, joinBill, lockBill, removeBillItem,
  removeBillPerson, reopenBill, setBillPayment, updateBillSettings,
} from "./bills";
import { createMemoryStore } from "./memory-store";
import { getRoomSnapshot } from "./rooms";

beforeEach(() => { delete (globalThis as { __barengMemory?: unknown }).__barengMemory; });

describe("Patungan", () => {
  it("allocates every rupiah without losing a remainder", () => {
    expect(allocateRupiah(100, [1, 1, 1])).toEqual([34, 33, 33]);
    expect(allocateRupiah(5, [1, 2])).toEqual([2, 3]);
    expect(allocateRupiah(1_000_000_000, [1, 1, 1]).reduce((a, b) => a + b)).toBe(1_000_000_000);
  });

  it("locks equal shares and tracks transfer and receipt", async () => {
    const store = createMemoryStore();
    const { slug, adminToken } = await createBillRoom(store, { title: "Lapangan", mode: "equal", total: 100 });
    const a = await joinBill(store, slug, { name: "Ani" });
    const b = await joinBill(store, slug, { name: "Budi" });
    const c = await joinBill(store, slug, { name: "Cici" });
    const final = await lockBill(store, slug, adminToken);
    expect([a, b, c].map((person) => final.amounts[person.participantId])).toEqual([34, 33, 33]);
    await expect(joinBill(store, slug, { name: "Didi" })).rejects.toMatchObject({ code: "closed" });
    await expect(setBillPayment(store, slug, { adminToken, participantId: a.participantId, status: "transferred" })).rejects.toMatchObject({ code: "invalid" });
    await expect(setBillPayment(store, slug, { participantToken: a.participantToken, status: "received" })).rejects.toMatchObject({ code: "forbidden" });
    // Cash: the admin may confirm without a transfer mark, and undo it.
    await setBillPayment(store, slug, { adminToken, participantId: c.participantId, status: "received" });
    await setBillPayment(store, slug, { adminToken, participantId: c.participantId, status: "pending" });
    await setBillPayment(store, slug, { participantToken: a.participantToken, status: "transferred" });
    await setBillPayment(store, slug, { adminToken, participantId: a.participantId, status: "received" });
    await expect(setBillPayment(store, slug, { participantToken: a.participantToken, status: "pending" })).rejects.toMatchObject({ code: "invalid" });
    const snap = (await getRoomSnapshot(store, slug, "bill"))!;
    expect(snap.entries.find((entry) => entry.kind === BILL_PAYMENT && entry.participantId === a.participantId)?.payload.status).toBe("received");
    expect(JSON.stringify(snap)).not.toContain(adminToken);
  });

  it("splits shared items and fees exactly, rejects unclaimed items", async () => {
    const store = createMemoryStore();
    const { slug, adminToken } = await createBillRoom(store, { title: "Makan", mode: "split", tax: 10, service: 5, discount: 3 });
    const a = await joinBill(store, slug, { name: "Ani" });
    const b = await joinBill(store, slug, { name: "Budi" });
    const shared = await addBillItem(store, slug, adminToken, { name: "Nasi", price: 101 });
    const solo = await addBillItem(store, slug, adminToken, { name: "Teh", price: 30 });
    await claimBillItem(store, slug, a.participantToken, shared.itemId, true);
    await claimBillItem(store, slug, b.participantToken, shared.itemId, true);
    await expect(lockBill(store, slug, adminToken)).rejects.toMatchObject({ code: "invalid" });
    await claimBillItem(store, slug, b.participantToken, solo.itemId, true);
    const final = await lockBill(store, slug, adminToken);
    expect(final.total).toBe(143);
    expect(Object.values(final.amounts).reduce((x, y) => x + y)).toBe(143);
    expect(final.amounts[a.participantId]).toBeGreaterThan(0);
    expect(final.amounts[b.participantId]).toBeGreaterThan(final.amounts[a.participantId]!);
    await expect(claimBillItem(store, slug, a.participantToken, solo.itemId, true)).rejects.toMatchObject({ code: "closed" });
  });

  it("removes item claims and locks free or fixed urunan", async () => {
    const store = createMemoryStore();
    const split = await createBillRoom(store, { title: "Makan", mode: "split" });
    const a = await joinBill(store, split.slug, { name: "Ani" });
    const item = await addBillItem(store, split.slug, split.adminToken, { name: "Roti", price: 20 });
    await claimBillItem(store, split.slug, a.participantToken, item.itemId, true);
    await removeBillItem(store, split.slug, split.adminToken, item.itemId);
    expect((await getRoomSnapshot(store, split.slug, "bill"))!.entries.every((entry) => entry.kind !== "claim")).toBe(true);

    const free = await createBillRoom(store, { title: "Kado", mode: "fund", target: 100 });
    await expect(joinBill(store, free.slug, { name: "Ani", amount: 0 })).rejects.toMatchObject({ code: "invalid" });
    const person = await joinBill(store, free.slug, { name: "Ani", amount: 60 });
    expect((await getBillIdentity(store, free.slug, person.participantToken)).name).toBe("Ani");
    expect(await lockBill(store, free.slug, free.adminToken)).toMatchObject({ total: 60, target: 100 });

    const fixed = await createBillRoom(store, { title: "Kas", mode: "fund", target: 100, fixedAmount: 25 });
    await joinBill(store, fixed.slug, { name: "Budi" });
    expect((await lockBill(store, fixed.slug, fixed.adminToken)).total).toBe(25);
  });

  it("checks room type and ownership", async () => {
    const store = createMemoryStore();
    const { slug, adminToken } = await createBillRoom(store, { title: "Makan", mode: "split" });
    const item = await addBillItem(store, slug, adminToken, { name: "Nasi", price: 20 });
    await expect(claimBillItem(store, slug, "fake", item.itemId, true)).rejects.toMatchObject({ code: "forbidden" });
    await expect(lockBill(store, slug, "fake")).rejects.toMatchObject({ code: "forbidden" });
    expect(await getRoomSnapshot(store, slug, "draw")).toBeNull();
  });

  it("joins the organizer as payer who never owes a transfer", async () => {
    const store = createMemoryStore();
    const room = await createBillRoom(store, { title: "Lapangan", mode: "equal", total: 90, adminName: "Rani" });
    expect(room.participantId).toBeDefined();
    const a = await joinBill(store, room.slug, { name: "Ani" });
    await addBillPerson(store, room.slug, room.adminToken, { name: "Budi" });
    expect((await getBillIdentity(store, room.slug, room.adminToken)).name).toBe("Rani");
    await expect(joinBill(store, room.slug, { name: "Bukan admin", participantToken: room.adminToken })).rejects.toMatchObject({ code: "invalid" });
    await expect(removeBillPerson(store, room.slug, room.adminToken, room.participantId)).rejects.toMatchObject({ code: "invalid" });
    const final = await lockBill(store, room.slug, room.adminToken);
    expect(Object.values(final.amounts)).toEqual([30, 30, 30]);
    await expect(setBillPayment(store, room.slug, { participantToken: room.adminToken, status: "transferred" })).rejects.toMatchObject({ code: "invalid" });
    const snap = (await getRoomSnapshot(store, room.slug, "bill"))!;
    const statuses = billMembers(snap.entries).map((m) => [m.name, m.payer, billPaymentStatus(snap.entries, m)]);
    expect(statuses).toEqual([["Rani", true, "received"], ["Ani", false, "pending"], ["Budi", false, "pending"]]);
    expect(a.participantToken).not.toBe(room.adminToken);
    expect(JSON.stringify(snap)).not.toContain(room.adminToken);
  });

  it("applies service on the discounted subtotal and tax on top, like a receipt", () => {
    const config: BillConfig = { mode: "split", servicePercent: 5, taxPercent: 10, discount: 10_000 };
    const entries = [
      { participantId: "a", kind: "member", key: "a", payload: { name: "Ani" } },
      { participantId: "b", kind: "member", key: "b", payload: { name: "Budi" } },
      { participantId: "a", kind: "bill_item", key: "i1", payload: { name: "Es teh", price: 5_000, qty: 4 } },
      { participantId: "a", kind: "bill_item", key: "i2", payload: { name: "Nasi", price: 90_000 } },
      { participantId: "a", kind: "bill_item", key: "i3", payload: { name: "Kopi", price: 20_000 } },
      { participantId: "a", kind: "claim", key: "a:i1", payload: { itemId: "i1" } },
      { participantId: "b", kind: "claim", key: "b:i1", payload: { itemId: "i1" } },
      { participantId: "a", kind: "claim", key: "a:i2", payload: { itemId: "i2" } },
    ];
    const live = billBreakdown(config, entries);
    // 20.000 shared + 90.000 = 110.000; -10.000 = 100.000; service 5.000; tax 10.500.
    expect(live).toMatchObject({ subtotal: 110_000, discount: 10_000, service: 5_000, tax: 10_500, total: 115_500 });
    expect(live.amounts.a! + live.amounts.b!).toBe(115_500);
    expect(live.unclaimed.map((item) => item.name)).toEqual(["Kopi"]);
  });

  it("lets members add their own orders and the admin pick for others", async () => {
    const store = createMemoryStore();
    const room = await createBillRoom(store, { title: "Makan", mode: "split", adminName: "Rani", taxPercent: 10, servicePercent: 0 });
    const a = await joinBill(store, room.slug, { name: "Ani" });
    const b = await joinBill(store, room.slug, { name: "Budi" });
    const nophone = await addBillPerson(store, room.slug, room.adminToken, { name: "Cici" });
    const own = await addBillItem(store, room.slug, a.participantToken, { name: "Es teh", price: 5_000, qty: 2 });
    await expect(removeBillItem(store, room.slug, b.participantToken, own.itemId)).rejects.toMatchObject({ code: "forbidden" });
    const receipt = await addBillItem(store, room.slug, room.adminToken, { name: "Nasi", price: 30_000 });
    await expect(claimBillItem(store, room.slug, a.participantToken, receipt.itemId, true, nophone.participantId)).rejects.toMatchObject({ code: "forbidden" });
    await claimBillItem(store, room.slug, room.adminToken, receipt.itemId, true, nophone.participantId);
    await claimBillItem(store, room.slug, room.adminToken, receipt.itemId, true);
    await expect(addBillItem(store, room.slug, a.participantToken, { name: "Kue", price: 1, qty: 0 })).rejects.toMatchObject({ code: "invalid" });
    await updateBillSettings(store, room.slug, room.adminToken, { taxPercent: 0, servicePercent: 0 });
    const final = await lockBill(store, room.slug, room.adminToken);
    expect(final.amounts[a.participantId]).toBe(10_000);
    expect(final.amounts[nophone.participantId]).toBe(15_000);
    expect(final.amounts[room.participantId!]).toBe(15_000);
    expect(final.amounts[b.participantId]).toBe(0);
    await expect(updateBillSettings(store, room.slug, room.adminToken, { taxPercent: 5 })).rejects.toMatchObject({ code: "closed" });
  });

  it("reopens a locked bill and resets payments", async () => {
    const store = createMemoryStore();
    const room = await createBillRoom(store, { title: "Kas", mode: "equal", total: 100 });
    const a = await joinBill(store, room.slug, { name: "Ani" });
    const b = await joinBill(store, room.slug, { name: "Budi" });
    await lockBill(store, room.slug, room.adminToken);
    await setBillPayment(store, room.slug, { participantToken: a.participantToken, status: "transferred" });
    await expect(reopenBill(store, room.slug, a.participantToken)).rejects.toMatchObject({ code: "forbidden" });
    await reopenBill(store, room.slug, room.adminToken);
    await removeBillPerson(store, room.slug, room.adminToken, b.participantId);
    await updateBillSettings(store, room.slug, room.adminToken, { total: 120 });
    const snap = (await getRoomSnapshot(store, room.slug, "bill"))!;
    expect(snap.room).toMatchObject({ status: "open", final: null });
    expect(snap.entries.some((entry) => entry.kind === BILL_PAYMENT)).toBe(false);
    expect((await lockBill(store, room.slug, room.adminToken)).amounts).toEqual({ [a.participantId]: 120 });
  });
});
