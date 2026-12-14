import { beforeEach, describe, expect, it } from "vitest";
import { allocateRupiah, BILL_PAYMENT } from "../bill";
import { addBillItem, claimBillItem, createBillRoom, getBillIdentity, joinBill, lockBill, removeBillItem, setBillPayment } from "./bills";
import { createMemoryStore } from "./memory-store";
import { getRoomSnapshot } from "./rooms";

beforeEach(() => { delete (globalThis as { __barengMemory?: unknown }).__barengMemory; });

describe("Patungan", () => {
  it("allocates every rupiah without losing a remainder", () => {
    expect(allocateRupiah(100, [1, 1, 1])).toEqual([34, 33, 33]);
    expect(allocateRupiah(5, [1, 2])).toEqual([2, 3]);
    expect(allocateRupiah(1_000_000_000, [1, 1, 1]).reduce((a, b) => a + b)).toBe(1_000_000_000);
  });

  it("locks equal shares, then requires transfer before admin receipt", async () => {
    const store = createMemoryStore();
    const { slug, adminToken } = await createBillRoom(store, { title: "Lapangan", mode: "equal", total: 100 });
    const a = await joinBill(store, slug, { name: "Ani" });
    const b = await joinBill(store, slug, { name: "Budi" });
    const c = await joinBill(store, slug, { name: "Cici" });
    const final = await lockBill(store, slug, adminToken);
    expect([a, b, c].map((person) => final.amounts[person.participantId])).toEqual([34, 33, 33]);
    await expect(joinBill(store, slug, { name: "Didi" })).rejects.toMatchObject({ code: "closed" });
    await expect(setBillPayment(store, slug, { adminToken, participantId: a.participantId, status: "received" })).rejects.toMatchObject({ code: "invalid" });
    await expect(setBillPayment(store, slug, { adminToken, participantId: a.participantId, status: "transferred" })).rejects.toMatchObject({ code: "invalid" });
    await setBillPayment(store, slug, { participantToken: a.participantToken, status: "transferred" });
    await setBillPayment(store, slug, { adminToken, participantId: a.participantId, status: "received" });
    await expect(setBillPayment(store, slug, { participantToken: a.participantToken, status: "pending" })).rejects.toMatchObject({ code: "invalid" });
    const snap = (await getRoomSnapshot(store, slug, "bill"))!;
    expect(snap.entries.find((entry) => entry.kind === BILL_PAYMENT)?.payload.status).toBe("received");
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
});
