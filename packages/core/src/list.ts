import type { PublicEntry, PublicParticipant } from "./types";

export const ITEM_KIND = "item";
export const ITEM_NAME_MAX = 60;
export const ITEM_NOTE_MAX = 80;
export const QTY_MAX = 99;
export const MAX_ITEMS = 100;
export const STORE_MAX = 40;

export interface ListItem {
  id: string;
  name: string;
  qty: number;
  note?: string;
  bought: boolean;
  /** The shopper could not find it at the store. Never true together with `bought`. */
  unavailable: boolean;
  /** Participant who asked for it. */
  ownerId: string;
  ownerName: string;
}

export interface ListSummary {
  /** Oldest first (the order items were added). */
  items: ListItem[];
  done: number;
  unavailable: number;
  total: number;
}

export function summarizeList(participants: PublicParticipant[], entries: PublicEntry[]): ListSummary {
  const names = new Map(participants.map((p) => [p.id, p.name]));
  const items: ListItem[] = [];
  for (const e of entries) {
    if (e.kind !== ITEM_KIND) continue;
    const ownerName = names.get(e.participantId);
    const p = e.payload as { name?: unknown; qty?: unknown; note?: unknown; bought?: unknown; unavailable?: unknown };
    if (ownerName === undefined || typeof p.name !== "string") continue;
    items.push({
      id: e.key,
      name: p.name,
      qty: typeof p.qty === "number" && p.qty >= 1 ? p.qty : 1,
      ...(typeof p.note === "string" && p.note ? { note: p.note } : {}),
      bought: p.bought === true,
      unavailable: p.bought !== true && p.unavailable === true,
      ownerId: e.participantId,
      ownerName,
    });
  }
  return {
    items,
    done: items.filter((i) => i.bought).length,
    unavailable: items.filter((i) => i.unavailable).length,
    total: items.length,
  };
}
