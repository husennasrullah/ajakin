import type { Availability, PublicEntry, PublicParticipant } from "./types";

export const AVAILABILITY_KIND = "availability";
export const MAX_DATES = 31;

export interface SlotTally {
  /** Slot key: a date, or date + time (see slots.ts). */
  slot: string;
  yes: string[];
  maybe: string[];
  no: string[];
}

export interface ScheduleSummary {
  /** Ranked best first. */
  ranked: SlotTally[];
  /** Number of participants who answered at least one slot. */
  respondents: number;
  best: SlotTally | null;
}

export function isAvailability(value: unknown): value is Availability {
  return value === "yes" || value === "maybe" || value === "no";
}

/**
 * Tally answers per slot and rank them: most "yes" first, then most "maybe",
 * then earliest. A slot with no "yes" or "maybe" can't be best.
 */
export function summarizeSchedule(
  slots: string[],
  participants: PublicParticipant[],
  entries: PublicEntry[],
): ScheduleSummary {
  const names = new Map(participants.map((p) => [p.id, p.name]));
  const tallies = new Map<string, SlotTally>(slots.map((slot) => [slot, { slot, yes: [], maybe: [], no: [] }]));
  const answered = new Set<string>();

  for (const e of entries) {
    if (e.kind !== AVAILABILITY_KIND) continue;
    const tally = tallies.get(e.key);
    const name = names.get(e.participantId);
    const status = e.payload.status;
    if (!tally || name === undefined || !isAvailability(status)) continue;
    tally[status].push(name);
    answered.add(e.participantId);
  }

  const ranked = [...tallies.values()].sort(
    (a, b) => b.yes.length - a.yes.length || b.maybe.length - a.maybe.length || a.slot.localeCompare(b.slot),
  );
  const top = ranked[0];
  const best = top && top.yes.length + top.maybe.length > 0 ? top : null;

  return { ranked, respondents: answered.size, best };
}
