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

export function billEntries(entries: PublicEntry[], kind: string): PublicEntry[] {
  return entries.filter((entry) => entry.kind === kind);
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

export function formatRupiah(value: number): string {
  return `Rp${String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}
