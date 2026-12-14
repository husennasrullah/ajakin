import type { PublicEntry } from "./types";

export const SEAT_KIND = "seat";

export interface SignupConfig {
  quota: number;
  date?: string;
  time?: string;
  place?: string;
  fee?: number;
}

export function signupSeats(entries: PublicEntry[], quota: number) {
  return entries.filter((entry) => entry.kind === SEAT_KIND).map((entry, index) => ({
    ...entry,
    number: index + 1,
    status: index < quota ? "inti" as const : "cadangan" as const,
    waitNumber: index < quota ? null : index - quota + 1,
  }));
}
