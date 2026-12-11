import { parseISODate, parseSlot, toISODate } from "@bareng/core";

/** Default length for a timed event; people can adjust it in their calendar. */
const EVENT_HOURS = 2;
const WIB_OFFSET_HOURS = 7;

function escapeText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** `20270116T120000Z` */
function utcStamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/**
 * Calendar file (.ics) for the finalized slot: an all-day event for a date,
 * or a 2-hour event for a date + time (times are WIB).
 */
export function buildIcs({ slug, title, slot, url }: { slug: string; title: string; slot: string; url: string }): string {
  const { date, time } = parseSlot(slot);
  const compact = (iso: string) => iso.replace(/-/g, "");

  let when: string[];
  if (time) {
    const [h, m] = time.split(":").map(Number) as [number, number];
    const start = parseISODate(date);
    start.setUTCHours(h - WIB_OFFSET_HOURS, m);
    const end = new Date(start.getTime() + EVENT_HOURS * 60 * 60 * 1000);
    when = [`DTSTART:${utcStamp(start)}`, `DTEND:${utcStamp(end)}`];
  } else {
    const next = parseISODate(date);
    next.setUTCDate(next.getUTCDate() + 1);
    when = [`DTSTART;VALUE=DATE:${compact(date)}`, `DTEND;VALUE=DATE:${compact(toISODate(next))}`];
  }

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Kapan Nih//ID",
    "BEGIN:VEVENT",
    `UID:${slug}-${slot.replace(/[^0-9T]/g, "")}@kapannih`,
    `DTSTAMP:${utcStamp(new Date())}`,
    ...when,
    `SUMMARY:${escapeText(title)}`,
    `URL:${url}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
