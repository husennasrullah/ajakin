import { beforeEach, describe, expect, it } from "vitest";
import { VOTE_KIND, pollOptions, resultsHidden, summarizePoll } from "../poll";
import type { PollConfig } from "../types";
import { createMemoryStore } from "./memory-store";
import { addPollOption, createPollRoom, finalizePoll, submitVote } from "./polls";
import { RoomError, createScheduleRoom, getRoomSnapshot } from "./rooms";

beforeEach(() => {
  delete (globalThis as { __barengMemory?: unknown }).__barengMemory;
});

const OPTIONS = [{ label: "Bakso" }, { label: "Sate", url: "https://maps.app.goo.gl/x" }, "Mie Gacoan"];

async function setup(extra: Record<string, unknown> = {}) {
  const store = createMemoryStore();
  const created = await createPollRoom(store, { title: "  Makan  di mana? ", options: OPTIONS, ...extra });
  const snap = (await getRoomSnapshot(store, created.slug, "poll"))!;
  const options = pollOptions(snap.room.config as Partial<PollConfig>);
  return { store, ...created, snap, options, ids: options.map((o) => o.id) };
}

describe("createPollRoom", () => {
  it("normalises the title, assigns ids and defaults flags to false", async () => {
    const { snap, options } = await setup();
    expect(snap.room.type).toBe("poll");
    expect(snap.room.title).toBe("Makan di mana?");
    expect(options.map((o) => o.label)).toEqual(["Bakso", "Sate", "Mie Gacoan"]);
    expect(options[1]?.url).toBe("https://maps.app.goo.gl/x");
    expect(new Set(options.map((o) => o.id)).size).toBe(3);
    expect(snap.room.config).toMatchObject({ multi: false, allowAdd: false, hideResultsUntilClosed: false });
    expect(JSON.stringify(snap)).not.toContain("adminTokenHash");
  });

  it("rejects too few, duplicate or malformed options", async () => {
    const store = createMemoryStore();
    const bad = (options: unknown) => createPollRoom(store, { title: "x", options });
    await expect(bad(["Satu"])).rejects.toThrow(RoomError);
    await expect(bad(["Bakso", "bakso"])).rejects.toThrow(/sudah ada/);
    await expect(bad("nope")).rejects.toThrow(RoomError);
    await expect(bad(["a", { label: "b", url: "javascript:alert(1)" }])).rejects.toThrow(/http/);
    await expect(bad(Array.from({ length: 13 }, (_, i) => `p${i}`))).rejects.toThrow(/Maksimal/);
    await expect(createPollRoom(store, { title: "", options: ["a", "b"] })).rejects.toThrow(RoomError);
  });
});

describe("submitVote", () => {
  it("records a vote, then changes it with the participant token", async () => {
    const { store, slug, ids } = await setup();
    const first = await submitVote(store, slug, { name: "Sari", optionIds: [ids[0]] });
    await submitVote(store, slug, { participantToken: first.participantToken, name: "Sari P", optionIds: [ids[1]] });

    const snap = (await getRoomSnapshot(store, slug, "poll"))!;
    expect(snap.participants).toHaveLength(1);
    expect(snap.entries.map((e) => [e.kind, e.key])).toEqual([[VOTE_KIND, ids[1]]]);
    const summary = summarizePoll(pollOptions(snap.room.config as Partial<PollConfig>), snap.participants, snap.entries);
    expect(summary.tallies.map((t) => t.voters)).toEqual([[], ["Sari P"], []]);
  });

  it("enforces single vs multiple choice", async () => {
    const single = await setup();
    await expect(
      submitVote(single.store, single.slug, { name: "A", optionIds: [single.ids[0], single.ids[1]] }),
    ).rejects.toThrow(/satu/);

    const multi = await setup({ multi: true });
    await submitVote(multi.store, multi.slug, { name: "A", optionIds: [multi.ids[0], multi.ids[1]] });
    expect((await getRoomSnapshot(multi.store, multi.slug, "poll"))?.entries).toHaveLength(2);
  });

  it("rejects empty votes, unknown options and bad names", async () => {
    const { store, slug, ids } = await setup();
    await expect(submitVote(store, slug, { name: "A", optionIds: [] })).rejects.toThrow(RoomError);
    await expect(submitVote(store, slug, { name: "A", optionIds: ["zzz"] })).rejects.toThrow(RoomError);
    await expect(submitVote(store, slug, { name: "A", optionIds: "x" })).rejects.toThrow(RoomError);
    await expect(submitVote(store, slug, { name: " ", optionIds: [ids[0]] })).rejects.toThrow(RoomError);
  });

  it("refuses votes on a closed poll and on a schedule room", async () => {
    const { store, slug, adminToken, ids } = await setup();
    await submitVote(store, slug, { name: "A", optionIds: [ids[0]] });
    await finalizePoll(store, slug, adminToken);
    await expect(submitVote(store, slug, { name: "B", optionIds: [ids[0]] })).rejects.toMatchObject({ code: "closed" });

    const sched = await createScheduleRoom(store, { title: "x", dates: ["2099-01-01"] });
    await expect(submitVote(store, sched.slug, { name: "B", optionIds: [ids[0]] })).rejects.toThrow(RoomError);
  });
});

describe("addPollOption", () => {
  it("lets anyone add when allowAdd is on, rejecting duplicates", async () => {
    const { store, slug } = await setup({ allowAdd: true });
    const added = await addPollOption(store, slug, { label: " Nasi  goreng " });
    expect(added.label).toBe("Nasi goreng");
    const options = pollOptions((await getRoomSnapshot(store, slug, "poll"))!.room.config as Partial<PollConfig>);
    expect(options).toHaveLength(4);
    await expect(addPollOption(store, slug, { label: "BAKSO" })).rejects.toThrow(/sudah ada/);
  });

  it("needs the admin token when allowAdd is off", async () => {
    const { store, slug, adminToken } = await setup();
    await expect(addPollOption(store, slug, { label: "Baru" })).rejects.toMatchObject({ code: "forbidden" });
    await expect(addPollOption(store, slug, { adminToken: "salah", label: "Baru" })).rejects.toMatchObject({
      code: "forbidden",
    });
    await addPollOption(store, slug, { adminToken, label: "Baru" });
  });

  it("stops at the option limit", async () => {
    const store = createMemoryStore();
    const { slug } = await createPollRoom(store, {
      title: "x",
      allowAdd: true,
      options: Array.from({ length: 12 }, (_, i) => `p${i}`),
    });
    await expect(addPollOption(store, slug, { label: "satu lagi" })).rejects.toThrow(/Maksimal/);
  });
});

describe("finalizePoll", () => {
  it("closes with the leader, then reopens", async () => {
    const { store, slug, adminToken, ids } = await setup();
    await submitVote(store, slug, { name: "A", optionIds: [ids[2]] });
    await submitVote(store, slug, { name: "B", optionIds: [ids[2]] });
    await submitVote(store, slug, { name: "C", optionIds: [ids[0]] });

    await finalizePoll(store, slug, adminToken);
    let room = (await getRoomSnapshot(store, slug, "poll"))!.room;
    expect(room.status).toBe("closed");
    expect(room.final).toEqual({ optionId: ids[2] });

    await finalizePoll(store, slug, adminToken, null);
    room = (await getRoomSnapshot(store, slug, "poll"))!.room;
    expect(room.status).toBe("open");
    expect(room.final).toBeNull();
  });

  it("breaks ties by option order and accepts an explicit winner", async () => {
    const { store, slug, adminToken, ids } = await setup();
    await submitVote(store, slug, { name: "A", optionIds: [ids[1]] });
    await submitVote(store, slug, { name: "B", optionIds: [ids[0]] });
    await finalizePoll(store, slug, adminToken);
    expect((await getRoomSnapshot(store, slug, "poll"))?.room.final).toEqual({ optionId: ids[0], tiedWith: [ids[1]] });
    await finalizePoll(store, slug, adminToken, ids[1]);
    expect((await getRoomSnapshot(store, slug, "poll"))?.room.final).toEqual({ optionId: ids[1], tiedWith: [ids[0]] });
  });

  it("records every other tied option, and no tie when there is a clear leader", async () => {
    const { store, slug, adminToken, ids } = await setup();
    await submitVote(store, slug, { name: "A", optionIds: [ids[0]] });
    await submitVote(store, slug, { name: "B", optionIds: [ids[1]] });
    await submitVote(store, slug, { name: "C", optionIds: [ids[2]] });
    await finalizePoll(store, slug, adminToken, ids[2]);
    expect((await getRoomSnapshot(store, slug, "poll"))?.room.final).toEqual({ optionId: ids[2], tiedWith: [ids[0], ids[1]] });

    const clear = await setup();
    await submitVote(clear.store, clear.slug, { name: "A", optionIds: [clear.ids[0]] });
    await submitVote(clear.store, clear.slug, { name: "B", optionIds: [clear.ids[0]] });
    await submitVote(clear.store, clear.slug, { name: "C", optionIds: [clear.ids[1]] });
    await finalizePoll(clear.store, clear.slug, clear.adminToken);
    expect((await getRoomSnapshot(clear.store, clear.slug, "poll"))?.room.final).toEqual({ optionId: clear.ids[0] });
    // An explicit winner that wasn't leading is not a tie.
    await finalizePoll(clear.store, clear.slug, clear.adminToken, clear.ids[1]);
    expect((await getRoomSnapshot(clear.store, clear.slug, "poll"))?.room.final).toEqual({ optionId: clear.ids[1] });
  });

  it("needs the admin token, a vote and a real option", async () => {
    const { store, slug, adminToken, ids } = await setup();
    await expect(finalizePoll(store, slug, "salah")).rejects.toMatchObject({ code: "forbidden" });
    await expect(finalizePoll(store, slug, adminToken)).rejects.toThrow(/Belum ada suara/);
    await expect(finalizePoll(store, slug, adminToken, "zzz")).rejects.toThrow(RoomError);
    await finalizePoll(store, slug, adminToken, ids[0]);
  });
});

describe("hideResultsUntilClosed", () => {
  it("shows a viewer only their own votes until the poll closes", async () => {
    const { store, slug, adminToken, ids } = await setup({ hideResultsUntilClosed: true });
    const sari = await submitVote(store, slug, { name: "Sari", optionIds: [ids[0]] });
    await submitVote(store, slug, { name: "Budi", optionIds: [ids[1]] });

    const anon = (await getRoomSnapshot(store, slug, "poll"))!;
    expect(anon.entries).toEqual([]);
    expect(anon.participants).toHaveLength(2);
    expect(resultsHidden(anon.room)).toBe(true);

    const own = (await getRoomSnapshot(store, slug, "poll", sari.participantToken))!;
    expect(own.entries.map((e) => e.key)).toEqual([ids[0]]);
    expect((await getRoomSnapshot(store, slug, "poll", "token-salah"))?.entries).toEqual([]);

    await finalizePoll(store, slug, adminToken, ids[0]);
    const closed = (await getRoomSnapshot(store, slug, "poll"))!;
    expect(closed.entries).toHaveLength(2);
    expect(resultsHidden(closed.room)).toBe(false);
  });
});

describe("summarizePoll", () => {
  it("lists all tied leaders and ignores unknown options", () => {
    const options = [
      { id: "a", label: "A" },
      { id: "b", label: "B" },
      { id: "c", label: "C" },
    ];
    const people = [
      { id: "1", name: "Sari" },
      { id: "2", name: "Budi" },
    ];
    const vote = (participantId: string, key: string) => ({ participantId, kind: VOTE_KIND, key, payload: {} });
    const s = summarizePoll(options, people, [vote("1", "a"), vote("2", "b"), vote("2", "gone")]);
    expect(s.respondents).toBe(2);
    expect(s.leaders.map((o) => o.id)).toEqual(["a", "b"]);
    expect(summarizePoll(options, people, []).leaders).toEqual([]);
  });
});
