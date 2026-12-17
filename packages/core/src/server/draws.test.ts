import { beforeEach, describe, expect, it, vi } from "vitest";
import { DRAW_KIND, GIFT_KIND, MEMBER_KIND, balancedGroups, drawMembers, giftCircle } from "../draw";
import { createMemoryStore } from "./memory-store";
import { addDrawMember, createDrawRoom, getDrawMemberIdentity, getGiftAssignment, performDraw, removeDrawMember } from "./draws";
import { getRoomSnapshot } from "./rooms";

beforeEach(() => {
  delete (globalThis as { __barengMemory?: unknown }).__barengMemory;
});

describe("draw math", () => {
  it("balances remainder across groups without losing a member", () => {
    const groups = balancedGroups(["A", "B", "C", "D", "E", "F", "G"], 3, () => 0);
    expect(groups.map((group) => group.length)).toEqual([3, 2, 2]);
    expect(groups.flat().sort()).toEqual(["A", "B", "C", "D", "E", "F", "G"]);
  });

  it("assigns one distinct recipient to each giver", () => {
    const ids = ["A", "B", "C", "D"];
    const assignments = giftCircle(ids, () => 0);
    expect([...assignments.keys()].sort()).toEqual(ids);
    expect([...assignments.values()].sort()).toEqual(ids);
    for (const [giver, recipient] of assignments) expect(recipient).not.toBe(giver);
  });
});

describe("Acakin rooms", () => {
  it("creates a large initial list in one batch and keeps its order", async () => {
    const store = createMemoryStore();
    const batch = vi.spyOn(store, "insertParticipantsWithEntries");
    const individual = vi.spyOn(store, "upsertParticipant");
    const names = Array.from({ length: 100 }, (_, index) => `Nama ${index + 1}`);
    const { slug } = await createDrawRoom(store, { title: "Undian", mode: "wheel", names });
    const snapshot = (await getRoomSnapshot(store, slug, "draw"))!;
    expect(drawMembers(snapshot.entries).map((member) => member.name)).toEqual(names);
    expect(snapshot.participants).toHaveLength(100);
    expect(batch).toHaveBeenCalledOnce();
    expect(individual).not.toHaveBeenCalled();
  });

  it("creates a wheel, records numbered results, and can exclude previous winners", async () => {
    const store = createMemoryStore();
    const { slug, adminToken } = await createDrawRoom(store, {
      title: "Presentasi duluan",
      mode: "wheel",
      names: ["Sari", "Raka"],
      removeWinner: true,
    });
    const first = await performDraw(store, slug, adminToken);
    const second = await performDraw(store, slug, adminToken);
    expect([first.number, second.number]).toEqual([1, 2]);
    expect(first.winnerId).not.toBe(second.winnerId);
    await expect(performDraw(store, slug, adminToken)).rejects.toMatchObject({ code: "invalid" });
    const snapshot = (await getRoomSnapshot(store, slug, "draw"))!;
    expect(snapshot.entries.filter((entry) => entry.kind === DRAW_KIND)).toHaveLength(2);
    expect(snapshot.room.final).toMatchObject(second);
  });

  it("creates balanced groups by maximum group size", async () => {
    const store = createMemoryStore();
    const { slug, adminToken } = await createDrawRoom(store, {
      title: "Bagi tim",
      mode: "groups",
      groupBy: { by: "size", value: 2 },
      names: ["A", "B", "C", "D", "E"],
    });
    const result = await performDraw(store, slug, adminToken);
    expect(result.groups?.map((group) => group.length)).toEqual([2, 2, 1]);
    expect(result.groups?.flat().sort()).toEqual(["A", "B", "C", "D", "E"]);
  });

  it("keeps gift assignments private and reveals only the holder's target", async () => {
    const store = createMemoryStore();
    const { slug, adminToken } = await createDrawRoom(store, { title: "Tukar kado", mode: "gift", budget: 50000 });
    const joined = [];
    for (const name of ["Sari", "Raka", "Dimas", "Nina"]) {
      joined.push(await addDrawMember(store, slug, { name, wishlist: `${name} wishlist` }));
    }
    const result = await performDraw(store, slug, adminToken);
    expect(result).toEqual({ number: 1 });
    const snapshot = (await getRoomSnapshot(store, slug, "draw", adminToken))!;
    expect(snapshot.room.status).toBe("closed");
    expect(snapshot.entries.every((entry) => entry.kind !== GIFT_KIND)).toBe(true);
    expect(snapshot.entries.filter((entry) => entry.kind === MEMBER_KIND)).toHaveLength(4);
    expect(JSON.stringify(snapshot)).not.toContain("targetId");
    const targets = new Set<string>();
    for (const member of joined) {
      const identity = await getDrawMemberIdentity(store, slug, member.participantToken);
      expect(identity.memberId).toBe(member.memberId);
      expect(identity.wishlist).toBe(`${identity.name} wishlist`);
      const own = await getGiftAssignment(store, slug, member.participantToken);
      expect(own.target.name).not.toBe(drawMembers(snapshot.entries).find((entry) => entry.id === member.memberId)?.name);
      targets.add(own.target.name);
    }
    expect(targets.size).toBe(4);
    await expect(getGiftAssignment(store, slug, adminToken)).rejects.toMatchObject({ code: "forbidden" });
    await expect(addDrawMember(store, slug, { name: "Terlambat" })).rejects.toMatchObject({ code: "closed" });
  });

  it("reopens and clears all gifts when someone cancels, then redraws", async () => {
    const store = createMemoryStore();
    const { slug, adminToken } = await createDrawRoom(store, { title: "Kado", mode: "gift" });
    const joined = [];
    for (const name of ["A", "B", "C", "D"]) joined.push(await addDrawMember(store, slug, { name }));
    await performDraw(store, slug, adminToken);
    await removeDrawMember(store, slug, joined[0]!.memberId, undefined, joined[0]!.participantToken);
    const snapshot = (await getRoomSnapshot(store, slug, "draw"))!;
    expect(snapshot.room.status).toBe("open");
    expect(snapshot.room.final).toBeNull();
    expect((await store.listEntries(snapshot.room.id)).filter((entry) => entry.kind === GIFT_KIND)).toEqual([]);
    await expect(getGiftAssignment(store, slug, joined[1]!.participantToken)).rejects.toMatchObject({ code: "closed" });
    const redrawn = await performDraw(store, slug, adminToken);
    expect(redrawn.number).toBe(2);
    expect((await store.listEntries(snapshot.room.id)).filter((entry) => entry.kind === GIFT_KIND)).toHaveLength(3);
  });

  it("enforces member ownership and gift join rules", async () => {
    const store = createMemoryStore();
    const wheel = await createDrawRoom(store, { title: "Roda", mode: "wheel" });
    const sari = await addDrawMember(store, wheel.slug, { name: "Sari" });
    const raka = await addDrawMember(store, wheel.slug, { name: "Raka" });
    await expect(removeDrawMember(store, wheel.slug, sari.memberId, undefined, raka.participantToken)).rejects.toMatchObject({ code: "forbidden" });
    await removeDrawMember(store, wheel.slug, sari.memberId, wheel.adminToken, undefined);
    expect(drawMembers((await getRoomSnapshot(store, wheel.slug, "draw"))!.entries).map((m) => m.name)).toEqual(["Raka"]);
    const gift = await createDrawRoom(store, { title: "Kado", mode: "gift" });
    await expect(addDrawMember(store, gift.slug, { name: "Sari", adminToken: gift.adminToken })).rejects.toMatchObject({ code: "invalid" });
    await expect(createDrawRoom(store, { title: "Kado", mode: "gift", names: ["Sari"] })).rejects.toMatchObject({ code: "invalid" });
  });

  it("lets the admin lock the name list and keeps one name per link joiner", async () => {
    const store = createMemoryStore();
    const locked = await createDrawRoom(store, { title: "Makan di mana", mode: "wheel", names: ["Bakso", "Sate"], selfJoin: false });
    await expect(addDrawMember(store, locked.slug, { name: "Sari" })).rejects.toMatchObject({ code: "forbidden" });
    await addDrawMember(store, locked.slug, { name: "Soto", adminToken: locked.adminToken });
    const lockedSnap = (await getRoomSnapshot(store, locked.slug, "draw"))!;
    expect(drawMembers(lockedSnap.entries).map((m) => m.name)).toEqual(["Bakso", "Sate", "Soto"]);
    expect(lockedSnap.room.config).toMatchObject({ selfJoin: false });

    const open = await createDrawRoom(store, { title: "Kelompok", mode: "groups", groupBy: { by: "groups", value: 2 } });
    const sari = await addDrawMember(store, open.slug, { name: "Sari" });
    const again = await addDrawMember(store, open.slug, { name: "Sari W", participantToken: sari.participantToken });
    expect(again.memberId).toBe(sari.memberId);
    expect(drawMembers((await getRoomSnapshot(store, open.slug, "draw"))!.entries).map((m) => m.name)).toEqual(["Sari W"]);
  });
});
