import { formatDateLong, formatDateShort, isISODate } from "./dates";
import type { ScheduleConfig } from "./types";

/**
 * A slot is one thing people answer for: a date (`2027-01-16`) or, when the
 * event has times, a date at a time (`2027-01-16T19:00`, WIB). Slot keys sort
 * chronologically as plain strings.
 */

export const MAX_TIMES = 6;
export const MAX_SLOTS = 62;

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isTime(value: string): boolean {
  return TIME_RE.test(value);
}

export function slotKey(date: string, time?: string | null): string {
  return time ? `${date}T${time}` : date;
}

export function parseSlot(key: string): { date: string; time: string | null } {
  const [date = "", time] = key.split("T");
  return { date, time: time ?? null };
}

export function isSlotKey(key: string): boolean {
  const { date, time } = parseSlot(key);
  return isISODate(date) && (time === null || isTime(time));
}

/** Every slot of an event: each date, crossed with each time if it has any. */
export function scheduleSlots(config: Partial<ScheduleConfig>): string[] {
  const dates = Array.isArray(config.dates) ? config.dates : [];
  const times = Array.isArray(config.times) ? config.times : [];
  if (times.length === 0) return [...dates];
  return dates.flatMap((d) => times.map((t) => slotKey(d, t)));
}

/** Indonesian style: "19.00". */
export function formatTime(time: string): string {
  return time.replace(":", ".");
}

/** "Sabtu, 16 Jan · 19.00" */
export function formatSlotLong(key: string): string {
  const { date, time } = parseSlot(key);
  return time ? `${formatDateLong(date)} · ${formatTime(time)}` : formatDateLong(date);
}

/** "Sab, 16 Jan · 19.00" */
export function formatSlotShort(key: string): string {
  const { date, time } = parseSlot(key);
  return time ? `${formatDateShort(date)} · ${formatTime(time)}` : formatDateShort(date);
}
