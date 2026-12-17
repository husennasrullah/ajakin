"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { useEffect, useState } from "react";
import { STORE_MAX } from "@bareng/core";
import { ArrowRight, LoadingNotice } from "@bareng/ui";
import { Logo } from "@/components/Logo";
import { loadLastName, saveAdminToken } from "@/lib/local";

export function CreateListForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [shopper, setShopper] = useState("");
  const [store, setStore] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setShopper(loadLastName()), []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) return setError("Kasih judul daftarnya dulu ya.");
    setBusy(true);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, shopper, store }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal membuat daftar.");
      saveAdminToken(data.slug, data.adminToken);
      router.push(`/r/${data.slug}?baru=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat daftar.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col gap-[18px]">
      <LoadingNotice active={busy} label="Membuat link…" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-16 -right-12 size-[190px] rounded-full bg-accent" />
      <Logo />

      <div className="relative">
        <div className="flex items-center gap-1">
          <h1 className="min-w-0 flex-1 font-display text-[clamp(29px,8vw,36px)] leading-[1.02] font-extrabold tracking-[-1.2px]">
            Mau ke warung?
            <br />
            Catat titipannya.
          </h1>
          <Image src="/mascot.png" alt="" width={112} height={112} priority className="h-24 w-24 shrink-0 object-contain sm:h-28 sm:w-28" />
        </div>
        <p className="mt-2 text-sm leading-[1.45] text-muted">
          Kirim link ke grup, temen-temen nulis sendiri, kamu tinggal centang.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="title" className="pop-label">
          Judul daftar
        </label>
        <input
          id="title"
          className="pop-input"
          placeholder="Titipan kos, Jumat sore"
          value={title}
          maxLength={80}
          onChange={(e) => setTitle(e.target.value)}
          autoComplete="off"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="shopper" className="pop-label">
          Siapa yang belanja? <span className="font-medium normal-case">(opsional)</span>
        </label>
        <input
          id="shopper"
          className="pop-input"
          placeholder="Contoh: Dimas"
          value={shopper}
          maxLength={40}
          onChange={(e) => setShopper(e.target.value)}
          autoComplete="given-name"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="store" className="pop-label">
          Belanja di mana? <span className="font-medium normal-case">(opsional)</span>
        </label>
        <input
          id="store"
          className="pop-input"
          placeholder="Contoh: Indomaret"
          value={store}
          maxLength={STORE_MAX}
          onChange={(e) => setStore(e.target.value)}
          autoComplete="off"
        />
      </div>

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
