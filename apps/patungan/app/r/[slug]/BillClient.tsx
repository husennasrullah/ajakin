"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BILL_CLAIM, BILL_ITEM, BILL_MEMBER, BILL_PAYMENT, formatRupiah, type BillConfig, type BillFinal, type RoomSnapshot } from "@bareng/core";
import { ArrowRight, Check, CopyIcon, Cross, ShareIcon, ShareSheet, UsersIcon } from "@bareng/ui";
import { Logo } from "@/components/Logo";
import { loadAdminToken, loadLastName, loadMe, saveAdminToken, saveMe, type Me } from "@/lib/local";

const POLL_MS = 5000;
async function send(url: string, body: unknown, method = "POST") {
  const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Gagal menyimpan. Coba lagi.");
  return data;
}

export function BillClient({ initial }: { initial: RoomSnapshot }) {
  const slug = initial.room.slug;
  const [snap, setSnap] = useState(initial);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [itemName, setItemName] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  const [share, setShare] = useState<{ open: boolean; isNew: boolean }>({ open: false, isNew: false });

  const { room, entries } = snap;
  const config = room.config as unknown as BillConfig;
  const final = room.final as BillFinal | null;
  const members = useMemo(() => entries.filter((entry) => entry.kind === BILL_MEMBER), [entries]);
  const items = useMemo(() => entries.filter((entry) => entry.kind === BILL_ITEM), [entries]);
  const claims = useMemo(() => entries.filter((entry) => entry.kind === BILL_CLAIM), [entries]);
  const payments = useMemo(() => entries.filter((entry) => entry.kind === BILL_PAYMENT), [entries]);
  const payment = (id: string) => payments.find((entry) => entry.participantId === id)?.payload.status as string | undefined ?? "pending";
  const link = `${origin}/r/${slug}`;
  const myLink = me ? `${link}#me=${encodeURIComponent(me.participantToken)}` : "";
  const modeLabel = config.mode === "equal" ? "Bagi rata" : config.mode === "split" ? "Split bill" : "Urunan";
  const outstanding = final ? members.filter((entry) => payment(entry.participantId) !== "received") : [];
  const receivedTotal = final ? members.reduce((sum, entry) => sum + (payment(entry.participantId) === "received" ? (final.amounts[entry.participantId] ?? 0) : 0), 0) : 0;
  const remindText = outstanding.map((entry) => `${String(entry.payload.name)}: ${formatRupiah(final?.amounts[entry.participantId] ?? 0)}`).join("\n");
  const shareMessage = final
    ? `Tagihan "${room.title}" sudah siap. Cek bagianmu di ${link}`
    : `Gabung patungan "${room.title}" di ${link}`;

  const refresh = useCallback(async () => {
    try { const response = await fetch(`/api/rooms/${slug}`, { cache: "no-store" }); if (response.ok) setSnap(await response.json()); }
    catch { /* Keep the last known room while offline. */ }
  }, [slug]);

  useEffect(() => {
    setOrigin(window.location.origin);
    const params = new URLSearchParams(window.location.search);
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const urlAdmin = fragment.get("admin") ?? params.get("admin");
    const urlMe = fragment.get("me") ?? params.get("me");
    if (urlAdmin) saveAdminToken(slug, urlAdmin);
    if (urlAdmin || urlMe || params.has("baru")) window.history.replaceState(null, "", `/r/${slug}`);
    if (params.get("baru") === "1") setShare({ open: true, isNew: true });
    const savedAdmin = urlAdmin ?? loadAdminToken(slug);
    if (savedAdmin) send(`/api/rooms/${slug}/admin`, { adminToken: savedAdmin }).then((data: { admin: boolean }) => { if (data.admin) setAdminToken(savedAdmin); }).catch(() => {});
    const savedMe = loadMe(slug);
    const token = urlMe ?? savedMe?.participantToken;
    if (token) send(`/api/rooms/${slug}/me`, { participantToken: token }).then((data: { participantId: string; name: string }) => {
      const identity = { participantId: data.participantId, participantToken: token, name: data.name };
      saveMe(slug, identity); setMe(identity); setName(data.name);
    }).catch(() => { if (savedMe) setMe(savedMe); });
    else setName(loadLastName());
  }, [slug]);

  useEffect(() => {
    const tick = () => { if (!document.hidden) void refresh(); };
    const timer = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", tick); };
  }, [refresh]);

  async function action(run: () => Promise<void>) {
    setBusy(true); setError(null);
    try { await run(); await refresh(); }
    catch (err) { setError(err instanceof Error ? err.message : "Gagal menyimpan. Coba lagi."); }
    finally { setBusy(false); }
  }

  async function join(event: React.FormEvent) {
    event.preventDefault();
    await action(async () => {
      const data = await send(`/api/rooms/${slug}/members`, { name, participantToken: me?.participantToken, ...(config.mode === "fund" && !config.fixedAmount ? { amount: Number(amount) } : {}) });
      const identity = { participantId: data.participantId, participantToken: data.participantToken, name: name.trim() };
      saveMe(slug, identity); setMe(identity);
    });
  }

  async function addItem(event: React.FormEvent) {
    event.preventDefault();
    await action(async () => { await send(`/api/rooms/${slug}/items`, { adminToken, name: itemName, price: Number(itemPrice) }); setItemName(""); setItemPrice(""); });
  }

  async function copy(value: string) {
    try { await navigator.clipboard.writeText(value); setCopied(true); window.setTimeout(() => setCopied(false), 1500); }
    catch { /* The value remains selectable. */ }
  }

  return <main className="flex flex-1 flex-col gap-4">
    <div className="relative flex items-center justify-between"><Logo /><button type="button" onClick={() => setShare({ open: true, isNew: false })} aria-label="Bagikan patungan" className="pop-btn size-11 rounded-[14px] bg-white shadow-pop-sm"><ShareIcon size={20} /></button></div>
    <section className="pop-card overflow-hidden bg-primary px-[18px] py-4 text-on-primary"><span className="mb-2 inline-block -rotate-2 rounded-full bg-accent px-2.5 py-1 text-[11px] font-extrabold text-ink uppercase">{modeLabel}</span><h1 className="break-words font-display text-[30px] leading-[1.04] font-extrabold tracking-[-1px]">{room.title}</h1><p className="mt-2 text-sm font-semibold">{members.length} orang ikut · {final ? "tagihan terkunci" : "menunggu tagihan"}</p></section>

    {config.payTo && <section className="pop-card p-4"><h2 className="pop-label">Kirim pembayaran ke</h2><p className="mt-2 whitespace-pre-wrap break-all text-sm font-bold">{config.payTo}</p><button type="button" onClick={() => void copy(config.payTo!)} className="pop-btn mt-3 h-11 w-full bg-white text-sm">{copied ? <Check size={17} /> : <CopyIcon size={17} />}{copied ? "Tersalin" : "Salin info rekening"}</button></section>}

    {final && <section className="pop-card bg-accent p-5"><p className="pop-label">{config.mode === "fund" ? "Total komitmen" : "Total tagihan"}</p><strong className="mt-1 block font-display text-[38px] leading-none font-extrabold">{formatRupiah(final.total)}</strong>{config.mode === "fund" && <><p className="mt-2 text-sm font-semibold">Diterima {formatRupiah(receivedTotal)} dari target {formatRupiah(config.target!)}</p><div className="mt-2 h-3 overflow-hidden rounded-full border-2 border-ink bg-white"><div className="h-full bg-primary" style={{ width: `${Math.min(100, receivedTotal / config.target! * 100)}%` }} /></div></>}</section>}

    {!final && config.mode === "equal" && <section className="pop-card p-4 text-sm"><strong>Total {formatRupiah(config.total!)}</strong><p className="mt-1 text-muted">Bagian tiap orang dihitung setelah tagihan dikunci.</p></section>}
    {!final && config.mode === "fund" && <section className="pop-card p-4 text-sm"><strong>Target {formatRupiah(config.target!)}</strong><p className="mt-1 text-muted">{config.fixedAmount ? `Nominal per orang ${formatRupiah(config.fixedAmount)}.` : "Tiap orang bebas menentukan nominalnya."}</p></section>}

    {room.status === "open" && !me && <form onSubmit={join} className="pop-card flex flex-col gap-3 p-4"><h2 className="font-display text-[21px] font-extrabold">Ikut patungan</h2><div><label htmlFor="join-name" className="pop-label mb-1 block">Namamu</label><input id="join-name" className="pop-input" maxLength={40} required value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama panggilan" /></div>{config.mode === "fund" && !config.fixedAmount && <div><label htmlFor="join-amount" className="pop-label mb-1 block">Nominalmu (Rp)</label><input id="join-amount" className="pop-input" type="number" min="1" inputMode="numeric" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="50000" /></div>}<button disabled={busy} className="pop-btn h-12 bg-primary text-on-primary">{busy ? "Menyimpan…" : "Ikut patungan"}<ArrowRight size={18} /></button></form>}

    {me && <section className="pop-card p-4"><p className="text-sm font-semibold">Kamu ikut sebagai <strong>{me.name}</strong>.</p><p className="mt-1 text-xs text-muted">Simpan link pribadi agar tetap dikenali saat pindah perangkat.</p><p className="mt-2 break-all rounded-xl border-2 border-ink bg-ground px-3 py-2 text-xs select-all">{myLink}</p><button type="button" onClick={() => void copy(myLink)} className="pop-btn mt-2 h-11 w-full bg-white text-sm"><CopyIcon size={16} />Salin link pribadi</button></section>}

    {config.mode === "split" && <section className="pop-card p-4"><h2 className="font-display text-[21px] font-extrabold">Pesanan</h2>{!items.length && <p className="mt-2 text-sm text-muted">Belum ada pesanan. Admin bisa menambahnya di bawah.</p>}<ul className="mt-2 divide-y divide-ink/15">{items.map((item) => { const chosen = claims.some((entry) => entry.participantId === me?.participantId && entry.payload.itemId === item.key); const count = claims.filter((entry) => entry.payload.itemId === item.key).length; return <li key={item.key} className="flex min-w-0 items-center gap-2 py-2.5"><div className="min-w-0 flex-1"><strong className="block break-words text-sm">{String(item.payload.name)}</strong><span className="text-xs text-muted">{formatRupiah(Number(item.payload.price))} · {count} memilih</span></div>{me && !final && <button type="button" aria-pressed={chosen} aria-label={`${chosen ? "Batalkan" : "Pilih"} ${String(item.payload.name)}`} disabled={busy} onClick={() => void action(async () => { await send(`/api/rooms/${slug}/claims`, { participantToken: me.participantToken, itemId: item.key, claimed: !chosen }); })} className={`flex size-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink ${chosen ? "bg-accent" : "bg-white"}`}><Check size={19} /></button>}{adminToken && !final && <button type="button" aria-label={`Hapus ${String(item.payload.name)}`} disabled={busy} onClick={() => void action(async () => { await send(`/api/rooms/${slug}/items/${item.key}`, { adminToken }, "DELETE"); })} className="flex size-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-white"><Cross size={17} /></button>}</li>; })}</ul>{adminToken && !final && <form onSubmit={addItem} className="mt-3 flex flex-col gap-2 border-t border-ink/15 pt-3"><label htmlFor="item-name" className="pop-label">Tambah pesanan</label><input id="item-name" className="pop-input" maxLength={80} required value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="Contoh: Nasi goreng" /><div className="flex gap-2"><input aria-label="Harga pesanan dalam rupiah" className="pop-input min-w-0 flex-1" type="number" min="1" inputMode="numeric" required value={itemPrice} onChange={(e) => setItemPrice(e.target.value)} placeholder="Harga (Rp)" /><button disabled={busy} className="pop-btn h-12 bg-accent px-4">Tambah</button></div></form>}{!final && <p className="mt-3 text-xs text-muted">Pilih pesananmu. Satu pesanan boleh dipilih beberapa orang.</p>}</section>}

    <section className="pop-card p-4"><h2 className="flex items-center gap-2 font-display text-[21px] font-extrabold"><UsersIcon size={21} />Yang ikut <span className="ml-auto font-sans text-sm text-muted">{members.length}</span></h2>{!members.length && <p className="mt-2 text-sm text-muted">Belum ada yang ikut. Bagikan link ke temanmu!</p>}<ul className="mt-2 divide-y divide-ink/15">{members.map((entry) => { const id = entry.participantId; const status = payment(id); const due = final?.amounts[id]; return <li key={id} className="flex flex-wrap items-center justify-between gap-2 py-3"><div className="min-w-0 flex-1"><strong className="block break-words text-sm">{String(entry.payload.name)}</strong><span className="text-xs text-muted">{due !== undefined ? formatRupiah(due) : config.mode === "fund" ? formatRupiah(config.fixedAmount ?? Number(entry.payload.amount)) : "Menunggu tagihan"}</span></div>{final && <span className={`rounded-full px-2 py-1 text-[11px] font-bold ${status === "received" ? "bg-mint text-ink" : status === "transferred" ? "bg-accent text-ink" : "bg-ground-deep text-muted"}`}>{status === "received" ? "Diterima" : status === "transferred" ? "Sudah transfer" : "Belum bayar"}</span>}{final && me?.participantId === id && status !== "received" && <button type="button" disabled={busy} onClick={() => void action(async () => { await send(`/api/rooms/${slug}/payments`, { participantToken: me.participantToken, status: status === "transferred" ? "pending" : "transferred" }); })} className="pop-btn h-11 w-full bg-primary text-sm text-on-primary">{busy ? "Menyimpan…" : status === "transferred" ? "Batalkan tanda transfer" : "Tandai sudah transfer"}</button>}{final && adminToken && status === "transferred" && <button type="button" disabled={busy} onClick={() => void action(async () => { await send(`/api/rooms/${slug}/payments`, { adminToken, participantId: id, status: "received" }); })} className="pop-btn h-11 w-full bg-accent text-sm">{busy ? "Menyimpan…" : "Tandai sudah diterima"}</button>}</li>; })}</ul></section>

    {error && <p role="alert" className="rounded-xl border-2 border-ink bg-coral/25 px-3 py-2 text-sm font-semibold">{error}</p>}
    {adminToken && !final && <button type="button" disabled={busy || !members.length} onClick={() => void action(async () => { await send(`/api/rooms/${slug}/lock`, { adminToken }); })} className="pop-btn mt-auto h-[56px] bg-primary text-base text-on-primary">{busy ? "Mengunci…" : "Kunci tagihan"}</button>}
    {adminToken && final && outstanding.length > 0 && <a href={`https://wa.me/?text=${encodeURIComponent(`Pengingat patungan "${room.title}":\n${remindText}\n${link}`)}`} target="_blank" rel="noopener noreferrer" className="pop-btn h-12 bg-mint text-sm">Colek yang belum lunas via WA</a>}
    <ShareSheet open={share.open} onClose={() => setShare({ open: false, isNew: false })} title={room.title} link={link} adminLink={adminToken ? `${link}#admin=${encodeURIComponent(adminToken)}` : null} isNew={share.isNew} message={shareMessage} readyLabel="Patungan siap!" linkLabel="link patungan" adminNote="Simpan link ini untuk mengatur pesanan, mengunci tagihan, dan menandai pembayaran diterima." />
  </main>;
}
