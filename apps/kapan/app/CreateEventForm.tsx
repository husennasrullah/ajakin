"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { useState } from "react";
import { MAX_DATES, MAX_SLOTS } from "@bareng/core";
import { ArrowRight, LoadingNotice } from "@bareng/ui";
import { Calendar } from "@/components/Calendar";
import { TimePicker } from "@/components/TimePicker";
import { Logo } from "@/components/Logo";
import { saveAdminToken } from "@/lib/local";

export function CreateEventForm({ today }: { today: string }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [dates, setDates] = useState<Set<string>>(new Set());
  const [timesOn, setTimesOn] = useState(false);
  const [times, setTimes] = useState<string[]>([]);
  const activeTimes = timesOn ? times : [];
  const slotCount = dates.size * Math.max(1, activeTimes.length);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = (iso: string) =>
    setDates((prev) => {
      const next = new Set(prev);
      if (next.has(iso)) next.delete(iso);
      else if (next.size < MAX_DATES) next.add(iso);
      return next;
    });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) return setError("Kasih nama acaranya dulu ya.");
    if (dates.size === 0) return setError("Pilih minimal satu tanggal di kalender.");
    if (timesOn && times.length === 0) return setError("Pilih minimal satu jam, atau matikan pilihan jam.");
    if (slotCount > MAX_SLOTS) return setError(`Kebanyakan pilihan (${slotCount}). Maksimal ${MAX_SLOTS}, kurangi tanggal atau jam.`);
    setBusy(true);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, dates: [...dates], times: activeTimes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal membuat acara.");
      saveAdminToken(data.slug, data.adminToken);
      router.push(`/r/${data.slug}?baru=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat acara.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col gap-[18px]">
      <LoadingNotice active={busy} label="Membuat link…" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-16 -right-12 size-[190px] rounded-full bg-lemon" />
      <Logo />

      <div className="relative">
        <div className="flex items-center gap-1">
          <h1 className="min-w-0 flex-1 font-display text-[clamp(29px,8vw,36px)] leading-[1.02] font-extrabold tracking-[-1.2px]">
            Mau kumpul
            <br />
            kapan, gengs?
          </h1>
          <Image src="/mascot.png" alt="" width={112} height={112} priority className="h-24 w-24 shrink-0 object-contain sm:h-28 sm:w-28" />
        </div>
        <p className="mt-2 text-sm leading-[1.45] text-muted">
          Pilih tanggal kandidat, kirim link, biar temen-temen yang milih.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="title" className="pop-label">
          Nama acara
        </label>
        <input
          id="title"
          className="pop-input"
          placeholder="Bukber SMA 2015"
          value={title}
          maxLength={80}
          onChange={(e) => setTitle(e.target.value)}
          autoComplete="off"
        />
      </div>

      <Calendar selected={dates} onToggle={toggle} today={today} />

      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center rounded-full border-2 border-ink bg-lemon px-3 py-1.5 text-[13px] font-bold">
          {dates.size} tanggal dipilih
        </span>
        <span className="text-[13px] text-muted">
          {dates.size >= MAX_DATES ? `Maksimal ${MAX_DATES} tanggal` : "Tap lagi untuk batal"}
        </span>
      </div>

      <TimePicker enabled={timesOn} setEnabled={setTimesOn} times={times} setTimes={setTimes} />

      {activeTimes.length > 0 && dates.size > 0 && (
        <p className={`text-[13px] font-semibold ${slotCount > MAX_SLOTS ? "text-[#b4321a]" : "text-muted"}`}>
          {dates.size} tanggal × {activeTimes.length} jam = {slotCount} pilihan
          {slotCount > MAX_SLOTS && ` (maksimal ${MAX_SLOTS})`}
        </p>
      )}

      {error && (
        <p role="alert" className="rounded-xl border-2 border-ink bg-coral/25 px-3 py-2 text-sm font-semibold">
          {error}
        </p>
      )}

      <button type="submit" disabled={busy} className="pop-btn mt-auto h-[58px] bg-violet text-lg text-white">
        {busy ? "Bentar ya…" : "Buat & bagikan link"}
        {!busy && <ArrowRight size={20} strokeWidth={2.6} />}
      </button>
    </form>
  );
}
