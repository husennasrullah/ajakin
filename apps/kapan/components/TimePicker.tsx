"use client";

import { useState } from "react";
import { MAX_TIMES, formatTime, isTime } from "@bareng/core";

const PRESETS = [
  { time: "10:00", label: "Pagi" },
  { time: "13:00", label: "Siang" },
  { time: "16:00", label: "Sore" },
  { time: "19:00", label: "Malam" },
];

/**
 * Optional times offered on every date. Off by default: most events only need
 * a day. Presets cover the common cases; any other time can be added.
 */
export function TimePicker({
  enabled,
  setEnabled,
  times,
  setTimes,
}: {
  enabled: boolean;
  setEnabled: (v: boolean) => void;
  times: string[];
  setTimes: (v: string[]) => void;
}) {
  const [custom, setCustom] = useState("");
  const full = times.length >= MAX_TIMES;

  const toggle = (t: string) => {
    if (times.includes(t)) setTimes(times.filter((x) => x !== t));
    else if (!full) setTimes([...times, t].sort());
  };

  const addCustom = () => {
    if (isTime(custom) && !times.includes(custom) && !full) setTimes([...times, custom].sort());
    setCustom("");
  };

  // Presets first, then any custom times the user added.
  const chips = [
    ...PRESETS,
    ...times.filter((t) => !PRESETS.some((p) => p.time === t)).map((time) => ({ time, label: null })),
  ];

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={() => setEnabled(!enabled)}
        className="flex min-h-11 items-center justify-between gap-3 rounded-[14px] border-2 border-ink bg-white px-4 py-2 text-left"
      >
        <span>
          <span className="block text-[15px] font-bold">Tambah pilihan jam</span>
          <span className="block text-xs text-muted">Opsional. Jamnya berlaku untuk semua tanggal.</span>
        </span>
        <span
          aria-hidden="true"
          className={`flex h-7 w-12 shrink-0 items-center rounded-full border-2 border-ink p-0.5 transition-colors ${enabled ? "bg-violet" : "bg-lilac"}`}
        >
          <span
            className={`size-5 rounded-full border-2 border-ink bg-white transition-transform ${enabled ? "translate-x-5" : ""}`}
          />
        </span>
      </button>

      {enabled && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Pilihan jam">
            {chips.map(({ time, label }) => {
              const on = times.includes(time);
              return (
                <button
                  key={time}
                  type="button"
                  aria-pressed={on}
                  disabled={!on && full}
                  onClick={() => toggle(time)}
                  className={`flex h-11 items-center gap-1.5 rounded-full border-2 px-4 text-sm font-bold transition-transform active:scale-95 disabled:opacity-40 ${
                    on ? "border-ink bg-lemon shadow-pop-sm" : "border-ink/25 bg-white"
                  }`}
                >
                  {label && <span className={on ? "" : "text-muted"}>{label}</span>}
                  <span>{formatTime(time)}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="custom-time" className="sr-only">
              Jam lain
            </label>
            <input
              id="custom-time"
              type="time"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              className="h-11 flex-1 rounded-[12px] border-2 border-ink bg-white px-3 text-sm font-semibold"
            />
            <button
              type="button"
              onClick={addCustom}
              disabled={!isTime(custom) || full}
              className="h-11 rounded-[12px] border-2 border-ink bg-white px-4 text-sm font-bold disabled:opacity-40"
            >
              Tambah jam
            </button>
          </div>
          {full && <p className="text-xs text-muted">Maksimal {MAX_TIMES} pilihan jam.</p>}
        </div>
      )}
    </div>
  );
}
