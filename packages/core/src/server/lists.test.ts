import { beforeEach, describe, expect, it } from "vitest";
import { MAX_ITEMS, summarizeList } from "../list";
import { createMemoryStore } from "./memory-store";
import { addItem, createListRoom, removeItem, setItemBought, setItemUnavailable, setListClosed } from "./lists";
import { RoomError, createScheduleRoom, getRoomSnapshot } from "./rooms";

beforeEach(() => {
  delete (globalThis as { __barengMemory?: unknown }).__barengMemory;
});

async function setup() {
  const store = createMemoryStore();
  const created = await createListRoom(store, { title: "  Titipan   kos ", shopper: "Dimas", store: "Indomaret" });
  return { store, ...created };
}

async function items(store: ReturnType<typeof createMemoryStore>, slug: string) {
  const snap = (await getRoomSnapshot(store, slug, "list"))!;
  return summarizeList(snap.participants, snap.entries);
}

describe("createListRoom", () => {
  it("normalises the title and keeps only the config that was given", async () => {
    const { store, slug } = await setup();
    const snap = (await getRoomSnapshot(store, slug, "list"))!;
    expect(snap.room.type).toBe("list");
    expect(snap.room.title).toBe("Titipan kos");
    expect(snap.room.config).toEqual({ shopper: "Dimas", store: "Indomaret" });
    expect(JSON.stringify(snap)).not.toContain("adminTokenHash");

    const bare = await createListRoom(store, { title: "x" });
    expect(((await getRoomSnapshot(store, bare.slug, "list"))!).room.config).toEqual({});
  });

  it("requires a title", async () => {
    await expect(createListRoom(createMemoryStore(), { title: "  " })).rejects.toThrow(RoomError);
  });
});

describe("addItem", () => {
  it("adds items under the same participant and keeps insertion order", async () => {
    const { store, slug } = await setup();
    const first = await addItem(store, slug, { name: "Sari", item: "Indomie goreng", qty: 4 });
    await addItem(store, slug, { name: "Sari", participantToken: first.participantToken, item: "Roti", note: " tawar " });
    await addItem(store, slug, { name: "Raka", item: "Susu" });

    const list = await items(store, slug);
    expect(list.items.map((i) => [i.name, i.qty, i.ownerName, i.note])).toEqual([
      ["Indomie goreng", 4, "Sari", undefined],
      ["Roti", 1, "Sari", "tawar"],
      ["Susu", 1, "Raka", undefined],
    ]);
    expect(list).toMatchObject({ done: 0, total: 3 });
    expect((await getRoomSnapshot(store, slug, "list"))!.participants).toHaveLength(2);
  });

  it("rejects bad names and quantities", async () => {
    const { store, slug } = await setup();
    const bad = (extra: object) => addItem(store, slug, { name: "Sari", item: "Telur", ...extra });
    await expect(bad({ item: " " })).rejects.toThrow(/wajib/);
    await expect(bad({ qty: 0 })).rejects.toThrow(/Jumlah/);
    await expect(bad({ qty: 1.5 })).rejects.toThrow(/Jumlah/);
    await expect(bad({ qty: "2" })).rejects.toThrow(/Jumlah/);
    await expect(addItem(store, slug, { name: "", item: "Telur" })).rejects.toThrow(/Nama/);
  });

  it("refuses when closed, full, or on the wrong room type", async () => {
    const { store, slug, adminToken } = await setup();
    await setListClosed(store, slug, adminToken, true);
    await expect(addItem(store, slug, { name: "Sari", item: "Telur" })).rejects.toMatchObject({ code: "closed" });

    const other = await createListRoom(store, { title: "Penuh" });
    for (let i = 0; i < MAX_ITEMS; i++) await addItem(store, other.slug, { name: "Sari", item: `Barang ${i}` });
    await expect(addItem(store, other.slug, { name: "Sari", item: "Satu lagi" })).rejects.toMatchObject({
      code: "full",
    });

    const schedule = await createScheduleRoom(store, { title: "x", dates: ["2999-01-01"] });
    await expect(addItem(store, schedule.slug, { name: "Sari", item: "Telur" })).rejects.toThrow(/tidak cocok/);
  });
});

describe("setItemBought", () => {
  it("lets only the admin tick and untick items", async () => {
    const { store, slug, adminToken } = await setup();
    const { itemId, participantToken } = await addItem(store, slug, { name: "Sari", item: "Telur" });

    await expect(setItemBought(store, slug, participantToken, itemId, true)).rejects.toMatchObject({
      code: "forbidden",
    });
    await setItemBought(store, slug, adminToken, itemId, true);
    expect(await items(store, slug)).toMatchObject({ done: 1, total: 1 });
    await setItemBought(store, slug, adminToken, itemId, false);
    expect((await items(store, slug)).done).toBe(0);

    await expect(setItemBought(store, slug, adminToken, "nope", true)).rejects.toMatchObject({ code: "not_found" });
    await expect(setItemBought(store, slug, adminToken, itemId, "yes")).rejects.toThrow(RoomError);
  });

  it("still works after the list is closed", async () => {
    const { store, slug, adminToken } = await setup();
    const { itemId } = await addItem(store, slug, { name: "Sari", item: "Telur" });
    await setListClosed(store, slug, adminToken, true);
    await setItemBought(store, slug, adminToken, itemId, true);
    expect((await items(store, slug)).done).toBe(1);
  });
});

describe("setItemUnavailable", () => {
  it("lets only the admin mark an item as not at the store, also after closing", async () => {
    const { store, slug, adminToken } = await setup();
    const { itemId, participantToken } = await addItem(store, slug, { name: "Sari", item: "Telur" });

    await expect(setItemUnavailable(store, slug, participantToken, itemId, true)).rejects.toMatchObject({
      code: "forbidden",
    });
    await expect(setItemUnavailable(store, slug, adminToken, itemId, "yes")).rejects.toThrow(RoomError);
    await expect(setItemUnavailable(store, slug, adminToken, "nope", true)).rejects.toMatchObject({
      code: "not_found",
    });

    await setListClosed(store, slug, adminToken, true);
    await setItemUnavailable(store, slug, adminToken, itemId, true);
    expect(await items(store, slug)).toMatchObject({ done: 0, unavailable: 1, total: 1 });
    await setItemUnavailable(store, slug, adminToken, itemId, false);
    expect((await items(store, slug)).unavailable).toBe(0);
  });

  it("keeps bought and unavailable mutually exclusive", async () => {
    const { store, slug, adminToken } = await setup();
    const { itemId } = await addItem(store, slug, { name: "Sari", item: "Telur" });
    await setItemBought(store, slug, adminToken, itemId, true);
    await setItemUnavailable(store, slug, adminToken, itemId, true);
    expect(await items(store, slug)).toMatchObject({ done: 0, unavailable: 1 });
    await setItemBought(store, slug, adminToken, itemId, true);
    expect(await items(store, slug)).toMatchObject({ done: 1, unavailable: 0 });
  });
});

describe("removeItem", () => {
  it("lets the owner remove their own item until it is bought", async () => {
    const { store, slug, adminToken } = await setup();
    const sari = await addItem(store, slug, { name: "Sari", item: "Telur" });
    const raka = await addItem(store, slug, { name: "Raka", item: "Susu" });

    await expect(removeItem(store, slug, sari.itemId, { participantToken: raka.participantToken })).rejects.toMatchObject({
      code: "forbidden",
    });
    await expect(removeItem(store, slug, sari.itemId, {})).rejects.toMatchObject({ code: "forbidden" });

    await setItemBought(store, slug, adminToken, sari.itemId, true);
    await expect(removeItem(store, slug, sari.itemId, { participantToken: sari.participantToken })).rejects.toThrow(
      /sudah dibeli/,
    );

    await removeItem(store, slug, raka.itemId, { participantToken: raka.participantToken });
    expect((await items(store, slug)).items.map((i) => i.name)).toEqual(["Telur"]);
  });

  it("lets the admin remove any item, including bought ones", async () => {
    const { store, slug, adminToken } = await setup();
    const sari = await addItem(store, slug, { name: "Sari", item: "Telur" });
    await setItemBought(store, slug, adminToken, sari.itemId, true);
    await removeItem(store, slug, sari.itemId, { adminToken });
    expect((await items(store, slug)).total).toBe(0);
  });

  it("is refused once the list is closed", async () => {
    const { store, slug, adminToken } = await setup();
    const sari = await addItem(store, slug, { name: "Sari", item: "Telur" });
    await setListClosed(store, slug, adminToken, true);
    await expect(removeItem(store, slug, sari.itemId, { adminToken })).rejects.toMatchObject({ code: "closed" });
  });
});

describe("setListClosed", () => {
  it("closes and reopens with the admin token only", async () => {
    const { store, slug, adminToken } = await setup();
    await expect(setListClosed(store, slug, "wrong", true)).rejects.toMatchObject({ code: "forbidden" });
    await setListClosed(store, slug, adminToken, true);
    expect((await getRoomSnapshot(store, slug, "list"))!.room.status).toBe("closed");
    await setListClosed(store, slug, adminToken, false);
    expect((await getRoomSnapshot(store, slug, "list"))!.room.status).toBe("open");
  });
});
