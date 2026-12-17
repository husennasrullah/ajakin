"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { formatDateLong, formatRupiah, formatTime, signupSeats, type RoomSnapshot, type SignupConfig } from "@bareng/core";
import { ArrowRight, Check, CopyIcon, Cross, LoadingNotice, ShareIcon, ShareSheet, UsersIcon } from "@bareng/ui";
import { Logo } from "@/components/Logo";
import { loadAdminToken, loadLastName, loadMe, saveAdminToken, saveMe, type Me } from "@/lib/local";

const POLL_MS = 5000;
async function send(url: string, body: unknown, method = "POST") {
  const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Gagal menyimpan. Coba lagi.");
  return data;
}

export function SignupClient({ initial }: { initial: RoomSnapshot }) {
  const slug = initial.room.slug;
  const [snap, setSnap] = useState(initial);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [name, setName] = useState("");
  const [friendName, setFriendName] = useState("");
  const [quotaInput, setQuotaInput] = useState(String((initial.room.config as unknown as SignupConfig).quota));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState<"list" | "link" | null>(null);
  const [share, setShare] = useState<{ open: boolean; isNew: boolean }>({ open: false, isNew: false });

  const { room } = snap;
  const config = room.config as unknown as SignupConfig;
  const seats = useMemo(() => signupSeats(snap.entries, config.quota), [snap.entries, config.quota]);
  const confirmed = seats.filter((seat) => seat.status === "inti");
  const reserve = seats.filter((seat) => seat.status === "cadangan");
  const ownSeats = seats.filter((seat) => seat.participantId === me?.participantId);
  const hasSelf = ownSeats.some((seat) => seat.payload.self === true);
  const hasFriend = ownSeats.some((seat) => seat.payload.self !== true);
  const link = `${origin}/r/${slug}`;
  const myLink = me ? `${link}#me=${encodeURIComponent(me.participantToken)}` : "";
  const listText = `${room.title}${config.date ? ` · ${formatDateLong(config.date)}` : ""}${config.time ? ` ${formatTime(config.time)}` : ""}\n\nInti (${confirmed.length}/${config.quota}):\n${confirmed.map((seat, i) => `${i + 1}. ${String(seat.payload.name)}`).join("\n") || "Belum ada"}${reserve.length ? `\n\nCadangan (${reserve.length}):\n${reserve.map((seat, i) => `${i + 1}. ${String(seat.payload.name)}`).join("\n")}` : ""}\n\n${link}`;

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
  useEffect(() => { setQuotaInput(String(config.quota)); }, [config.quota]);

  async function action(run: () => Promise<void>) {
    setBusy(true); setError(null);
    try { await run(); await refresh(); }
    catch (err) { setError(err instanceof Error ? err.message : "Gagal menyimpan. Coba lagi."); }
    finally { setBusy(false); }
  }

  async function register(event: React.FormEvent) {
    event.preventDefault();
    await action(async () => {
      const result = await send(`/api/rooms/${slug}/seats`, { name, friendName: friendName || undefined, participantToken: me?.participantToken });
      const identity = { participantId: result.participantId, participantToken: result.participantToken, name: name.trim() };
      saveMe(slug, identity); setMe(identity); setFriendName("");
    });
  }

  async function copy(value: string, kind: "list" | "link") {
    try { await navigator.clipboard.writeText(value); setCopied(kind); window.setTimeout(() => setCopied(null), 1600); }
    catch { setError("Browser tidak mengizinkan salin otomatis. Tekan lama teks lalu salin."); }
  }

  return <main className="flex flex-1 flex-col gap-4">
    <LoadingNotice active={busy} />
    <div className="relative flex items-center justify-between"><Logo /><button type="button" onClick={() => setShare({ open: true, isNew: false })} aria-label="Bagikan daftar" className="pop-btn size-11 rounded-[14px] bg-white shadow-pop-sm"><ShareIcon size={20} /></button></div>
    <section className="pop-card overflow-hidden bg-primary px-[18px] py-4 text-on-primary"><span className="mb-2 inline-block -rotate-2 rounded-full bg-accent px-2.5 py-1 text-[11px] font-extrabold text-ink uppercase">{room.status === "closed" ? "Pendaftaran ditutup" : confirmed.length >= config.quota ? "Kuota penuh" : "Pendaftaran buka"}</span><h1 className="break-words font-display text-[30px] leading-[1.04] font-extrabold tracking-[-1px]">{room.title}</h1><p className="mt-2 text-sm font-semibold text-white">{confirmed.length} dari {config.quota} kursi terisi{reserve.length ? ` · ${reserve.length} cadangan` : ""}</p></section>

    {(config.date || config.time || config.place || config.fee !== undefined) && <section className="pop-card flex flex-col divide-y divide-ink/15 px-4 text-sm">{config.date && <div className="flex justify-between gap-3 py-3"><span>Tanggal</span><strong>{formatDateLong(config.date)}</strong></div>}{config.time && <div className="flex justify-between gap-3 py-3"><span>Jam</span><strong>{formatTime(config.time)} WIB</strong></div>}{config.place && <div className="flex justify-between gap-3 py-3"><span>Tempat</span><strong className="max-w-[60%] break-words text-right">{config.place}</strong></div>}{config.fee !== undefined && <div className="flex justify-between gap-3 py-3"><span>Biaya per orang</span><strong>{config.fee === 0 ? "Gratis" : formatRupiah(config.fee)}</strong></div>}</section>}

    {room.status === "open" && (!hasSelf || !hasFriend) && <form onSubmit={register} className="pop-card flex flex-col gap-3 p-4"><h2 className="font-display text-[21px] font-extrabold">{!hasSelf ? "Ikut kegiatan" : "Ajak satu teman"}</h2>{!hasSelf && <div><label htmlFor="join-name" className="pop-label mb-1 block">Namamu</label><input id="join-name" className="pop-input" maxLength={40} required value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama panggilan" /></div>}{!hasFriend && <div><label htmlFor="friend-name" className="pop-label mb-1 block">Nama teman {hasSelf ? "" : "(opsional)"}</label><input id="friend-name" className="pop-input" maxLength={40} required={hasSelf} value={friendName} onChange={(e) => setFriendName(e.target.value)} placeholder="Kalau ikut berdua" /></div>}<button disabled={busy} className="pop-btn h-12 bg-primary text-on-primary">{busy ? "Mendaftarkan…" : hasSelf ? "Daftarkan teman" : "Daftar ikut"}<ArrowRight size={18} /></button><p className="text-xs text-muted">{confirmed.length >= config.quota ? "Kuota penuh: pendaftar baru masuk cadangan." : "Kursi diisi sesuai urutan pendaftaran."}</p></form>}

    {me && <section className="pop-card p-4"><p className="text-sm font-semibold">Link pribadimu</p><p className="mt-1 text-xs text-muted">Simpan link ini agar kamu bisa membatalkan pendaftaran dari perangkat lain.</p><p className="mt-2 break-all rounded-xl border-2 border-ink bg-ground px-3 py-2 text-xs select-all">{myLink}</p><button type="button" onClick={() => void copy(myLink, "link")} className="pop-btn mt-2 h-11 w-full bg-white text-sm">{copied === "link" ? <Check size={16} /> : <CopyIcon size={16} />}{copied === "link" ? "Tersalin" : "Salin link pribadi"}</button></section>}

    <section className="pop-card p-4"><h2 className="flex items-center gap-2 font-display text-[21px] font-extrabold"><UsersIcon size={21} />Daftar inti <span className="ml-auto font-sans text-sm text-muted">{confirmed.length}/{config.quota}</span></h2>{!confirmed.length && <p className="mt-2 text-sm text-muted">Belum ada yang daftar. Jadi yang pertama!</p>}<ol className="mt-2 divide-y divide-ink/15">{confirmed.map((seat) => <li key={seat.key} className="flex min-w-0 items-center gap-2 py-2.5"><span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-extrabold">{seat.number}</span><strong className="min-w-0 flex-1 break-words text-sm">{String(seat.payload.name)}</strong>{(adminToken || me?.participantId === seat.participantId) && <button type="button" aria-label={`Batalkan ${String(seat.payload.name)}`} disabled={busy} onClick={() => void action(async () => { await send(`/api/rooms/${slug}/seats/${seat.key}`, { adminToken, participantToken: me?.participantToken }, "DELETE"); })} className="flex size-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-white"><Cross size={17} /></button>}</li>)}</ol></section>

    {reserve.length > 0 && <section className="pop-card p-4"><h2 className="font-display text-[21px] font-extrabold">Cadangan <span className="font-sans text-sm text-muted">({reserve.length})</span></h2><p className="mt-1 text-xs text-muted">Kalau ada yang batal, urutan teratas otomatis masuk daftar inti.</p><ol className="mt-2 divide-y divide-ink/15">{reserve.map((seat) => <li key={seat.key} className="flex min-w-0 items-center gap-2 py-2.5"><span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ground-deep text-xs font-extrabold">{seat.waitNumber}</span><strong className="min-w-0 flex-1 break-words text-sm">{String(seat.payload.name)}</strong>{(adminToken || me?.participantId === seat.participantId) && <button type="button" aria-label={`Batalkan ${String(seat.payload.name)}`} disabled={busy} onClick={() => void action(async () => { await send(`/api/rooms/${slug}/seats/${seat.key}`, { adminToken, participantToken: me?.participantToken }, "DELETE"); })} className="flex size-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-white"><Cross size={17} /></button>}</li>)}</ol></section>}

    {adminToken && <section className="pop-card flex flex-col gap-3 p-4"><h2 className="font-display text-[21px] font-extrabold">Atur pendaftaran</h2><form onSubmit={(event) => { event.preventDefault(); void action(async () => { await send(`/api/rooms/${slug}/settings`, { adminToken, quota: Number(quotaInput) }); }); }} className="flex items-end gap-2"><div className="min-w-0 flex-1"><label htmlFor="admin-quota" className="pop-label mb-1 block">Kuota</label><input id="admin-quota" className="pop-input" type="number" min="1" max="200" inputMode="numeric" required value={quotaInput} onChange={(e) => setQuotaInput(e.target.value)} /></div><button disabled={busy} className="pop-btn h-12 bg-accent px-4 text-sm">Simpan</button></form><button type="button" disabled={busy} onClick={() => void action(async () => { await send(`/api/rooms/${slug}/settings`, { adminToken, closed: room.status === "open" }); })} className="pop-btn h-11 bg-white text-sm">{busy ? "Menyimpan…" : room.status === "open" ? "Tutup pendaftaran" : "Buka pendaftaran lagi"}</button></section>}

    {error && <p role="alert" className="rounded-xl border-2 border-ink bg-coral/25 px-3 py-2 text-sm font-semibold">{error}</p>}
    <button type="button" onClick={() => void copy(listText, "list")} className="pop-btn h-12 bg-accent text-sm">{copied === "list" ? <Check size={18} /> : <CopyIcon size={18} />}{copied === "list" ? "Daftar tersalin" : "Salin daftar sebagai teks"}</button>
    <ShareSheet open={share.open} onClose={() => setShare({ open: false, isNew: false })} title={room.title} link={link} adminLink={adminToken ? `${link}#admin=${encodeURIComponent(adminToken)}` : null} isNew={share.isNew} message={`Ikut "${room.title}" di sini: ${link}`} readyLabel="Daftar siap!" linkLabel="link daftar" adminNote="Simpan link ini untuk mengubah kuota, menghapus nama, dan menutup pendaftaran." />
  </main>;
}
