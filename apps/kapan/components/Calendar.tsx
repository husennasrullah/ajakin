"use client";

import { useState } from "react";
import { MONTHS_LONG, dayOfMonth, formatDateLong, monthGrid, parseISODate } from "@bareng/core";
import { ChevronLeft, ChevronRight } from "@bareng/ui";

const HEAD = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

/** Month calendar for picking several dates. Past dates are disabled. */
export function Calendar({
  selected,
  onToggle,
  today,
}: {
  selected: Set<string>;
  onToggle: (iso: string) => void;
  /** ISO date; earlier days can't be picked. */
  today: string;
}) {
  const start = parseISODate(today);
  const [cursor, setCursor] = useState({ y: start.getUTCFullYear(), m: start.getUTCMonth() });
  const cells = monthGrid(cursor.y, cursor.m);
  const atStart = cursor.y === start.getUTCFullYear() && cursor.m === start.getUTCMonth();

  const shift = (delta: number) =>
    setCursor(({ y, m }) => {
      const d = new Date(Date.UTC(y, m + delta, 1));
      return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
    });

  return (
    <div className="pop-card flex flex-col gap-2 p-3.5 pb-3">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => shift(-1)}
          disabled={atStart}
          aria-label="Bulan sebelumnya"
          className="flex h-9 w-11 items-center justify-center rounded-[10px] bg-lilac disabled:opacity-30"
        >
          <ChevronLeft size={18} />
        </button>
        <span className="font-display text-lg font-extrabold" aria-live="polite">
          {MONTHS_LONG[cursor.m]} {cursor.y}
        </span>
        <button
          type="button"
          onClick={() => shift(1)}
          aria-label="Bulan berikutnya"
          className="flex h-9 w-11 items-center justify-center rounded-[10px] bg-lilac"
        >
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-faint" aria-hidden="true">
        {HEAD.map((h) => (
          <span key={h}>{h}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((iso, i) => {
          if (!iso) return <span key={`pad-${i}`} />;
          const on = selected.has(iso);
          const past = iso < today;
          const weekend = i % 7 >= 5;
          return (
            <button
              key={iso}
              type="button"
              disabled={past}
              aria-pressed={on}
              aria-label={formatDateLong(iso)}
              onClick={() => onToggle(iso)}
              className={[
                "h-10 rounded-xl border-2 text-sm transition-transform duration-100 active:scale-90",
                on
                  ? "border-ink bg-lemon font-extrabold shadow-pop-sm"
                  : `font-semibold ${iso === today ? "border-dashed border-violet" : "border-transparent"} ${weekend ? "bg-[#f7f4ff]" : ""}`,
                past ? "text-faint/40" : "",
              ].join(" ")}
            >
              {dayOfMonth(iso)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
