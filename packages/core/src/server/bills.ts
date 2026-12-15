import {
  BILL_CLAIM, BILL_ITEM, BILL_MEMBER, BILL_PAYMENT, billBreakdown, billEntries, billItems, billMembers,
  type BillConfig, type BillFinal,
} from "../bill";
import { createRoomWithAdmin } from "./create-room";
import { LIMITS, RoomError, cleanText, requireRoom } from "./rooms";
import type { RoomStore, StoredParticipant, StoredRoom } from "./store";
import { generateSlug, generateToken, hashToken, tokenMatches } from "./tokens";

const MAX_MONEY = 1_000_000_000;
const MAX_ITEMS = 100;
const MAX_QTY = 99;

function money(value: unknown, label: string, allowZero = false): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < (allowZero ? 0 : 1) || value > MAX_MONEY) {
    throw new RoomError("invalid", `${label} harus berupa rupiah bulat ${allowZero ? "mulai 0" : "di atas 0"}.`);
  }
  return value;
}

function percent(value: unknown, label: string): number {
  if (value === undefined || value === null || value === "") return 0;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100) {
    throw new RoomError("invalid", `${label} harus 0 sampai 100 persen.`);
  }
  return Math.round(value * 100) / 100;
}

function quantity(value: unknown): number {
  if (value === undefined || value === null || value === "") return 1;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > MAX_QTY) {
    throw new RoomError("invalid", `Jumlah porsi harus 1 sampai ${MAX_QTY}.`);
  }
  return value;
}

function requireBill(room: StoredRoom): BillConfig {
  if (room.type !== "bill") throw new RoomError("not_found", "Patungan tidak ditemukan.");
  return room.config as unknown as BillConfig;
}

function isAdmin(room: StoredRoom, token: unknown): token is string {
  return typeof token === "string" && tokenMatches(token, room.adminTokenHash);
}

function requireAdmin(room: StoredRoom, token: unknown): string {
  if (!isAdmin(room, token)) throw new RoomError("forbidden", "Link admin tidak valid.");
  return token;
}

function requireOpen(room: StoredRoom): void {
  if (room.status !== "open") throw new RoomError("closed", "Tagihan sudah dikunci.");
}

async function participantByToken(store: RoomStore, room: StoredRoom, token: unknown): Promise<StoredParticipant | undefined> {
  if (typeof token !== "string" || !token) return undefined;
  return (await store.listParticipants(room.id)).find((person) => tokenMatches(token, person.tokenHash));
}

/** The admin's own participant row; its token is the admin token itself. */
async function adminParticipant(store: RoomStore, room: StoredRoom, adminToken: string, name: string): Promise<StoredParticipant> {
  return (await participantByToken(store, room, adminToken)) ?? store.upsertParticipant(room.id, hashToken(adminToken), name);
}

function amountFor(config: BillConfig, value: unknown): number | undefined {
  return config.mode === "fund" && !config.fixedAmount ? money(value, "Nominal urunan") : undefined;
}

async function ensureRoomForMore(store: RoomStore, room: StoredRoom): Promise<void> {
  if ((await store.listParticipants(room.id)).length >= LIMITS.participantsMax) throw new RoomError("full", "Peserta sudah penuh.");
}

export async function createBillRoom(store: RoomStore, input: {
  title: unknown; mode: unknown; adminName?: unknown; total?: unknown; target?: unknown; fixedAmount?: unknown;
  taxPercent?: unknown; servicePercent?: unknown; tax?: unknown; service?: unknown; discount?: unknown; payTo?: unknown;
}): Promise<{ slug: string; adminToken: string; participantId?: string }> {
  const title = cleanText(input.title, LIMITS.titleMax, "Judul", true)!;
  if (input.mode !== "equal" && input.mode !== "split" && input.mode !== "fund") throw new RoomError("invalid", "Pilih jenis patungan.");
  const mode = input.mode;
  const adminName = cleanText(input.adminName, LIMITS.nameMax, "Nama kamu", false);
  const payTo = cleanText(input.payTo, 160, "Info rekening", false);
  const config: BillConfig = { mode, ...(payTo ? { payTo } : {}) };
  if (mode === "equal") config.total = money(input.total, "Total");
  if (mode === "fund") {
    config.target = money(input.target, "Target");
    if (input.fixedAmount !== undefined && input.fixedAmount !== null && input.fixedAmount !== "") config.fixedAmount = money(input.fixedAmount, "Nominal per orang");
  }
  if (mode === "split") {
    config.discount = money(input.discount ?? 0, "Diskon", true);
    if (input.taxPercent !== undefined || input.servicePercent !== undefined) {
      config.taxPercent = percent(input.taxPercent, "Pajak");
      config.servicePercent = percent(input.servicePercent, "Servis");
    } else {
      config.tax = money(input.tax ?? 0, "Pajak", true);
      config.service = money(input.service ?? 0, "Servis", true);
    }
  }
  const created = await createRoomWithAdmin(store, { type: "bill", title, description: null, config: { ...config } });
  // The organizer of a shared bill usually fronts the money, so they join as its payer right away.
  if (adminName && mode !== "fund") {
    const { participantId } = await addBillPerson(store, created.slug, created.adminToken, { name: adminName, self: true });
    return { ...created, participantId };
  }
  return created;
}

export async function joinBill(store: RoomStore, slug: string, input: {
  name: unknown; participantToken?: unknown; amount?: unknown;
}): Promise<{ participantId: string; participantToken: string }> {
  const room = await requireRoom(store, slug);
  const config = requireBill(room);
  requireOpen(room);
  const name = cleanText(input.name, LIMITS.nameMax, "Nama", true)!;
  const amount = amountFor(config, input.amount);
  const existing = await participantByToken(store, room, input.participantToken);
  if (existing && tokenMatches(input.participantToken as string, room.adminTokenHash)) {
    throw new RoomError("invalid", "Admin ikut lewat tombol admin.");
  }
  if (!existing) await ensureRoomForMore(store, room);
  const token = existing ? input.participantToken as string : generateToken();
  const person = await store.upsertParticipant(room.id, hashToken(token), name);
  await store.putEntry(room.id, person.id, BILL_MEMBER, { key: person.id, payload: { name, ...(amount ? { amount } : {}) } });
  return { participantId: person.id, participantToken: token };
}

/**
 * Admin-only: `self` joins the admin as the payer (no transfer to themselves);
 * otherwise adds someone who isn't opening the link, e.g. a friend without a phone.
 */
export async function addBillPerson(store: RoomStore, slug: string, adminToken: unknown, input: {
  name: unknown; amount?: unknown; self?: unknown;
}): Promise<{ participantId: string }> {
  const room = await requireRoom(store, slug);
  const config = requireBill(room);
  const token = requireAdmin(room, adminToken);
  requireOpen(room);
  const name = cleanText(input.name, LIMITS.nameMax, "Nama", true)!;
  const amount = amountFor(config, input.amount);
  let person: StoredParticipant;
  if (input.self === true) {
    const existing = await participantByToken(store, room, token);
    if (!existing) await ensureRoomForMore(store, room);
    person = await store.upsertParticipant(room.id, hashToken(token), name);
  } else {
    await ensureRoomForMore(store, room);
    person = await store.upsertParticipant(room.id, hashToken(generateToken()), name);
  }
  await store.putEntry(room.id, person.id, BILL_MEMBER, {
    key: person.id,
    payload: { name, ...(amount ? { amount } : {}), ...(input.self === true ? { payer: true } : {}) },
  });
  return { participantId: person.id };
}

export async function removeBillPerson(store: RoomStore, slug: string, adminToken: unknown, participantId: unknown): Promise<void> {
  const room = await requireRoom(store, slug);
  requireBill(room);
  requireAdmin(room, adminToken);
  requireOpen(room);
  const entries = await store.listEntries(room.id);
  const member = billMembers(entries).find((m) => m.participantId === participantId);
  if (!member) throw new RoomError("not_found", "Orang ini sudah tidak ada.");
  if (member.payer) throw new RoomError("invalid", "Penalang tidak bisa dihapus.");
  for (const claim of billEntries(entries, BILL_CLAIM).filter((e) => e.participantId === member.participantId)) {
    await store.deleteEntry(room.id, BILL_CLAIM, claim.key);
  }
  await store.deleteEntry(room.id, BILL_MEMBER, member.participantId);
}

export async function getBillIdentity(store: RoomStore, slug: string, token: unknown): Promise<{ participantId: string; name: string }> {
  const room = await requireRoom(store, slug);
  requireBill(room);
  const person = await participantByToken(store, room, token);
  const member = person && billMembers(await store.listEntries(room.id)).find((m) => m.participantId === person.id);
  if (!person || !member) throw new RoomError("forbidden", "Link pribadimu tidak valid.");
  return { participantId: person.id, name: member.name };
}

/** The admin adds items from the receipt; a member adds their own order, which is picked for them. */
export async function addBillItem(store: RoomStore, slug: string, token: unknown, input: {
  name: unknown; price: unknown; qty?: unknown;
}): Promise<{ itemId: string }> {
  const room = await requireRoom(store, slug);
  const config = requireBill(room);
  if (config.mode !== "split") throw new RoomError("invalid", "Pesanan cuma ada di split bill.");
  requireOpen(room);
  const name = cleanText(input.name, 80, "Nama pesanan", true)!;
  const price = money(input.price, "Harga");
  const qty = quantity(input.qty);
  const entries = await store.listEntries(room.id);
  if (billEntries(entries, BILL_ITEM).length >= MAX_ITEMS) throw new RoomError("full", "Maksimal 100 pesanan.");
  let owner: StoredParticipant;
  let pickForOwner = false;
  if (isAdmin(room, token)) {
    owner = await adminParticipant(store, room, token, "Admin");
  } else {
    const person = await participantByToken(store, room, token);
    if (!person || !billMembers(entries).some((m) => m.participantId === person.id)) throw new RoomError("forbidden", "Gabung dulu untuk menambah pesanan.");
    owner = person;
    pickForOwner = true;
  }
  const itemId = generateSlug(10);
  await store.putEntry(room.id, owner.id, BILL_ITEM, { key: itemId, payload: { name, price, qty } });
  if (pickForOwner) await store.putEntry(room.id, owner.id, BILL_CLAIM, { key: `${owner.id}:${itemId}`, payload: { itemId } });
  return { itemId };
}

/** Admin removes any item; a member removes only items they added. */
export async function removeBillItem(store: RoomStore, slug: string, token: unknown, itemId: unknown): Promise<void> {
  const room = await requireRoom(store, slug);
  const config = requireBill(room);
  if (config.mode !== "split") throw new RoomError("invalid", "Pesanan cuma ada di split bill.");
  requireOpen(room);
  const entries = await store.listEntries(room.id);
  const item = billItems(entries).find((i) => i.id === itemId);
  if (!item) throw new RoomError("not_found", "Pesanan sudah tidak ada.");
  if (!isAdmin(room, token)) {
    const person = await participantByToken(store, room, token);
    if (!person || person.id !== item.ownerId) throw new RoomError("forbidden", "Kamu cuma bisa menghapus pesanan yang kamu tambah.");
  }
  for (const claim of billEntries(entries, BILL_CLAIM).filter((e) => e.payload.itemId === item.id)) await store.deleteEntry(room.id, BILL_CLAIM, claim.key);
  await store.deleteEntry(room.id, BILL_ITEM, item.id);
}

/** A member picks for themselves; the admin may also pick for anyone via `forParticipantId`. */
export async function claimBillItem(
  store: RoomStore, slug: string, token: unknown, itemId: unknown, claimed: unknown, forParticipantId?: unknown,
): Promise<void> {
  const room = await requireRoom(store, slug);
  const config = requireBill(room);
  if (config.mode !== "split") throw new RoomError("invalid", "Pesanan cuma ada di split bill.");
  if (room.status !== "open") throw new RoomError("closed", "Pesanan sudah dikunci.");
  if (typeof itemId !== "string" || typeof claimed !== "boolean") throw new RoomError("invalid", "Pilihan pesanan tidak valid.");
  const entries = await store.listEntries(room.id);
  const members = billMembers(entries);
  let memberId: string | undefined;
  if (forParticipantId !== undefined && forParticipantId !== null) {
    requireAdmin(room, token);
    memberId = members.find((m) => m.participantId === forParticipantId)?.participantId;
  } else {
    const person = await participantByToken(store, room, token);
    memberId = person && members.find((m) => m.participantId === person.id)?.participantId;
  }
  if (!memberId) throw new RoomError("forbidden", "Gabung dulu untuk memilih pesanan.");
  if (!billEntries(entries, BILL_ITEM).some((e) => e.key === itemId)) throw new RoomError("not_found", "Pesanan sudah tidak ada.");
  const key = `${memberId}:${itemId}`;
  if (claimed) await store.putEntry(room.id, memberId, BILL_CLAIM, { key, payload: { itemId } });
  else await store.deleteEntry(room.id, BILL_CLAIM, key);
}

/** Amounts and fees stay editable until the bill is locked. */
export async function updateBillSettings(store: RoomStore, slug: string, adminToken: unknown, input: {
  total?: unknown; target?: unknown; taxPercent?: unknown; servicePercent?: unknown; discount?: unknown; payTo?: unknown;
}): Promise<void> {
  const room = await requireRoom(store, slug);
  const config = { ...requireBill(room) };
  requireAdmin(room, adminToken);
  requireOpen(room);
  if (input.payTo !== undefined) {
    const payTo = cleanText(input.payTo, 160, "Info rekening", false);
    if (payTo) config.payTo = payTo; else delete config.payTo;
  }
  if (config.mode === "equal" && input.total !== undefined) config.total = money(input.total, "Total");
  if (config.mode === "fund" && input.target !== undefined) config.target = money(input.target, "Target");
  if (config.mode === "split") {
    if (input.discount !== undefined) config.discount = money(input.discount, "Diskon", true);
    if (input.taxPercent !== undefined || input.servicePercent !== undefined) {
      config.taxPercent = percent(input.taxPercent, "Pajak");
      config.servicePercent = percent(input.servicePercent, "Servis");
      delete config.tax;
      delete config.service;
    }
  }
  await store.updateRoom(room.id, { config: { ...config } });
}

function lockable(config: BillConfig, entries: Parameters<typeof billBreakdown>[1]): BillFinal {
  const members = billMembers(entries);
  if (!members.length) throw new RoomError("invalid", "Minimal satu orang harus bergabung.");
  if (config.mode === "split") {
    const items = billItems(entries);
    if (!items.length) throw new RoomError("invalid", "Tambah minimal satu pesanan.");
    const breakdown = billBreakdown(config, entries);
    const first = breakdown.unclaimed[0];
    if (first) throw new RoomError("invalid", `Pesanan ${first.name} belum dipilih siapa pun.`);
    if ((config.discount ?? 0) > breakdown.subtotal) throw new RoomError("invalid", "Diskon tidak boleh melebihi total pesanan.");
  }
  const { amounts, total } = billBreakdown(config, entries);
  if (!Number.isSafeInteger(total) || total > MAX_MONEY * 100) throw new RoomError("invalid", "Total tagihan terlalu besar.");
  return { amounts, total, ...(config.mode === "fund" ? { target: config.target } : {}) };
}

export async function lockBill(store: RoomStore, slug: string, token: unknown): Promise<BillFinal> {
  const room = await requireRoom(store, slug);
  const config = requireBill(room);
  requireAdmin(room, token);
  requireOpen(room);
  const final = lockable(config, await store.listEntries(room.id));
  // shortcut: lock and concurrent joins are separate writes; upgrade to a database transaction before public launch.
  await store.updateRoom(room.id, { status: "closed", final: { ...final } });
  return final;
}

/** Shares may change after reopening, so every payment status starts over. */
export async function reopenBill(store: RoomStore, slug: string, token: unknown): Promise<void> {
  const room = await requireRoom(store, slug);
  requireBill(room);
  requireAdmin(room, token);
  if (room.status !== "closed") throw new RoomError("invalid", "Tagihan masih terbuka.");
  await store.replaceRoomEntries(room.id, BILL_PAYMENT, []);
  await store.updateRoom(room.id, { status: "open", final: null });
}

export async function setBillPayment(store: RoomStore, slug: string, input: {
  participantToken?: unknown; adminToken?: unknown; participantId?: unknown; status: unknown;
}): Promise<void> {
  const room = await requireRoom(store, slug);
  requireBill(room);
  if (room.status !== "closed" || !room.final) throw new RoomError("closed", "Tagihan belum dikunci.");
  const final = room.final as unknown as BillFinal;
  const asAdmin = isAdmin(room, input.adminToken) && input.participantId !== undefined;
  const entries = await store.listEntries(room.id);
  const members = billMembers(entries);
  const member = asAdmin
    ? members.find((m) => m.participantId === input.participantId)
    : await participantByToken(store, room, input.participantToken).then((p) => p && members.find((m) => m.participantId === p.id));
  if (!member || !Object.hasOwn(final.amounts, member.participantId)) throw new RoomError("forbidden", "Peserta tidak valid.");
  if (member.payer) throw new RoomError("invalid", "Penalang tidak perlu membayar.");
  const old = billEntries(entries, BILL_PAYMENT).find((e) => e.participantId === member.participantId)?.payload.status ?? "pending";
  if (asAdmin) {
    // The admin confirms money that arrived by any route (transfer or cash), or undoes a confirmation.
    if (input.status !== "received" && input.status !== "pending") throw new RoomError("invalid", "Status bayar tidak valid.");
  } else {
    if (input.status !== "transferred" && input.status !== "pending") throw new RoomError("forbidden", "Hanya admin yang bisa menandai uang diterima.");
    if (old === "received") throw new RoomError("invalid", "Pembayaran sudah diterima admin.");
  }
  await store.putEntry(room.id, member.participantId, BILL_PAYMENT, { key: member.participantId, payload: { status: input.status } });
}
