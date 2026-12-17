"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { BillMode } from "@bareng/core";
import { ArrowRight, GiftIcon, LoadingNotice, UsersIcon, UtensilsIcon } from "@bareng/ui";
import { Logo } from "@/components/Logo";
import { MODE_COPY } from "@/lib/copy";
import { loadLastName, saveAdminToken, saveMe } from "@/lib/local";

const MODES: { key: BillMode; hint: string; icon: typeof UsersIcon }[] = [
  { key: "equal", hint: "Satu total, dibagi semua", icon: UsersIcon },
  { key: "split", hint: "Bayar sesuai pesanan", icon: UtensilsIcon },
  { key: "fund", hint: "Kumpulkan dana bareng", icon: GiftIcon },
];

function toNumber(value: string): number {
  return Number(value.replace(",", "."));
}

export function CreateBillForm() {
  const router = useRouter();
  const [mode, setMode] = useState<BillMode>("equal");
  const [title, setTitle] = useState("");
  const [adminName, setAdminName] = useState("");
  const [total, setTotal] = useState("");
  const [target, setTarget] = useState("");
  const [fixed, setFixed] = useState("");
  const [taxPercent, setTaxPercent] = useState("");
  const [servicePercent, setServicePercent] = useState("");
  const [discount, setDiscount] = useState("");
  const [payTo, setPayTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const copy = MODE_COPY[mode];

  // Read after mount so the server and browser render the same first frame.
  useEffect(() => setAdminName((current) => current || loadLastName()), []);
  const asksName = mode !== "fund";

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!title.trim()) return setError("Isi judulnya dulu ya.");
    if (asksName && !adminName.trim()) return setError("Isi namamu dulu ya.");
    setBusy(true);
    try {
      const response = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          mode,
          payTo,
          ...(asksName ? { adminName } : {}),
          ...(mode === "equal" ? { total: Number(total) } : {}),
          ...(mode === "fund" ? { target: Number(target), ...(fixed ? { fixedAmount: Number(fixed) } : {}) } : {}),
          ...(mode === "split" ? {
            taxPercent: toNumber(taxPercent || "0"),
            servicePercent: toNumber(servicePercent || "0"),
            discount: Number(discount || 0),
          } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Gagal membuat patungan.");
      saveAdminToken(data.slug, data.adminToken);
      // The organizer joined as payer; their identity is the admin token itself.
      if (data.participantId) saveMe(data.slug, { participantId: data.participantId, participantToken: data.adminToken, name: adminName.trim() });
      router.push(`/r/${data.slug}?baru=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat patungan.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col gap-[18px]">
      <LoadingNotice active={busy} label="Membuat link…" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-20 -right-16 size-44 rounded-full bg-cream-deep" />
      <Logo />
      <div className="relative">
        <div className="flex items-center gap-1">
          <h1 className="min-w-0 flex-1 font-display text-[clamp(29px,8vw,36px)] leading-[1.02] font-extrabold tracking-[-1.2px]">{copy.heading}</h1>
          <Image src="/mascot.png" alt="" width={112} height={112} priority className="h-24 w-24 shrink-0 object-contain sm:h-28 sm:w-28" />
        </div>
        <p className="mt-2 text-sm leading-[1.45] text-muted">{copy.intro}</p>
      </div>

      <fieldset>
        <legend className="pop-label mb-2">Mau patungan apa?</legend>
        <div className="grid grid-cols-3 gap-2">
          {MODES.map(({ key, hint, icon: Icon }) => (
            <button
              key={key}
              type="button"
              aria-pressed={mode === key}
              onClick={() => setMode(key)}
              className={`flex min-h-[108px] flex-col justify-between rounded-[18px] border-[2.5px] border-ink p-2.5 text-left shadow-pop-md transition-[transform,box-shadow] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ${mode === key ? "bg-primary text-on-primary" : "bg-white text-ink"}`}
            >
              <Icon size={23} />
              <span>
                <strong className="block text-[13px] leading-tight">{MODE_COPY[key].label}</strong>
                <small className="mt-1 block text-[11px] leading-tight">{hint}</small>
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="bill-title" className="pop-label mb-2 block">{copy.titleLabel}</label>
        <input id="bill-title" className="pop-input" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={copy.titlePlaceholder} />
      </div>

      {mode === "equal" && (
        <div>
          <label htmlFor="bill-total" className="pop-label mb-2 block">Total tagihan (Rp)</label>
          <input id="bill-total" className="pop-input" type="number" inputMode="numeric" min="1" required value={total} onChange={(e) => setTotal(e.target.value)} placeholder="150000" />
        </div>
      )}

      {mode === "fund" && (
        <>
          <div>
            <label htmlFor="bill-target" className="pop-label mb-2 block">Target dana (Rp)</label>
            <input id="bill-target" className="pop-input" type="number" inputMode="numeric" min="1" required value={target} onChange={(e) => setTarget(e.target.value)} placeholder="500000" />
          </div>
          <div>
            <label htmlFor="bill-fixed" className="pop-label mb-2 block">Nominal per orang (opsional)</label>
            <input id="bill-fixed" className="pop-input" type="number" inputMode="numeric" min="1" value={fixed} onChange={(e) => setFixed(e.target.value)} placeholder="Kosongkan jika bebas" />
            <p className="mt-1 text-xs text-muted">Kosongkan supaya teman menentukan sendiri nominalnya.</p>
          </div>
        </>
      )}

      {mode === "split" && (
        <div className="pop-card flex flex-col gap-2 p-3">
          <div className="grid grid-cols-3 gap-2">
            <label className="min-w-0">
              <span className="pop-label mb-1 block text-[11px]">Pajak (%)</span>
              <input className="pop-input w-full px-2" type="number" inputMode="decimal" min="0" max="100" step="0.01" value={taxPercent} onChange={(e) => setTaxPercent(e.target.value)} placeholder="10" />
            </label>
            <label className="min-w-0">
              <span className="pop-label mb-1 block text-[11px]">Servis (%)</span>
              <input className="pop-input w-full px-2" type="number" inputMode="decimal" min="0" max="100" step="0.01" value={servicePercent} onChange={(e) => setServicePercent(e.target.value)} placeholder="5" />
            </label>
            <label className="min-w-0">
              <span className="pop-label mb-1 block text-[11px]">Diskon (Rp)</span>
              <input className="pop-input w-full px-2" type="number" inputMode="numeric" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="0" />
            </label>
          </div>
          <p className="text-xs text-muted">Lihat di struk. Kosongkan kalau tidak ada. Bisa diubah sampai tagihan dikunci.</p>
        </div>
      )}

      {asksName && (
        <div>
          <label htmlFor="bill-admin" className="pop-label mb-2 block">Nama kamu</label>
          <input id="bill-admin" className="pop-input" maxLength={40} value={adminName} onChange={(e) => setAdminName(e.target.value)} placeholder="Nama panggilan" />
          <p className="mt-1 text-xs text-muted">Kamu ikut dihitung sebagai penalang, jadi tidak perlu bayar ke diri sendiri.</p>
        </div>
      )}

      <div>
        <label htmlFor="bill-payto" className="pop-label mb-2 block">{mode === "fund" ? "Rekening / e-wallet penampung (opsional)" : "Rekening / e-wallet kamu (opsional)"}</label>
        <textarea id="bill-payto" className="pop-input min-h-20 py-3" maxLength={160} value={payTo} onChange={(e) => setPayTo(e.target.value)} placeholder="Contoh: BCA 123456789 a.n. Rani" />
        <p className="mt-1 text-xs text-muted">Siapa pun yang punya link bisa melihat info ini.</p>
      </div>

      {error && <p role="alert" className="rounded-xl border-2 border-ink bg-coral/25 px-3 py-2 text-sm font-semibold">{error}</p>}
      <button disabled={busy} className="pop-btn mt-auto h-[56px] shrink-0 bg-primary text-[16px] text-on-primary">
        {busy ? "Bentar ya…" : copy.createButton}
        {!busy && <ArrowRight size={19} />}
      </button>
      <p className="flex items-center justify-center gap-2 text-center text-xs text-muted">Kami mencatat tagihan, pembayaran tetap lewat rekeningmu.</p>
    </form>
  );
}
