import type { PollConfig, PollOption, PublicEntry, PublicParticipant, PublicRoom } from "./types";

export const VOTE_KIND = "vote";
export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 12;
export const OPTION_LABEL_MAX = 60;
export const OPTION_URL_MAX = 300;

export interface OptionTally {
  option: PollOption;
  /** Names of everyone who picked this option. */
  voters: string[];
}

export interface PollSummary {
  /** In the poll's own option order. */
  tallies: OptionTally[];
  /** Number of participants who voted for at least one option. */
  respondents: number;
  /** Options sharing the highest (non-zero) vote count. */
  leaders: PollOption[];
}

/** Empty when the stored config is missing or malformed. */
export function pollOptions(config: Partial<PollConfig>): PollOption[] {
  return Array.isArray(config.options) ? config.options : [];
}

/** True while votes must stay private: hide flag on and the poll still open. */
export function resultsHidden(room: Pick<PublicRoom, "type" | "config" | "status">): boolean {
  return (
    room.type === "poll" &&
    room.status === "open" &&
    (room.config as Partial<PollConfig>).hideResultsUntilClosed === true
  );
}

/** Basic http(s) check; the browser opens these links, so no other schemes. */
export function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function summarizePoll(
  options: PollOption[],
  participants: PublicParticipant[],
  entries: PublicEntry[],
): PollSummary {
  const names = new Map(participants.map((p) => [p.id, p.name]));
  const tallies = new Map<string, OptionTally>(options.map((option) => [option.id, { option, voters: [] }]));
  const voted = new Set<string>();

  for (const e of entries) {
    if (e.kind !== VOTE_KIND) continue;
    const tally = tallies.get(e.key);
    const name = names.get(e.participantId);
    if (!tally || name === undefined) continue;
    tally.voters.push(name);
    voted.add(e.participantId);
  }

  const list = options.map((o) => tallies.get(o.id)!);
  const top = Math.max(0, ...list.map((t) => t.voters.length));
  const leaders = top > 0 ? list.filter((t) => t.voters.length === top).map((t) => t.option) : [];
  return { tallies: list, respondents: voted.size, leaders };
}
