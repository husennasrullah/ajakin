import type { PublicEntry } from "./types";

export type BillMode = "equal" | "split" | "fund";
export const BILL_MEMBER = "member";
export const BILL_ITEM = "bill_item";
export const BILL_CLAIM = "claim";
export const BILL_PAYMENT = "payment";

export interface BillConfig {
  mode: BillMode;
  total?: number;
  target?: number;
  fixedAmount?: number;
  /** Split bill fees as receipts print them. Service applies to the discounted subtotal, tax to that plus service. */
  taxPercent?: number;
  servicePercent?: number;
  /** Older rooms stored fees as fixed rupiah; they keep that meaning. */
  tax?: number;
  service?: number;
  discount?: number;
  payTo?: string;
}

export interface BillFinal {
  amounts: Record<string, number>;
  total: number;
  target?: number;
}

export type BillPaymentStatus = "pending" | "transferred" | "received";

export interface BillMember {
  participantId: string;
  name: string;
  amount?: number;
  /** The admin who fronts the bill: has a share but never pays themselves. */
  payer: boolean;
}

export interface BillItem {
  id: string;
  ownerId: string;
  name: string;
  price: number;
  qty: number;
  total: number;
  claimerIds: string[];
}

export interface BillBreakdown {
  amounts: Record<string, number>;
  total: number;
  subtotal: number;
  discount: number;
  service: number;
  tax: number;
  /** Items nobody has picked yet; the bill cannot be locked while any remain. */
  unclaimed: BillItem[];
}

export function billEntries(entries: PublicEntry[], kind: string): PublicEntry[] {
  return entries.filter((entry) => entry.kind === kind);
}

export function billMembers(entries: PublicEntry[]): BillMember[] {
  return billEntries(entries, BILL_MEMBER).map((entry) => ({
    participantId: entry.participantId,
    name: String(entry.payload.name),
    ...(typeof entry.payload.amount === "number" ? { amount: entry.payload.amount } : {}),
    payer: entry.payload.payer === true,
  }));
}

export function billItems(entries: PublicEntry[]): BillItem[] {
  const claims = billEntries(entries, BILL_CLAIM);
  return billEntries(entries, BILL_ITEM).map((entry) => {
    const price = Number(entry.payload.price);
    const qty = typeof entry.payload.qty === "number" ? entry.payload.qty : 1;
    return {
      id: entry.key,
      ownerId: entry.participantId,
      name: String(entry.payload.name),
      price,
      qty,
      total: price * qty,
      claimerIds: claims.filter((claim) => claim.payload.itemId === entry.key).map((claim) => claim.participantId),
    };
  });
}

export function billPaymentStatus(entries: PublicEntry[], member: BillMember): BillPaymentStatus {
  if (member.payer) return "received";
  const status = billEntries(entries, BILL_PAYMENT).find((entry) => entry.participantId === member.participantId)?.payload.status;
  return status === "transferred" || status === "received" ? status : "pending";
}

/** Split whole rupiah exactly, assigning residual rupiah in stable member order. */
export function allocateRupiah(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!weights.length || sum <= 0 || total < 0) throw new Error("invalid allocation");
  const bigSum = BigInt(sum);
  const parts = weights.map((weight) => Number(BigInt(total) * BigInt(weight) / bigSum));
  let remainder = total - parts.reduce((a, b) => a + b, 0);
  for (let i = 0; remainder > 0; i = (i + 1) % parts.length) {
    if (weights[i]! > 0) { parts[i]!++; remainder--; }
  }
  return parts;
}

function share(total: number, weights: number[]): number[] {
  return weights.reduce((a, b) => a + b, 0) > 0 ? allocateRupiah(total, weights) : weights.map(() => 0);
}

/**
 * Everyone's share from the current entries. Used live while the bill is open
 * (unpicked items are simply left out) and, with stricter checks, when locking.
 */
export function billBreakdown(config: BillConfig, entries: PublicEntry[]): BillBreakdown {
  const members = billMembers(entries);
  const ids = members.map((member) => member.participantId);
  const empty = { subtotal: 0, discount: 0, service: 0, tax: 0, unclaimed: [] as BillItem[] };
  const result = (values: number[], extra: Partial<BillBreakdown> = {}): BillBreakdown => {
    const amounts = Object.fromEntries(ids.map((id, i) => [id, values[i] ?? 0]));
    return { ...empty, ...extra, amounts, total: values.reduce((a, b) => a + b, 0) };
  };

  if (config.mode === "equal") return result(ids.length ? allocateRupiah(config.total ?? 0, ids.map(() => 1)) : []);
  if (config.mode === "fund") return result(members.map((member) => config.fixedAmount ?? member.amount ?? 0));

  const items = billItems(entries);
  const subtotals = ids.map(() => 0);
  for (const item of items) {
    const indices = item.claimerIds.map((id) => ids.indexOf(id)).filter((index) => index >= 0);
    const portions = share(item.total, indices.map(() => 1));
    indices.forEach((index, i) => { subtotals[index]! += portions[i]!; });
  }
  const subtotal = subtotals.reduce((a, b) => a + b, 0);
  const discount = Math.min(config.discount ?? 0, subtotal);
  const usesPercent = config.taxPercent !== undefined || config.servicePercent !== undefined;
  const service = usesPercent ? Math.round((subtotal - discount) * (config.servicePercent ?? 0) / 100) : config.service ?? 0;
  const tax = usesPercent ? Math.round((subtotal - discount + service) * (config.taxPercent ?? 0) / 100) : config.tax ?? 0;
  const discounts = share(discount, subtotals);
  const services = share(service, subtotals);
  const taxes = share(tax, subtotals);
  return result(
    subtotals.map((value, i) => value - discounts[i]! + services[i]! + taxes[i]!),
    { subtotal, discount, service, tax, unclaimed: items.filter((item) => !item.claimerIds.some((id) => ids.includes(id))) },
  );
}

export function formatRupiah(value: number): string {
  return `Rp${String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

/** "10" or "2,5": Indonesian decimal comma, no trailing zeros. */
export function formatPercent(value: number): string {
  return `${String(Math.round(value * 100) / 100).replace(".", ",")}%`;
}
