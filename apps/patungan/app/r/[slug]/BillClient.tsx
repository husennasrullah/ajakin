"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  billBreakdown, billItems, billMembers, billPaymentStatus, formatPercent, formatRupiah,
  type BillConfig, type BillFinal, type BillMember, type RoomSnapshot,
} from "@bareng/core";
import { ArrowRight, Check, CopyIcon, Cross, LoadingNotice, ShareIcon, ShareSheet, UsersIcon } from "@bareng/ui";
import { Logo } from "@/components/Logo";
import { MODE_COPY } from "@/lib/copy";
import { loadAdminToken, loadLastName, loadMe, saveAdminToken, saveMe, type Me } from "@/lib/local";

const POLL_MS = 5000;

async function send(url: string, body: unknown, method = "POST") {
  const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Gagal menyimpan. Coba lagi.");
  return data;
}

function toNumber(value: string): number {
  return Number(value.replace(",", "."));
}

const STATUS_LABEL = { pending: "Belum bayar", transferred: "Sudah transfer", received: "Lunas" } as const;

export function BillClient({ initial }: { initial: RoomSnapshot }) {
  const slug = initial.room.slug;
  const [snap, setSnap] = useState(initial);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [itemName, setItemName] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [itemQty, setItemQty] = useState("1");
  const [personName, setPersonName] = useState("");
  const [personAmount, setPersonAmount] = useState("");
  const [pickFor, setPickFor] = useState<string | null>(null);
  const [draft, setDraft] = useState({ total: "", target: "", taxPercent: "", servicePercent: "", discount: "", payTo: "" });
  const [confirmReopen, setConfirmReopen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  const [share, setShare] = useState<{ open: boolean; isNew: boolean }>({ open: false, isNew: false });

  const { room, entries } = snap;
  const config = room.config as unknown as BillConfig;
  const copy = MODE_COPY[config.mode];
  const final = room.final as BillFinal | null;
  const isOpen = room.status === "open" && !final;
  const members = useMemo(() => billMembers(entries), [entries]);
  const items = useMemo(() => billItems(entries), [entries]);
  const breakdown = useMemo(() => billBreakdown(config, entries), [config, entries]);
  const myMember = me ? members.find((member) => member.participantId === me.participantId) : undefined;
  const iAmPayer = !!myMember?.payer;
  const nameOf = (id: string) => members.find((member) => member.participantId === id)?.name ?? "?";
  const shareOf = (id: string) => (final ? final.amounts[id] : breakdown.amounts[id]) ?? 0;
  // Nobody owes anything on a zero share, so it never shows as unpaid.
  const statusOf = (member: BillMember) => (final && shareOf(member.participantId) === 0 ? "received" : billPaymentStatus(entries, member));
  const owes = (member: BillMember) => !member.payer && shareOf(member.participantId) > 0;
  // Whose orders the check buttons toggle: the admin may pick for anyone, a member only for themselves.
  const actorId = adminToken ? (pickFor && members.some((m) => m.participantId === pickFor) ? pickFor : myMember?.participantId ?? members[0]?.participantId) : myMember?.participantId;
  const outstanding = final ? members.filter((member) => statusOf(member) !== "received") : [];
  const receivedTotal = final ? members.reduce((sum, member) => sum + (statusOf(member) === "received" ? shareOf(member.participantId) : 0), 0) : 0;
  const link = `${origin}/r/${slug}`;
  const myLink = me && !iAmPayer ? `${link}#me=${encodeURIComponent(me.participantToken)}` : "";
  const shareMessage = final ? copy.done(room.title, link) : copy.invite(room.title, link);
  const remindText = outstanding.map((member) => `${member.name}: ${formatRupiah(shareOf(member.participantId))}`).join("\n");
  const feeLine = config.mode === "split"
    ? [
      config.servicePercent !== undefined || config.taxPercent !== undefined
        ? `Servis ${formatPercent(config.servicePercent ?? 0)} · Pajak ${formatPercent(config.taxPercent ?? 0)}`
        : `Servis ${formatRupiah(config.service ?? 0)} · Pajak ${formatRupiah(config.tax ?? 0)}`,
      `Diskon ${formatRupiah(config.discount ?? 0)}`,
    ].join(" · ")
    : "";

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/rooms/${slug}`, { cache: "no-store" });
      if (response.ok) setSnap(await response.json());
    } catch {
      // Keep the last known room while offline.
    }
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
    if (savedAdmin) {
      send(`/api/rooms/${slug}/admin`, { adminToken: savedAdmin })
        .then((data: { admin: boolean }) => { if (data.admin) setAdminToken(savedAdmin); })
        .catch(() => {});
    }
    const savedMe = loadMe(slug);
    // The organizer's identity is the admin token, so an admin link also restores "me".
    const token = urlMe ?? savedMe?.participantToken ?? savedAdmin;
    if (token) {
      send(`/api/rooms/${slug}/me`, { participantToken: token })
        .then((data: { participantId: string; name: string }) => {
          const identity = { participantId: data.participantId, participantToken: token, name: data.name };
          saveMe(slug, identity);
          setMe(identity);
          setName(data.name);
        })
        .catch(() => { if (savedMe) setMe(savedMe); else setName(loadLastName()); });
    } else {
      setName(loadLastName());
    }
  }, [slug]);

  useEffect(() => {
    const tick = () => { if (!document.hidden) void refresh(); };
    const timer = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", tick); };
  }, [refresh]);

  // Fill the settings form from the room whenever it changes and the admin isn't mid-edit.
  const configKey = JSON.stringify(config);
  useEffect(() => {
    setDraft({
      total: config.total ? String(config.total) : "",
      target: config.target ? String(config.target) : "",
      taxPercent: config.taxPercent ? String(config.taxPercent) : "",
      servicePercent: config.servicePercent ? String(config.servicePercent) : "",
      discount: config.discount ? String(config.discount) : "",
      payTo: config.payTo ?? "",
    });
    // configKey captures every field used above; `config` itself is a new object on every poll.
  }, [configKey]);

  async function action(run: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await run();
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function join(event: React.FormEvent) {
    event.preventDefault();
    const pledge = config.mode === "fund" && !config.fixedAmount ? { amount: Number(amount) } : {};
    await action(async () => {
      if (adminToken) {
        const data = await send(`/api/rooms/${slug}/members`, { adminToken, self: true, name, ...pledge });
        const identity = { participantId: data.participantId, participantToken: adminToken, name: name.trim() };
        saveMe(slug, identity);
        setMe(identity);
        return;
      }
      const data = await send(`/api/rooms/${slug}/members`, { name, participantToken: me?.participantToken, ...pledge });
      const identity = { participantId: data.participantId, participantToken: data.participantToken, name: name.trim() };
      saveMe(slug, identity);
      setMe(identity);
    });
  }

  async function addPerson(event: React.FormEvent) {
    event.preventDefault();
    await action(async () => {
      await send(`/api/rooms/${slug}/members`, { adminToken, name: personName, ...(config.mode === "fund" && !config.fixedAmount ? { amount: Number(personAmount) } : {}) });
      setPersonName("");
      setPersonAmount("");
    });
  }

  async function addItem(event: React.FormEvent) {
    event.preventDefault();
    await action(async () => {
      const auth = adminToken ? { adminToken } : { participantToken: me?.participantToken };
      await send(`/api/rooms/${slug}/items`, { ...auth, name: itemName, price: Number(itemPrice), qty: Number(itemQty || 1) });
      setItemName("");
      setItemPrice("");
      setItemQty("1");
    });
  }

  async function toggleClaim(itemId: string, claimed: boolean) {
    if (!actorId) return;
    await action(async () => {
      const forSomeoneElse = !!adminToken && actorId !== myMember?.participantId;
      await send(`/api/rooms/${slug}/claims`, forSomeoneElse
        ? { adminToken, itemId, claimed, forParticipantId: actorId }
        : { participantToken: me?.participantToken, itemId, claimed });
    });
  }

  async function saveSettings(event: React.FormEvent) {
    event.preventDefault();
    await action(async () => {
      await send(`/api/rooms/${slug}/settings`, {
        adminToken,
        payTo: draft.payTo,
        ...(config.mode === "equal" ? { total: Number(draft.total) } : {}),
        ...(config.mode === "fund" ? { target: Number(draft.target) } : {}),
        ...(config.mode === "split" ? {
          taxPercent: toNumber(draft.taxPercent || "0"),
          servicePercent: toNumber(draft.servicePercent || "0"),
          discount: Number(draft.discount || 0),
        } : {}),
      });
    });
  }

  async function copyText(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // The value remains selectable.
    }
  }

  const statusLine = `${members.length} orang ikut · ${final ? copy.lockedStatus : copy.openStatus}`;

  return (
    <main className="flex flex-1 flex-col gap-4">
      <LoadingNotice active={busy} />
      <div className="relative flex items-center justify-between">
        <Logo />
        <button type="button" onClick={() => setShare({ open: true, isNew: false })} aria-label="Bagikan link" className="pop-btn size-11 rounded-[14px] bg-white shadow-pop-sm"><ShareIcon size={20} /></button>
      </div>

      <section className="pop-card overflow-hidden bg-primary px-[18px] py-4 text-on-primary">
        <span className="mb-2 inline-block -rotate-2 rounded-full bg-ink px-2.5 py-1 text-[11px] font-extrabold text-primary uppercase">{copy.label}</span>
        <h1 className="break-words font-display text-[30px] leading-[1.04] font-extrabold tracking-[-1px]">{room.title}</h1>
        <p className="mt-2 text-sm font-semibold">{statusLine}</p>
      </section>

      {config.payTo && (
        <section className="pop-card p-4">
          <h2 className="pop-label">Kirim pembayaran ke</h2>
          <p className="mt-2 whitespace-pre-wrap break-all text-sm font-bold">{config.payTo}</p>
          <button type="button" onClick={() => void copyText(config.payTo!)} className="pop-btn mt-3 h-11 w-full bg-white text-sm">{copied ? <Check size={17} /> : <CopyIcon size={17} />}{copied ? "Tersalin" : "Salin info rekening"}</button>
        </section>
      )}

      <section className="pop-card bg-accent p-5">
        {myMember ? (
          <>
            <p className="pop-label text-ink">{final ? "Bagianmu" : "Bagianmu sementara"}</p>
            <strong className="mt-1 block font-display text-[38px] leading-none font-extrabold">{formatRupiah(shareOf(myMember.participantId))}</strong>
            <p className="mt-2 text-sm font-semibold">
              {iAmPayer ? "Kamu penalang, jadi tidak perlu transfer." : final ? `Status: ${STATUS_LABEL[statusOf(myMember)]}` : "Bisa berubah sampai tagihan dikunci."}
            </p>
            <p className="mt-1 text-sm">{config.mode === "fund" ? "Total komitmen" : "Total"} {formatRupiah(final?.total ?? breakdown.total)}</p>
          </>
        ) : (
          <>
            <p className="pop-label text-ink">{config.mode === "fund" ? "Total komitmen" : final ? "Total tagihan" : "Total sementara"}</p>
            <strong className="mt-1 block font-display text-[38px] leading-none font-extrabold">{formatRupiah(final?.total ?? (config.mode === "equal" ? config.total ?? 0 : breakdown.total))}</strong>
            {config.mode === "equal" && !final && <p className="mt-2 text-sm font-semibold">Dibagi rata ke semua yang ikut.</p>}
          </>
        )}
        {config.mode === "fund" && config.target && (
          <>
            <p className="mt-3 text-sm font-semibold">{final ? `Diterima ${formatRupiah(receivedTotal)}` : `Terkumpul janji ${formatRupiah(breakdown.total)}`} dari target {formatRupiah(config.target)}</p>
            <div className="mt-2 h-3 overflow-hidden rounded-full border-2 border-ink bg-white"><div className="h-full bg-primary" style={{ width: `${Math.min(100, (final ? receivedTotal : breakdown.total) / config.target * 100)}%` }} /></div>
          </>
        )}
        {config.mode === "split" && breakdown.subtotal > 0 && (
          <p className="mt-2 text-xs">Pesanan {formatRupiah(breakdown.subtotal)}{breakdown.discount ? ` − diskon ${formatRupiah(breakdown.discount)}` : ""}{breakdown.service ? ` + servis ${formatRupiah(breakdown.service)}` : ""}{breakdown.tax ? ` + pajak ${formatRupiah(breakdown.tax)}` : ""}</p>
        )}
      </section>

      {isOpen && !myMember && (
        <form onSubmit={join} className="pop-card flex flex-col gap-3 p-4">
          <h2 className="font-display text-[21px] font-extrabold">{adminToken ? config.mode === "fund" ? "Ikut urun juga?" : "Ikut sebagai penalang" : copy.joinButton}</h2>
          {adminToken && config.mode !== "fund" && <p className="-mt-1 text-sm text-muted">Bagianmu ikut dihitung, tapi kamu tidak perlu transfer ke dirimu sendiri.</p>}
          <div><label htmlFor="join-name" className="pop-label mb-1 block">Namamu</label><input id="join-name" className="pop-input" maxLength={40} required value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama panggilan" /></div>
          {config.mode === "fund" && !config.fixedAmount && <div><label htmlFor="join-amount" className="pop-label mb-1 block">Nominalmu (Rp)</label><input id="join-amount" className="pop-input" type="number" min="1" inputMode="numeric" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="50000" /></div>}
          <button disabled={busy} className="pop-btn h-12 bg-primary text-on-primary">{busy ? "Menyimpan…" : adminToken ? "Ikut" : copy.joinButton}<ArrowRight size={18} /></button>
        </form>
      )}

      {myMember && !iAmPayer && (
        <section className="pop-card p-4">
          <p className="text-sm font-semibold">Kamu ikut sebagai <strong>{myMember.name}</strong>.</p>
          <p className="mt-1 text-xs text-muted">Simpan link pribadi agar tetap dikenali saat pindah perangkat.</p>
          <p className="mt-2 break-all rounded-xl border-2 border-ink bg-ground px-3 py-2 text-xs select-all">{myLink}</p>
          <button type="button" onClick={() => void copyText(myLink)} className="pop-btn mt-2 h-11 w-full bg-white text-sm"><CopyIcon size={16} />Salin link pribadi</button>
        </section>
      )}

      {config.mode === "split" && (
        <section className="pop-card p-4">
          <h2 className="font-display text-[21px] font-extrabold">Pesanan</h2>
          {adminToken && isOpen && members.length > 0 && (
            <div className="mt-2">
              <label htmlFor="pick-for" className="pop-label mb-1 block">Centang untuk</label>
              <select id="pick-for" className="pop-input" value={actorId ?? ""} onChange={(e) => setPickFor(e.target.value)}>
                {members.map((member) => <option key={member.participantId} value={member.participantId}>{member.name}{member.participantId === myMember?.participantId ? " (kamu)" : ""}</option>)}
              </select>
            </div>
          )}
          {!items.length && (
            <p className="mt-2 text-sm text-muted">
              {adminToken ? "Belum ada pesanan. Tambahkan dari struk di bawah." : myMember ? "Belum ada pesanan. Tambahkan pesananmu di bawah." : "Belum ada pesanan."}
            </p>
          )}
          <ul className="mt-2 divide-y divide-ink/15">
            {items.map((item) => {
              const chosen = !!actorId && item.claimerIds.includes(actorId);
              const canRemove = isOpen && (!!adminToken || item.ownerId === myMember?.participantId);
              return (
                <li key={item.id} className="flex min-w-0 items-center gap-2 py-2.5">
                  <div className="min-w-0 flex-1">
                    <strong className="block break-words text-sm">{item.name}{item.qty > 1 && <span className="font-normal text-muted"> ×{item.qty}</span>}</strong>
                    <span className="block text-xs text-muted">{formatRupiah(item.total)}{item.qty > 1 ? ` (${formatRupiah(item.price)}/porsi)` : ""}</span>
                    <span className="block break-words text-xs font-semibold">{item.claimerIds.length ? `Dipilih ${item.claimerIds.map(nameOf).join(", ")}` : "Belum dipilih siapa pun"}</span>
                  </div>
                  {isOpen && actorId && (
                    <button type="button" aria-pressed={chosen} aria-label={`${chosen ? "Batalkan" : "Pilih"} ${item.name} untuk ${nameOf(actorId)}`} disabled={busy} onClick={() => void toggleClaim(item.id, !chosen)} className={`flex size-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink active:scale-95 ${chosen ? "bg-primary" : "bg-white text-faint"}`}><Check size={19} /></button>
                  )}
                  {canRemove && (
                    <button type="button" aria-label={`Hapus ${item.name}`} disabled={busy} onClick={() => void action(async () => { await send(`/api/rooms/${slug}/items/${item.id}`, adminToken ? { adminToken } : { participantToken: me?.participantToken }, "DELETE"); })} className="flex size-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-white"><Cross size={17} /></button>
                  )}
                </li>
              );
            })}
          </ul>
          {isOpen && (adminToken || myMember) && (
            <form onSubmit={addItem} className="mt-3 flex flex-col gap-2 border-t border-ink/15 pt-3">
              <label htmlFor="item-name" className="pop-label">{adminToken ? "Tambah pesanan dari struk" : "Tambah pesananmu"}</label>
              <input id="item-name" className="pop-input" maxLength={80} required value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="Contoh: Es teh" />
              <div className="flex gap-2">
                <input aria-label="Harga per porsi dalam rupiah" className="pop-input min-w-0 flex-1" type="number" min="1" inputMode="numeric" required value={itemPrice} onChange={(e) => setItemPrice(e.target.value)} placeholder="Harga/porsi" />
                <input aria-label="Jumlah porsi" className="pop-input w-[72px] px-2 text-center" type="number" min="1" max="99" inputMode="numeric" value={itemQty} onChange={(e) => setItemQty(e.target.value)} />
                <button disabled={busy} className="pop-btn h-[50px] bg-primary px-4 text-on-primary">Tambah</button>
              </div>
              <p className="text-xs text-muted">{adminToken ? "Kotak kecil = jumlah porsi." : "Pesanan yang kamu tambah langsung tercentang untukmu. Kotak kecil = jumlah porsi."}</p>
            </form>
          )}
          <p className="mt-3 text-xs text-muted">Satu pesanan boleh dipilih beberapa orang, harganya dibagi rata. {feeLine}.</p>
        </section>
      )}

      <section className="pop-card p-4">
        <h2 className="flex items-center gap-2 font-display text-[21px] font-extrabold"><UsersIcon size={21} />Yang ikut <span className="ml-auto font-sans text-sm text-muted">{members.length}</span></h2>
        {!members.length && <p className="mt-2 text-sm text-muted">Belum ada yang ikut. Bagikan link ke temanmu!</p>}
        <ul className="mt-2 divide-y divide-ink/15">
          {members.map((member) => {
            const id = member.participantId;
            const status = statusOf(member);
            const mine = id === myMember?.participantId;
            return (
              <li key={id} className="flex flex-wrap items-center gap-2 py-3">
                <div className="min-w-0 flex-1">
                  <strong className="block break-words text-sm">{member.name}{mine && <span className="font-normal text-muted"> (kamu)</span>}</strong>
                  <span className="text-xs text-muted">{isOpen && config.mode !== "fund" ? `Sementara ${formatRupiah(shareOf(id))}` : formatRupiah(shareOf(id))}</span>
                </div>
                {member.payer
                  ? <span className="rounded-full border-2 border-ink bg-primary px-2 py-0.5 text-[11px] font-bold text-on-primary">Penalang</span>
                  : final && !owes(member) ? <span className="rounded-full border-2 border-ink bg-white px-2 py-0.5 text-[11px] font-bold">Tidak ada tagihan</span>
                  : final && <span className={`rounded-full border-2 border-ink px-2 py-0.5 text-[11px] font-bold ${status === "received" ? "bg-mint" : status === "transferred" ? "bg-accent" : "bg-white"}`}>{STATUS_LABEL[status]}</span>}
                {isOpen && adminToken && !member.payer && (
                  <button type="button" aria-label={`Hapus ${member.name}`} disabled={busy} onClick={() => void action(async () => { await send(`/api/rooms/${slug}/members/${id}`, { adminToken }, "DELETE"); })} className="flex size-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-white"><Cross size={17} /></button>
                )}
                {final && mine && owes(member) && status !== "received" && (
                  <button type="button" disabled={busy} onClick={() => void action(async () => { await send(`/api/rooms/${slug}/payments`, { participantToken: me?.participantToken, status: status === "transferred" ? "pending" : "transferred" }); })} className="pop-btn h-11 w-full bg-primary text-sm text-on-primary">{status === "transferred" ? "Batalkan tanda transfer" : "Tandai sudah transfer"}</button>
                )}
                {final && adminToken && owes(member) && (
                  <button type="button" disabled={busy} onClick={() => void action(async () => { await send(`/api/rooms/${slug}/payments`, { adminToken, participantId: id, status: status === "received" ? "pending" : "received" }); })} className={`pop-btn h-11 w-full text-sm ${status === "received" ? "bg-white" : "bg-mint"}`}>{status === "received" ? "Batalkan lunas" : status === "transferred" ? "Uang sudah masuk, tandai lunas" : "Tandai lunas (tunai)"}</button>
                )}
              </li>
            );
          })}
        </ul>
        {isOpen && adminToken && (
          <form onSubmit={addPerson} className="mt-3 flex flex-col gap-2 border-t border-ink/15 pt-3">
            <label htmlFor="person-name" className="pop-label">Tambah orang</label>
            <div className="flex gap-2">
              <input id="person-name" className="pop-input min-w-0 flex-1" maxLength={40} required value={personName} onChange={(e) => setPersonName(e.target.value)} placeholder="Nama teman" />
              {config.mode === "fund" && !config.fixedAmount && <input aria-label="Nominal urunan teman" className="pop-input w-28 px-2" type="number" min="1" inputMode="numeric" required value={personAmount} onChange={(e) => setPersonAmount(e.target.value)} placeholder="Rp" />}
              <button disabled={busy} className="pop-btn h-[50px] bg-white px-4">Tambah</button>
            </div>
            <p className="text-xs text-muted">Untuk teman yang tidak buka link. {config.mode === "split" ? "Centangkan pesanannya lewat \"Centang untuk\"." : ""}</p>
          </form>
        )}
      </section>

      {isOpen && adminToken && (
        <details className="pop-card p-4">
          <summary className="flex min-h-11 cursor-pointer items-center font-display text-[19px] font-extrabold">Atur tagihan</summary>
          <form onSubmit={saveSettings} className="mt-2 flex flex-col gap-3">
            {config.mode === "equal" && <div><label htmlFor="set-total" className="pop-label mb-1 block">Total tagihan (Rp)</label><input id="set-total" className="pop-input" type="number" min="1" inputMode="numeric" required value={draft.total} onChange={(e) => setDraft({ ...draft, total: e.target.value })} /></div>}
            {config.mode === "fund" && <div><label htmlFor="set-target" className="pop-label mb-1 block">Target dana (Rp)</label><input id="set-target" className="pop-input" type="number" min="1" inputMode="numeric" required value={draft.target} onChange={(e) => setDraft({ ...draft, target: e.target.value })} /></div>}
            {config.mode === "split" && (
              <div className="grid grid-cols-3 gap-2">
                <label className="min-w-0"><span className="pop-label mb-1 block text-[11px]">Pajak (%)</span><input className="pop-input w-full px-2" type="number" min="0" max="100" step="0.01" inputMode="decimal" value={draft.taxPercent} onChange={(e) => setDraft({ ...draft, taxPercent: e.target.value })} placeholder="0" /></label>
                <label className="min-w-0"><span className="pop-label mb-1 block text-[11px]">Servis (%)</span><input className="pop-input w-full px-2" type="number" min="0" max="100" step="0.01" inputMode="decimal" value={draft.servicePercent} onChange={(e) => setDraft({ ...draft, servicePercent: e.target.value })} placeholder="0" /></label>
                <label className="min-w-0"><span className="pop-label mb-1 block text-[11px]">Diskon (Rp)</span><input className="pop-input w-full px-2" type="number" min="0" inputMode="numeric" value={draft.discount} onChange={(e) => setDraft({ ...draft, discount: e.target.value })} placeholder="0" /></label>
              </div>
            )}
            <div><label htmlFor="set-payto" className="pop-label mb-1 block">Rekening / e-wallet</label><textarea id="set-payto" className="pop-input min-h-16 py-2.5" maxLength={160} value={draft.payTo} onChange={(e) => setDraft({ ...draft, payTo: e.target.value })} /></div>
            <button disabled={busy} className="pop-btn h-12 bg-white text-sm">{busy ? "Menyimpan…" : "Simpan perubahan"}</button>
          </form>
        </details>
      )}

      {error && <p role="alert" className="rounded-xl border-2 border-ink bg-coral/25 px-3 py-2 text-sm font-semibold">{error}</p>}

      {adminToken && isOpen && config.mode === "split" && breakdown.unclaimed.length > 0 && items.length > 0 && (
        <p className="rounded-xl border-2 border-ink bg-white px-3 py-2 text-sm">Belum dipilih: <strong className="break-words">{breakdown.unclaimed.map((item) => item.name).join(", ")}</strong>. Semua pesanan harus ada yang pilih sebelum dikunci.</p>
      )}
      {adminToken && isOpen && (
        <button type="button" disabled={busy || !members.length || (config.mode === "split" && (!items.length || breakdown.unclaimed.length > 0))} onClick={() => void action(async () => { await send(`/api/rooms/${slug}/lock`, { adminToken }); })} className="pop-btn sticky bottom-4 mt-auto h-[56px] bg-primary text-base text-on-primary">{busy ? "Bentar ya…" : copy.lockButton}</button>
      )}
      {adminToken && final && (
        <div className="mt-auto flex flex-col gap-2.5">
          {outstanding.length > 0 && <a href={`https://wa.me/?text=${encodeURIComponent(`${copy.reminder(room.title)}\n${remindText}\n${link}`)}`} target="_blank" rel="noopener noreferrer" className="pop-btn h-12 bg-mint text-sm">Colek yang belum lunas via WA</a>}
          <button type="button" disabled={busy} onClick={() => { if (!confirmReopen) { setConfirmReopen(true); return; } setConfirmReopen(false); void action(async () => { await send(`/api/rooms/${slug}/reopen`, { adminToken }); }); }} className="pop-btn h-12 bg-white text-sm">{confirmReopen ? "Yakin? Status bayar semua direset" : "Buka lagi untuk diubah"}</button>
        </div>
      )}

      <ShareSheet open={share.open} onClose={() => setShare({ open: false, isNew: false })} title={room.title} link={link} adminLink={adminToken ? `${link}#admin=${encodeURIComponent(adminToken)}` : null} isNew={share.isNew} message={shareMessage} readyLabel={copy.readyLabel} linkLabel={copy.linkLabel} adminNote={copy.adminNote} />
    </main>
  );
}
