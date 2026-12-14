import type { PublicEntry } from "./types";

export const MEMBER_KIND = "member";
export const DRAW_KIND = "draw";
export const GIFT_KIND = "gift";

export interface DrawMember {
  id: string;
  participantId: string;
  name: string;
  wishlist?: string;
}

export function drawMembers(entries: PublicEntry[]): DrawMember[] {
  return entries.flatMap((entry) => {
    if (entry.kind !== MEMBER_KIND || typeof entry.payload.name !== "string") return [];
    const wishlist = typeof entry.payload.wishlist === "string" ? entry.payload.wishlist : undefined;
    return [{ id: entry.key, participantId: entry.participantId, name: entry.payload.name, ...(wishlist ? { wishlist } : {}) }];
  });
}

/** Fisher–Yates with the random source provided by the server. */
export function shuffled<T>(items: readonly T[], randomIndex: (maxExclusive: number) => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export function balancedGroups(
  memberIds: readonly string[],
  groupCount: number,
  randomIndex: (maxExclusive: number) => number,
): string[][] {
  const groups = Array.from({ length: groupCount }, () => [] as string[]);
  shuffled(memberIds, randomIndex).forEach((id, index) => groups[index % groupCount]!.push(id));
  return groups;
}

/** Every recipient appears exactly once and nobody gets themselves. */
export function giftCircle(
  memberIds: readonly string[],
  randomIndex: (maxExclusive: number) => number,
): Map<string, string> {
  if (memberIds.length < 2) throw new Error("Gift exchange needs at least two members");
  const order = shuffled(memberIds, randomIndex);
  const assignments = new Map<string, string>();
  order.forEach((giver, index) => assignments.set(giver, order[(index + 1) % order.length]!));
  return assignments;
}
