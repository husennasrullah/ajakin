"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { useState } from "react";
import { MAX_OPTIONS, MIN_OPTIONS } from "@bareng/core";
import { ArrowRight, Cross, LoadingNotice, PlusIcon, Switch } from "@bareng/ui";
import { Logo } from "@/components/Logo";
import { saveAdminToken } from "@/lib/local";

type Row = { key: number; label: string };

export function CreatePollForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [rows, setRows] = useState<Row[]>([
    { key: 1, label: "" },
    { key: 2, label: "" },
  ]);
  const [nextKey, setNextKey] = useState(3);
  const [multi, setMulti] = useState(false);
  const [allowAdd, setAllowAdd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setLabel = (key: number, label: string) =>
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, label } : r)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const options = rows.map((r) => r.label.trim()).filter(Boolean);
    if (!title.trim()) return setError("Tulis pertanyaannya dulu ya.");
    if (options.length < MIN_OPTIONS) return setError(`Isi minimal ${MIN_OPTIONS} pilihan.`);
    setBusy(true);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, options, multi, allowAdd }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal membuat voting.");
      saveAdminToken(data.slug, data.adminToken);
      router.push(`/r/${data.slug}?baru=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat voting.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col gap-[18px]">
      <LoadingNotice active={busy} label="Membuat link…" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-16 -right-12 size-[190px] rounded-full bg-sky" />
      <Logo />

      <div className="relative">
        <div className="flex items-center gap-1">
          <h1 className="min-w-0 flex-1 font-display text-[clamp(29px,8vw,36px)] leading-[1.02] font-extrabold tracking-[-1.2px]">
            Bingung milih?
            <br />
            Voting aja.
          </h1>
          <Image src="/mascot.png" alt="" width={112} height={112} priority className="h-24 w-24 shrink-0 object-contain sm:h-28 sm:w-28" />
        </div>
        <p className="mt-2 text-sm leading-[1.45] text-muted">
          Tulis pilihannya, kirim link, biar grup yang menentukan.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="title" className="pop-label">
          Pertanyaan
        </label>
        <input
          id="title"
          className="pop-input"
          placeholder="Makan di mana habis futsal?"
          value={title}
          maxLength={80}
          onChange={(e) => setTitle(e.target.value)}
          autoComplete="off"
        />
      </div>

      <fieldset className="flex flex-col gap-2.5">
        <legend className="pop-label mb-1.5">Pilihan</legend>
        {rows.map((r, i) => (
          <div key={r.key} className="flex items-center gap-2">
            <input
              aria-label={`Pilihan ${i + 1}`}
              className="pop-input h-12"
              placeholder={`Pilihan ${i + 1}`}
              value={r.label}
              maxLength={60}
              onChange={(e) => setLabel(r.key, e.target.value)}
              autoComplete="off"
            />
            {rows.length > MIN_OPTIONS && (
              <button
                type="button"
                aria-label={`Hapus pilihan ${i + 1}`}
                onClick={() => setRows((prev) => prev.filter((x) => x.key !== r.key))}
                className="flex size-11 shrink-0 items-center justify-center rounded-[14px] border-2 border-ink bg-white"
              >
                <Cross size={16} />
              </button>
            )}
          </div>
        ))}
        {rows.length < MAX_OPTIONS && (
          <button
            type="button"
            onClick={() => {
              setRows((prev) => [...prev, { key: nextKey, label: "" }]);
              setNextKey(nextKey + 1);
            }}
            className="flex h-11 items-center justify-center gap-1.5 rounded-[14px] border-2 border-dashed border-ink text-sm font-bold"
          >
            <PlusIcon size={16} /> Tambah pilihan
          </button>
        )}
      </fieldset>

      <Switch checked={multi} onChange={setMulti} label="Boleh pilih lebih dari satu" />
      <Switch
        checked={allowAdd}
        onChange={setAllowAdd}
        label="Teman boleh nambah pilihan"
        hint="Biar yang lain bisa usul sendiri."
      />

      {error && (
        <p role="alert" className="rounded-xl border-2 border-ink bg-coral/25 px-3 py-2 text-sm font-semibold">
          {error}
        </p>
      )}

      <button type="submit" disabled={busy} className="pop-btn mt-auto h-[58px] bg-primary text-lg text-on-primary">
        {busy ? "Bentar ya…" : "Buat & bagikan link"}
        {!busy && <ArrowRight size={20} strokeWidth={2.6} />}
      </button>
    </form>
  );
}
