"use client";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useState } from "react";
import { ArrowRight, LoadingNotice, UsersIcon } from "@bareng/ui";
import { Logo } from "@/components/Logo";
import { saveAdminToken } from "@/lib/local";

export function CreateSignupForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [quota, setQuota] = useState("10");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [place, setPlace] = useState("");
  const [fee, setFee] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(null);
    try {
      const response = await fetch("/api/rooms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, quota: Number(quota), date, time, place, ...(fee ? { fee: Number(fee) } : {}) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Gagal membuat daftar.");
      saveAdminToken(data.slug, data.adminToken);
      router.push(`/r/${data.slug}?baru=1`);
    } catch (err) { setError(err instanceof Error ? err.message : "Gagal membuat daftar."); setBusy(false); }
  }
  return <form onSubmit={submit} className="flex flex-1 flex-col gap-[18px]">
    <LoadingNotice active={busy} label="Membuat link…" />
    <div aria-hidden="true" className="pointer-events-none absolute -top-20 -right-16 size-44 rounded-full bg-ground-deep" />
    <Logo />
    <div className="relative"><div className="flex items-center gap-1"><h1 className="min-w-0 flex-1 font-display text-[clamp(29px,8vw,36px)] leading-[1.02] font-extrabold tracking-[-1.2px]">Daftar ikut, tanpa list yang ketimpa.</h1><Image src="/mascot.png" alt="" width={112} height={112} priority className="h-24 w-24 shrink-0 object-contain sm:h-28 sm:w-28" /></div><p className="mt-2 text-sm leading-[1.45] text-muted">Bikin daftar, bagikan link, dan lihat siapa yang masuk kuota.</p></div>
    <div><label htmlFor="signup-title" className="pop-label mb-2 block">Kegiatan apa?</label><input id="signup-title" className="pop-input" maxLength={80} required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Contoh: Futsal Sabtu sore" /></div>
    <div><label htmlFor="signup-quota" className="pop-label mb-2 block">Kuota orang</label><input id="signup-quota" className="pop-input" type="number" inputMode="numeric" min="1" max="200" required value={quota} onChange={(e) => setQuota(e.target.value)} /><p className="mt-1 text-xs text-muted">Setelah penuh, pendaftar baru otomatis masuk cadangan.</p></div>
    <div className="pop-card grid grid-cols-2 gap-3 p-4"><span className="pop-label col-span-2">Detail kegiatan (opsional)</span><div><label htmlFor="signup-date" className="mb-1 block text-xs font-semibold">Tanggal</label><input id="signup-date" className="pop-input w-full px-2" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div><div><label htmlFor="signup-time" className="mb-1 block text-xs font-semibold">Jam WIB</label><input id="signup-time" className="pop-input w-full px-2" type="time" value={time} onChange={(e) => setTime(e.target.value)} /></div><div className="col-span-2"><label htmlFor="signup-place" className="mb-1 block text-xs font-semibold">Tempat</label><input id="signup-place" className="pop-input" maxLength={120} value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Contoh: GOR Merdeka" /></div><div className="col-span-2"><label htmlFor="signup-fee" className="mb-1 block text-xs font-semibold">Biaya per orang (Rp)</label><input id="signup-fee" className="pop-input" type="number" inputMode="numeric" min="0" value={fee} onChange={(e) => setFee(e.target.value)} placeholder="Kosongkan kalau gratis" /></div></div>
    {error && <p role="alert" className="rounded-xl border-2 border-ink bg-coral/25 px-3 py-2 text-sm font-semibold">{error}</p>}
    <button disabled={busy} className="pop-btn mt-auto h-[56px] shrink-0 bg-primary text-base text-on-primary">{busy ? "Membuat…" : "Buat daftar & bagikan link"}<ArrowRight size={18} /></button>
    <p className="flex items-center justify-center gap-2 text-center text-xs text-muted"><UsersIcon size={16} />Teman bisa daftar sendiri tanpa akun.</p>
  </form>;
}
