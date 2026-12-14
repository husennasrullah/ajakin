import { BILL_CLAIM, BILL_ITEM, BILL_MEMBER, BILL_PAYMENT, allocateRupiah, billEntries, type BillConfig, type BillFinal } from "../bill";
import type { PublicEntry } from "../types";
import { createRoomWithAdmin } from "./create-room";
import { LIMITS, RoomError, cleanText, requireRoom } from "./rooms";
import type { RoomStore, StoredRoom } from "./store";
import { generateSlug, generateToken, hashToken, tokenMatches } from "./tokens";

const MAX_MONEY = 1_000_000_000;
const MAX_ITEMS = 100;

function money(value: unknown, label: string, allowZero = false): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < (allowZero ? 0 : 1) || value > MAX_MONEY) {
    throw new RoomError("invalid", `${label} harus berupa rupiah bulat ${allowZero ? "mulai 0" : "di atas 0"}.`);
  }
  return value;
}

function requireBill(room: StoredRoom): BillConfig {
  if (room.type !== "bill") throw new RoomError("not_found", "Patungan tidak ditemukan.");
  return room.config as unknown as BillConfig;
}

function admin(room: StoredRoom, token: unknown): boolean {
  return typeof token === "string" && tokenMatches(token, room.adminTokenHash);
}

async function memberByToken(store: RoomStore, room: StoredRoom, token: unknown) {
  const people = await store.listParticipants(room.id);
  return typeof token === "string" ? people.find((person) => tokenMatches(token, person.tokenHash)) : undefined;
}

export async function createBillRoom(store: RoomStore, input: {
  title: unknown; mode: unknown; total?: unknown; target?: unknown; fixedAmount?: unknown;
  tax?: unknown; service?: unknown; discount?: unknown; payTo?: unknown;
}): Promise<{ slug: string; adminToken: string }> {
  const title = cleanText(input.title, LIMITS.titleMax, "Judul patungan", true)!;
  if (input.mode !== "equal" && input.mode !== "split" && input.mode !== "fund") throw new RoomError("invalid", "Pilih jenis patungan.");
  const mode = input.mode;
  const payTo = cleanText(input.payTo, 160, "Info rekening", false);
  const config: BillConfig = { mode, ...(payTo ? { payTo } : {}) };
  if (mode === "equal") config.total = money(input.total, "Total");
  if (mode === "fund") {
    config.target = money(input.target, "Target");
    if (input.fixedAmount !== undefined && input.fixedAmount !== null && input.fixedAmount !== "") config.fixedAmount = money(input.fixedAmount, "Nominal per orang");
  }
  if (mode === "split") {
    config.tax = money(input.tax ?? 0, "Pajak", true);
    config.service = money(input.service ?? 0, "Servis", true);
    config.discount = money(input.discount ?? 0, "Diskon", true);
  }
  return createRoomWithAdmin(store, { type: "bill", title, description: null, config: { ...config } });
}

export async function joinBill(store: RoomStore, slug: string, input: {
  name: unknown; participantToken?: unknown; amount?: unknown;
}): Promise<{ participantId: string; participantToken: string }> {
  const room = await requireRoom(store, slug);
  const config = requireBill(room);
  if (room.status !== "open") throw new RoomError("closed", "Tagihan sudah dikunci.");
  const name = cleanText(input.name, LIMITS.nameMax, "Nama", true)!;
  const amount = config.mode === "fund" && !config.fixedAmount ? money(input.amount, "Nominal urunan") : undefined;
  const existing = await memberByToken(store, room, input.participantToken);
  if (!existing && (await store.listParticipants(room.id)).length >= LIMITS.participantsMax) throw new RoomError("full", "Peserta sudah penuh.");
  const token = existing ? input.participantToken as string : generateToken();
  const person = await store.upsertParticipant(room.id, hashToken(token), name);
  await store.putEntry(room.id, person.id, BILL_MEMBER, { key: person.id, payload: { name, ...(amount ? { amount } : {}) } });
  return { participantId: person.id, participantToken: token };
}

export async function getBillIdentity(store: RoomStore, slug: string, token: unknown): Promise<{ participantId: string; name: string }> {
  const room = await requireRoom(store, slug);
  requireBill(room);
  const person = await memberByToken(store, room, token);
  if (!person) throw new RoomError("forbidden", "Link pribadimu tidak valid.");
  const member = billEntries(await store.listEntries(room.id), BILL_MEMBER).find((entry) => entry.participantId === person.id);
  if (!member) throw new RoomError("forbidden", "Link pribadimu tidak valid.");
  return { participantId: person.id, name: person.name };
}

export async function addBillItem(store: RoomStore, slug: string, token: unknown, input: { name: unknown; price: unknown }): Promise<{ itemId: string }> {
  const room = await requireRoom(store, slug);
  const config = requireBill(room);
  if (!admin(room, token)) throw new RoomError("forbidden", "Link admin tidak valid.");
  if (config.mode !== "split" || room.status !== "open") throw new RoomError("closed", "Pesanan tidak bisa ditambah.");
  const name = cleanText(input.name, 80, "Nama pesanan", true)!;
  const price = money(input.price, "Harga");
  if (billEntries(await store.listEntries(room.id), BILL_ITEM).length >= MAX_ITEMS) throw new RoomError("full", "Maksimal 100 pesanan.");
  const owner = await store.upsertParticipant(room.id, hashToken(token as string), "Admin");
  const itemId = generateSlug(10);
  await store.putEntry(room.id, owner.id, BILL_ITEM, { key: itemId, payload: { name, price } });
  return { itemId };
}

export async function claimBillItem(store: RoomStore, slug: string, token: unknown, itemId: unknown, claimed: unknown): Promise<void> {
  const room = await requireRoom(store, slug);
  const config = requireBill(room);
  if (config.mode !== "split" || room.status !== "open") throw new RoomError("closed", "Pesanan sudah dikunci.");
  if (typeof itemId !== "string" || typeof claimed !== "boolean") throw new RoomError("invalid", "Pilihan pesanan tidak valid.");
  const person = await memberByToken(store, room, token);
  if (!person || !billEntries(await store.listEntries(room.id), BILL_MEMBER).some((e) => e.participantId === person.id)) throw new RoomError("forbidden", "Gabung dulu untuk memilih pesanan.");
  if (!billEntries(await store.listEntries(room.id), BILL_ITEM).some((e) => e.key === itemId)) throw new RoomError("not_found", "Pesanan sudah tidak ada.");
  const key = `${person.id}:${itemId}`;
  if (claimed) await store.putEntry(room.id, person.id, BILL_CLAIM, { key, payload: { itemId } });
  else await store.deleteEntry(room.id, BILL_CLAIM, key);
}

export async function removeBillItem(store: RoomStore, slug: string, token: unknown, itemId: unknown): Promise<void> {
  const room = await requireRoom(store, slug);
  const config = requireBill(room);
  if (!admin(room, token)) throw new RoomError("forbidden", "Link admin tidak valid.");
  if (config.mode !== "split" || room.status !== "open") throw new RoomError("closed", "Pesanan sudah dikunci.");
  const entries = await store.listEntries(room.id);
  if (typeof itemId !== "string" || !billEntries(entries, BILL_ITEM).some((e) => e.key === itemId)) throw new RoomError("not_found", "Pesanan sudah tidak ada.");
  for (const claim of billEntries(entries, BILL_CLAIM).filter((e) => e.payload.itemId === itemId)) await store.deleteEntry(room.id, BILL_CLAIM, claim.key);
  await store.deleteEntry(room.id, BILL_ITEM, itemId);
}

function compute(config: BillConfig, entries: PublicEntry[]): BillFinal {
  const members = billEntries(entries, BILL_MEMBER);
  if (!members.length) throw new RoomError("invalid", "Minimal satu orang harus bergabung.");
  const ids = members.map((entry) => entry.participantId);
  let amounts: number[];
  if (config.mode === "equal") amounts = allocateRupiah(config.total!, ids.map(() => 1));
  else if (config.mode === "fund") amounts = members.map((entry) => config.fixedAmount ?? Number(entry.payload.amount));
  else {
    const items = billEntries(entries, BILL_ITEM);
    if (!items.length) throw new RoomError("invalid", "Tambah minimal satu pesanan.");
    const subtotals = ids.map(() => 0);
    const claims = billEntries(entries, BILL_CLAIM);
    for (const item of items) {
      const indices = ids.map((id, index) => claims.some((claim) => claim.participantId === id && claim.payload.itemId === item.key) ? index : -1).filter((i) => i >= 0);
      if (!indices.length) throw new RoomError("invalid", `Pesanan ${String(item.payload.name)} belum dipilih siapa pun.`);
      const portions = allocateRupiah(Number(item.payload.price), indices.map(() => 1));
      indices.forEach((index, i) => { subtotals[index]! += portions[i]!; });
    }
    const subtotal = subtotals.reduce((a, b) => a + b, 0);
    if ((config.discount ?? 0) > subtotal) throw new RoomError("invalid", "Diskon tidak boleh melebihi total pesanan.");
    const tax = allocateRupiah(config.tax ?? 0, subtotals);
    const service = allocateRupiah(config.service ?? 0, subtotals);
    const discount = allocateRupiah(config.discount ?? 0, subtotals);
    amounts = subtotals.map((value, i) => value + tax[i]! + service[i]! - discount[i]!);
  }
  const total = amounts.reduce((a, b) => a + b, 0);
  if (!Number.isSafeInteger(total) || total > MAX_MONEY * 100) throw new RoomError("invalid", "Total tagihan terlalu besar.");
  return { amounts: Object.fromEntries(ids.map((id, i) => [id, amounts[i]!])), total, ...(config.mode === "fund" ? { target: config.target } : {}) };
}

export async function lockBill(store: RoomStore, slug: string, token: unknown): Promise<BillFinal> {
  const room = await requireRoom(store, slug);
  const config = requireBill(room);
  if (!admin(room, token)) throw new RoomError("forbidden", "Link admin tidak valid.");
  if (room.status !== "open") throw new RoomError("closed", "Tagihan sudah dikunci.");
  const final = compute(config, await store.listEntries(room.id));
  // shortcut: lock and concurrent joins are separate writes; upgrade to a database transaction before public launch.
  await store.updateRoom(room.id, { status: "closed", final: { ...final } });
  return final;
}

export async function setBillPayment(store: RoomStore, slug: string, input: {
  participantToken?: unknown; adminToken?: unknown; participantId?: unknown; status: unknown;
}): Promise<void> {
  const room = await requireRoom(store, slug);
  requireBill(room);
  if (room.status !== "closed" || !room.final) throw new RoomError("closed", "Tagihan belum dikunci.");
  const final = room.final as unknown as BillFinal;
  const isAdmin = admin(room, input.adminToken);
  const person = isAdmin
    ? (await store.listParticipants(room.id)).find((p) => p.id === input.participantId)
    : await memberByToken(store, room, input.participantToken);
  if (!person || !Object.hasOwn(final.amounts, person.id)) throw new RoomError("forbidden", "Peserta tidak valid.");
  const old = billEntries(await store.listEntries(room.id), BILL_PAYMENT).find((e) => e.participantId === person.id)?.payload.status ?? "pending";
  if (isAdmin) {
    if (input.status !== "received" && input.status !== "transferred") throw new RoomError("invalid", "Status bayar tidak valid.");
    if (input.status === "received" && old !== "transferred") throw new RoomError("invalid", "Peserta belum menandai sudah transfer.");
    if (input.status === "transferred" && old !== "received") throw new RoomError("invalid", "Hanya peserta yang bisa menandai sudah transfer.");
  } else {
    if (input.status !== "transferred" && input.status !== "pending") throw new RoomError("forbidden", "Hanya admin yang bisa menandai uang diterima.");
    if (old === "received") throw new RoomError("invalid", "Pembayaran sudah diterima admin.");
  }
  await store.putEntry(room.id, person.id, BILL_PAYMENT, { key: person.id, payload: { status: input.status } });
}
