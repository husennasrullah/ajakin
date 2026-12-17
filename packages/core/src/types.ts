/**
 * Shared room model for every Bareng app (Kapan Nih?, Sepakat, Titip).
 * One room = one event / poll / list, reachable by a short public slug.
 */

export type RoomType = "schedule" | "poll" | "list" | "draw" | "bill" | "signup";
export type RoomStatus = "open" | "closed";

/** Kapan Nih?: a participant's answer for one candidate date. */
export type Availability = "yes" | "maybe" | "no";

export interface ScheduleConfig {
  /** Candidate dates, ISO `YYYY-MM-DD`, sorted ascending. */
  dates: string[];
  /** Optional times `HH:MM` (WIB), sorted, offered on every date. */
  times?: string[];
}

export interface ScheduleFinal {
  /** The chosen slot key (date, or date + time). */
  slot: string;
}

/** Sepakat: one choice in a poll. */
export interface PollOption {
  /** Stable short id; votes refer to it. */
  id: string;
  label: string;
  /** Optional http(s) link, e.g. Google Maps for a place. */
  url?: string;
}

export interface PollConfig {
  options: PollOption[];
  /** Voters may pick several options instead of exactly one. */
  multi: boolean;
  /** Any visitor may add an option (the admin always may). */
  allowAdd: boolean;
  /** Votes stay private until the admin closes the poll. */
  hideResultsUntilClosed: boolean;
}

export interface PollFinal {
  optionId: string;
  /** Other options that were tied for the most votes when the poll closed. Absent when there was no tie. */
  tiedWith?: string[];
}

/** Titip: a shared shopping list. The admin is the shopper. */
export interface ListConfig {
  /** Where the shopper is going, e.g. "Indomaret". */
  store?: string;
  /** Name of the person shopping, shown in the header. */
  shopper?: string;
}

export type DrawMode = "wheel" | "groups" | "gift";

export interface DrawConfig {
  mode: DrawMode;
  groupBy?: { by: "groups" | "size"; value: number };
  removeWinner?: boolean;
  /** Wheel/groups: may people with the room link add their own name? Missing means yes (older rooms). */
  selfJoin?: boolean;
  budget?: number;
  date?: string;
}

export interface DrawFinal {
  number: number;
  winnerId?: string;
  winnerName?: string;
  groups?: string[][];
}

/** Room as the client may see it: no token hashes. */
export interface PublicRoom {
  id: string;
  slug: string;
  type: RoomType;
  title: string;
  description: string | null;
  config: ScheduleConfig | PollConfig | DrawConfig | Record<string, unknown>;
  status: RoomStatus;
  final: ScheduleFinal | PollFinal | DrawFinal | Record<string, unknown> | null;
  createdAt: string;
}

export interface PublicParticipant {
  id: string;
  name: string;
}

export interface PublicEntry {
  participantId: string;
  kind: string;
  /** Identifies the entry within a participant + kind, e.g. the date. */
  key: string;
  payload: Record<string, unknown>;
}

export interface RoomSnapshot {
  room: PublicRoom;
  participants: PublicParticipant[];
  entries: PublicEntry[];
}
