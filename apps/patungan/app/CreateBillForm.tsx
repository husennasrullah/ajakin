"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { BillMode } from "@bareng/core";
import { ArrowRight, BagIcon, UsersIcon } from "@bareng/ui";
import { Logo } from "@/components/Logo";
import { saveAdminToken } from "@/lib/local";

const MODES: { key: BillMode; label: string; hint: string }[] = [
  { key: "equal", label: "Bagi rata", hint: "Satu total, dibagi semua" },
  { key: "split", label: "Split bill", hint: "Pilih pesanan masing-masing" },
  { key: "fund", label: "Urunan", hint: "Kumpulkan dana bareng" },
];

export function CreateBillForm() {
  const router = useRouter();
  const [mode, setMode] = useState<BillMode>("equal");
  const [title, setTitle] = useState("");
  const [total, setTotal] = useState("");
  const [target, setTarget] = useState("");
  const [fixed, setFixed] = useState("");
  const [tax, setTax] = useState("");
  const [service, setService] = useState("");
  const [discount, setDiscount] = useState("");
  const [payTo, setPayTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError(null);
    try {
      const response = await fetch("/api/rooms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        title, mode, ...(mode === "equal" ? { total: Number(total) } : {}),
        ...(mode === "fund" ? { target: Number(target), ...(fixed ? { fixedAmount: Number(fixed) } : {}) } : {}),
        ...(mode === "split" ? { tax: Number(tax || 0), service: Number(service || 0), discount: Number(discount || 0) } : {}),
        payTo,
      }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Gagal membuat patungan.");
      saveAdminToken(data.slug, data.adminToken);
      router.push(`/r/${data.slug}?baru=1`);
    } catch (err) { setError(err instanceof Error ? err.message : "Gagal membuat patungan."); setBusy(false); }
  }

  return <form onSubmit={submit} className="flex flex-1 flex-col gap-[18px]">
    <div aria-hidden="true" className="pointer-events-none absolute -top-20 -right-16 size-44 rounded-full bg-cream-deep" />
    <Logo />
    <div className="relative"><h1 className="font-display text-[36px] leading-[1.02] font-extrabold tracking-[-1.2px]">Bayar bareng, jelas bagiannya.</h1><p className="mt-2 text-sm leading-[1.45] text-muted">Buat tagihan, bagikan link, lalu pantau siapa yang sudah bayar.</p></div>
    <fieldset><legend className="pop-label mb-2">Mau patungan apa?</legend><div className="grid grid-cols-3 gap-2">{MODES.map((choice) => <button key={choice.key} type="button" aria-pressed={mode === choice.key} onClick={() => setMode(choice.key)} className={`flex min-h-[108px] flex-col justify-between rounded-[18px] border-[2.5px] border-ink p-2.5 text-left shadow-pop-md active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ${mode === choice.key ? "bg-primary text-on-primary" : "bg-white text-ink"}`}><BagIcon size={23} /><span><strong className="block text-[13px] leading-tight">{choice.label}</strong><small className="mt-1 block text-[10px] leading-tight">{choice.hint}</small></span></button>)}</div></fieldset>
    <div><label htmlFor="bill-title" className="pop-label mb-2 block">Judul patungan</label><input id="bill-title" className="pop-input" maxLength={80} required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Contoh: Sewa lapangan Sabtu" /></div>
    {mode === "equal" && <div><label htmlFor="bill-total" className="pop-label mb-2 block">Total tagihan (Rp)</label><input id="bill-total" className="pop-input" type="number" inputMode="numeric" min="1" required value={total} onChange={(e) => setTotal(e.target.value)} placeholder="150000" /></div>}
    {mode === "fund" && <><div><label htmlFor="bill-target" className="pop-label mb-2 block">Target dana (Rp)</label><input id="bill-target" className="pop-input" type="number" inputMode="numeric" min="1" required value={target} onChange={(e) => setTarget(e.target.value)} placeholder="500000" /></div><div><label htmlFor="bill-fixed" className="pop-label mb-2 block">Nominal per orang (opsional)</label><input id="bill-fixed" className="pop-input" type="number" inputMode="numeric" min="1" value={fixed} onChange={(e) => setFixed(e.target.value)} placeholder="Kosongkan jika bebas" /><p className="mt-1 text-xs text-muted">Kosongkan supaya teman menentukan sendiri nominalnya.</p></div></>}
    {mode === "split" && <div className="pop-card grid grid-cols-3 gap-2 p-3">{[["Pajak", tax, setTax], ["Servis", service, setService], ["Diskon", discount, setDiscount]].map(([label, value, setter]) => <label key={label as string} className="min-w-0"><span className="pop-label mb-1 block text-[10px]">{label as string} (Rp)</span><input className="pop-input w-full px-2" type="number" inputMode="numeric" min="0" value={value as string} onChange={(e) => (setter as (value: string) => void)(e.target.value)} placeholder="0" /></label>)}<p className="col-span-3 text-xs text-muted">Biaya dan diskon dibagi sesuai porsi pesanan.</p></div>}
    <div><label htmlFor="bill-payto" className="pop-label mb-2 block">Rekening / e-wallet penerima (opsional)</label><textarea id="bill-payto" className="pop-input min-h-20" maxLength={160} value={payTo} onChange={(e) => setPayTo(e.target.value)} placeholder="Contoh: BCA 123456789 a.n. Rani" /><p className="mt-1 text-xs text-muted">Siapa pun yang punya link bisa melihat info ini.</p></div>
    {error && <p role="alert" className="rounded-xl border-2 border-ink bg-coral/25 px-3 py-2 text-sm font-semibold">{error}</p>}
    <button disabled={busy} className="pop-btn mt-auto h-[56px] shrink-0 bg-primary text-[16px] text-on-primary">{busy ? "Membuat…" : "Buat patungan & bagikan link"}<ArrowRight size={19} /></button>
    <p className="flex items-center justify-center gap-2 text-center text-xs text-muted"><UsersIcon size={16} />Kami mencatat tagihan, pembayaran tetap lewat rekeningmu.</p>
  </form>;
}
