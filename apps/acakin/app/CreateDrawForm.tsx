"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { useState } from "react";
import type { DrawMode } from "@bareng/core";
import { ArrowRight, GiftIcon, LoadingNotice, Switch, UsersIcon, WheelIcon } from "@bareng/ui";
import { Logo } from "@/components/Logo";
import { saveAdminToken } from "@/lib/local";

const MODES: { mode: DrawMode; label: string; icon: typeof WheelIcon }[] = [
  { mode: "wheel", label: "Roda", icon: WheelIcon },
  { mode: "groups", label: "Bagi kelompok", icon: UsersIcon },
  { mode: "gift", label: "Tukar kado", icon: GiftIcon },
];

const MODE_COPY: Record<DrawMode, { heading: string; description: string; titleLabel: string; titlePlaceholder: string; titleError: string }> = {
  wheel: {
    heading: "Biar acakannya adil.",
    description: "Masukkan nama atau pilihan, lalu putar bareng lewat satu link.",
    titleLabel: "Roda ini untuk apa?",
    titlePlaceholder: "Siapa yang presentasi duluan?",
    titleError: "Isi judul rodanya dulu ya.",
  },
  groups: {
    heading: "Bagi kelompok, tanpa debat.",
    description: "Masukkan nama, atur pembagian, lalu bagikan hasilnya.",
    titleLabel: "Kelompok untuk kegiatan apa?",
    titlePlaceholder: "Bagi tim futsal Sabtu",
    titleError: "Isi judul pembagian kelompok dulu ya.",
  },
  gift: {
    heading: "Tukar kado, tetap rahasia.",
    description: "Ajak teman bergabung, lalu kocok penerima kado secara rahasia.",
    titleLabel: "Tukar kado untuk acara apa?",
    titlePlaceholder: "Tukar kado akhir tahun",
    titleError: "Isi judul tukar kadonya dulu ya.",
  },
};

export function CreateDrawForm() {
  const router = useRouter();
  const [mode, setMode] = useState<DrawMode>("wheel");
  const [title, setTitle] = useState("");
  const [names, setNames] = useState("");
  const [removeWinner, setRemoveWinner] = useState(false);
  // A wheel usually lists the admin's own options; groups usually collect names.
  const [selfJoin, setSelfJoin] = useState({ wheel: false, groups: true });
  const [groupKind, setGroupKind] = useState<"groups" | "size">("groups");
  const [groupValue, setGroupValue] = useState("2");
  const [budget, setBudget] = useState("");
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const copy = MODE_COPY[mode];

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!title.trim()) return setError(copy.titleError);
    const initialNames = names.split(/\r?\n/).map((name) => name.trim()).filter(Boolean);
    const lockedList = mode !== "gift" && !selfJoin[mode];
    if (lockedList && initialNames.length < 2) {
      return setError("Isi minimal 2 nama, atau nyalakan \"Teman boleh nambah nama\".");
    }
    if (mode === "groups" && (Number(groupValue) < 2 || !Number.isInteger(Number(groupValue)))) {
      return setError("Jumlah kelompok atau anggota harus minimal 2.");
    }
    setBusy(true);
    try {
      const response = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          mode,
          names: mode === "gift" ? [] : initialNames,
          ...(mode === "wheel" ? { removeWinner } : {}),
          ...(mode !== "gift" ? { selfJoin: selfJoin[mode] } : {}),
          ...(mode === "groups" ? { groupBy: { by: groupKind, value: Number(groupValue) } } : {}),
          ...(mode === "gift" ? { ...(budget ? { budget: Number(budget) } : {}), ...(date ? { date } : {}) } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Gagal membuat acakan.");
      saveAdminToken(data.slug, data.adminToken);
      router.push(`/r/${data.slug}?baru=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat acakan.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col gap-[18px]">
      <LoadingNotice active={busy} label="Membuat link…" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-20 -right-16 size-44 rounded-full bg-pink-deep" />
      <Logo />
      <div className="relative">
        <div className="flex items-center gap-1">
          <h1 className="min-w-0 flex-1 font-display text-[clamp(29px,8vw,36px)] leading-[1.02] font-extrabold tracking-[-1.2px]">{copy.heading}</h1>
          <Image src="/mascot.png" alt="" width={112} height={112} priority className="h-24 w-24 shrink-0 object-contain sm:h-28 sm:w-28" />
        </div>
        <p className="mt-2 text-sm leading-[1.45] text-muted">{copy.description}</p>
      </div>

      <fieldset>
        <legend className="pop-label mb-2">Mau ngacak apa?</legend>
        <div className="grid grid-cols-3 gap-2">
          {MODES.map(({ mode: choice, label, icon: Icon }) => (
            <button
              key={choice}
              type="button"
              aria-pressed={mode === choice}
              onClick={() => setMode(choice)}
              className={`flex min-h-[104px] flex-col justify-between rounded-[18px] border-[2.5px] border-ink p-2.5 text-left text-[13px] leading-tight font-extrabold shadow-pop-md transition-[transform,box-shadow] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ${mode === choice ? "bg-primary text-on-primary" : "bg-white text-ink"}`}
            >
              <Icon size={25} />
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="title" className="pop-label">{copy.titleLabel}</label>
        <input id="title" className="pop-input" placeholder={copy.titlePlaceholder} value={title} maxLength={80} onChange={(event) => setTitle(event.target.value)} />
      </div>

      {mode !== "gift" && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="names" className="pop-label">Nama atau pilihan</label>
          <textarea id="names" className="pop-input h-28 resize-y py-3.5" placeholder={"Sari\nRaka\nDimas\nNina"} value={names} onChange={(event) => setNames(event.target.value)} />
          <p className="text-xs text-muted">Satu nama per baris. Kamu masih bisa menambah atau menghapus nanti.</p>
        </div>
      )}

      {mode !== "gift" && (
        <Switch
          checked={selfJoin[mode]}
          onChange={(checked) => setSelfJoin((current) => ({ ...current, [mode]: checked }))}
          label="Teman boleh nambah nama"
          hint={selfJoin[mode] ? "Yang buka link bisa memasukkan namanya sendiri." : "Cuma kamu yang mengatur daftar nama."}
        />
      )}

      {mode === "wheel" && <Switch checked={removeWinner} onChange={setRemoveWinner} label="Keluarkan yang sudah terpilih" hint="Nama yang pernah kena tidak muncul lagi." />}

      {mode === "groups" && (
        <div className="flex flex-col gap-2">
          <span className="pop-label">Atur pembagian</span>
          <div className="flex gap-2">
            <button type="button" aria-pressed={groupKind === "groups"} onClick={() => setGroupKind("groups")} className={`min-h-11 flex-1 rounded-xl border-2 border-ink px-2 text-sm font-bold ${groupKind === "groups" ? "bg-accent" : "bg-white"}`}>Jumlah kelompok</button>
            <button type="button" aria-pressed={groupKind === "size"} onClick={() => setGroupKind("size")} className={`min-h-11 flex-1 rounded-xl border-2 border-ink px-2 text-sm font-bold ${groupKind === "size" ? "bg-accent" : "bg-white"}`}>Orang per kelompok</button>
          </div>
          <input aria-label={groupKind === "groups" ? "Jumlah kelompok" : "Orang per kelompok"} className="pop-input" type="number" inputMode="numeric" min={2} max={100} value={groupValue} onChange={(event) => setGroupValue(event.target.value)} />
        </div>
      )}

      {mode === "gift" && (
        <>
          <p className="rounded-xl border-2 border-ink bg-white px-3 py-2.5 text-sm text-muted">Setelah room dibuat, teman bergabung sendiri dengan nama dan wishlist. Minimal 3 orang sebelum dikocok.</p>
          <div className="flex flex-col gap-1.5"><label htmlFor="budget" className="pop-label">Budget per kado (opsional)</label><input id="budget" className="pop-input" type="number" inputMode="numeric" min={0} max={1000000000} placeholder="Contoh: 50000" value={budget} onChange={(event) => setBudget(event.target.value)} /></div>
          <div className="flex flex-col gap-1.5"><label htmlFor="date" className="pop-label">Hari tukar kado (opsional)</label><input id="date" className="pop-input" type="date" value={date} onChange={(event) => setDate(event.target.value)} /></div>
        </>
      )}

      {error && <p role="alert" className="rounded-xl border-2 border-ink bg-coral/25 px-3 py-2 text-sm font-semibold">{error}</p>}
      <button type="submit" disabled={busy} className="pop-btn mt-auto h-[58px] shrink-0 bg-primary text-lg text-on-primary">
        {busy ? "Bentar ya…" : mode === "wheel" ? "Buat roda & bagikan link" : mode === "groups" ? "Buat kelompok & bagikan link" : "Buat tukar kado & bagikan link"}
        {!busy && <ArrowRight size={20} />}
      </button>
    </form>
  );
}
