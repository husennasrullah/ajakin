"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { DRAW_KIND, drawMembers, formatDateLong, type DrawConfig, type DrawFinal, type RoomSnapshot } from "@bareng/core";
import { ArrowRight, Check, CopyIcon, Cross, GiftIcon, LoadingNotice, ShareIcon, ShareSheet, UsersIcon } from "@bareng/ui";
import { Logo } from "@/components/Logo";
import { WheelVisual, WHEEL_LABEL_LIMIT } from "@/components/WheelVisual";
import { WinnerDialog } from "@/components/WinnerDialog";
import { clearMe, loadAdminToken, loadLastName, loadMe, saveAdminToken, saveMe, type Me } from "@/lib/local";

const POLL_MS = 5000;

async function postJson(url: string, body: unknown, method = "POST") {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Gagal menyimpan. Coba lagi.");
  return data;
}

function rupiah(value: number): string {
  return `Rp${String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

export function DrawClient({ initial }: { initial: RoomSnapshot }) {
  const slug = initial.room.slug;
  const [snap, setSnap] = useState(initial);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [name, setName] = useState("");
  const [wishlist, setWishlist] = useState("");
  const [busy, setBusy] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [spinTarget, setSpinTarget] = useState<DrawFinal | null>(null);
  const [celebrate, setCelebrate] = useState<{ number: number; name: string } | null>(null);
  const [visibleFinal, setVisibleFinal] = useState<DrawFinal | null>(initial.room.final as DrawFinal | null);
  const [gift, setGift] = useState<{ number: number; target: { name: string; wishlist?: string } } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [copiedPrivate, setCopiedPrivate] = useState(false);
  const [share, setShare] = useState<{ open: boolean; isNew: boolean }>({ open: false, isNew: false });

  const { room } = snap;
  const config = room.config as unknown as DrawConfig;
  const mode = config.mode;
  const members = useMemo(() => drawMembers(snap.entries), [snap.entries]);
  const history = useMemo(() => snap.entries.filter((entry) => entry.kind === DRAW_KIND).reverse(), [snap.entries]);
  const selfJoin = mode === "gift" || config.selfJoin !== false;
  const myMember = me ? members.find((member) => member.participantId === me.participantId) : undefined;
  // Admins add any number of names; someone with the room link adds only their own, once.
  const showMemberForm = room.status === "open" && (
    mode === "gift" ? true : adminToken ? true : selfJoin && !myMember
  );
  const link = `${origin}/r/${slug}`;
  const privateLink = me ? `${link}#me=${encodeURIComponent(me.participantToken)}` : "";
  const canDraw = !!adminToken && (mode === "gift" ? members.length >= 3 && room.status === "open" : members.length >= 2);
  const result = mode === "gift" ? (room.final as DrawFinal | null) : visibleFinal;
  const drawNumber = result?.number;
  const meToken = me?.participantToken;
  const shareMessage = mode === "wheel" && result?.winnerName
    ? `Hasil kocokan ke-${result.number} untuk "${room.title}": ${result.winnerName}. Lihat di ${link}`
    : mode === "groups" && result?.groups
      ? `Hasil kocokan ke-${result.number} untuk "${room.title}":\n${result.groups.map((group, index) => `Kelompok ${index + 1}: ${group.join(", ")}`).join("\n")}\n${link}`
      : `Ikut acakan "${room.title}" di sini: ${link}`;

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
      postJson(`/api/rooms/${slug}/admin`, { adminToken: savedAdmin })
        .then((data: { admin?: boolean }) => { if (data.admin) setAdminToken(savedAdmin); })
        .catch(() => {});
    }

    const savedMe = loadMe(slug);
    const token = urlMe ?? savedMe?.participantToken;
    if (token) {
      postJson(`/api/rooms/${slug}/me`, { participantToken: token })
        .then((data: { participantId: string; name: string; wishlist?: string }) => {
          const next = { participantId: data.participantId, participantToken: token, name: data.name };
          saveMe(slug, next);
          setMe(next);
          setName(data.name);
          setWishlist(data.wishlist ?? "");
        })
        .catch(() => { if (savedMe) setMe(savedMe); });
    } else {
      setName(loadLastName());
    }
  }, [slug]);

  // A new wheel result (from this admin or seen by polling) spins first, then shows.
  useEffect(() => {
    if (spinning) return;
    const next = room.final as DrawFinal | null;
    const isNewSpin = mode === "wheel" && !!next?.winnerId && next.number !== visibleFinal?.number;
    if (isNewSpin && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setSpinTarget(next);
      setSpinning(true);
      return;
    }
    if (isNewSpin && next?.winnerName) setCelebrate({ number: next.number, name: next.winnerName });
    setVisibleFinal(next);
  }, [room.final, spinning, mode, visibleFinal?.number]);

  const finishSpin = useCallback(() => {
    if (spinTarget?.winnerName) setCelebrate({ number: spinTarget.number, name: spinTarget.winnerName });
    setVisibleFinal(spinTarget);
    setSpinning(false);
  }, [spinTarget]);

  const shownNumber = spinning ? spinTarget?.number : visibleFinal?.number;
  const excludedIds = useMemo(() => {
    if (!config.removeWinner) return new Set<string>();
    // Earlier winners are out of the next draw; the current one stays bright until the next draw.
    return new Set(history.flatMap((entry) => (
      typeof entry.payload.winnerId === "string" && Number(entry.payload.number) < (shownNumber ?? Infinity) ? [entry.payload.winnerId] : []
    )));
  }, [config.removeWinner, history, shownNumber]);

  useEffect(() => {
    const tick = () => { if (!document.hidden) void refresh(); };
    const timer = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", tick); };
  }, [refresh]);

  useEffect(() => {
    if (mode !== "gift" || !meToken || room.status !== "closed") {
      setGift(null);
      return;
    }
    postJson(`/api/rooms/${slug}/gift`, { participantToken: meToken })
      .then(setGift)
      .catch(() => setGift(null));
  }, [mode, meToken, room.status, drawNumber, slug]);

  async function join(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!name.trim()) return setError("Isi nama dulu ya.");
    setBusy(true);
    try {
      const asAdmin = mode !== "gift" && !!adminToken;
      const data = await postJson(`/api/rooms/${slug}/members`, {
        name,
        ...(mode === "gift" ? { wishlist } : {}),
        ...(asAdmin ? { adminToken } : { participantToken: me?.participantToken }),
      });
      if (!asAdmin && data.participantToken) {
        const next = { participantId: data.participantId, participantToken: data.participantToken, name: name.trim() };
        saveMe(slug, next);
        setMe(next);
      }
      if (asAdmin) setName("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah nama.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(memberId: string) {
    setError(null);
    setBusy(true);
    try {
      await postJson(`/api/rooms/${slug}/members/${memberId}`, { adminToken, participantToken: me?.participantToken }, "DELETE");
      if (me && members.some((member) => member.id === memberId && member.participantId === me.participantId)) {
        clearMe(slug);
        setMe(null);
        setName("");
        setWishlist("");
      }
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus nama.");
    } finally {
      setBusy(false);
    }
  }

  async function draw() {
    if (!adminToken) return;
    setError(null);
    setBusy(true);
    try {
      await postJson(`/api/rooms/${slug}/draw`, { adminToken });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengocok.");
    } finally {
      setBusy(false);
    }
  }

  async function copyPrivateLink() {
    try {
      await navigator.clipboard.writeText(privateLink);
      setCopiedPrivate(true);
      window.setTimeout(() => setCopiedPrivate(false), 1600);
    } catch {
      // The visible URL stays selectable when clipboard access is blocked.
    }
  }

  return (
    <main className="flex flex-1 flex-col gap-4">
      <LoadingNotice active={busy} />
      <div className="relative flex items-center justify-between">
        <Logo />
        <button type="button" onClick={() => setShare({ open: true, isNew: false })} aria-label="Bagikan acakan" className="pop-btn size-11 rounded-[14px] bg-white shadow-pop-sm"><ShareIcon size={20} /></button>
      </div>

      <section className="pop-card overflow-hidden bg-primary px-[18px] py-4 text-on-primary">
        <span className="mb-2 inline-block -rotate-2 rounded-full bg-accent px-2.5 py-1 text-[11px] font-extrabold text-ink uppercase">{mode === "wheel" ? "Roda" : mode === "groups" ? "Bagi kelompok" : "Tukar kado"}</span>
        <h1 className="break-words font-display text-[30px] leading-[1.04] font-extrabold tracking-[-1px]">{room.title}</h1>
        <p className="mt-2 text-sm font-semibold">{members.length} nama sudah ikut{mode === "gift" ? room.status === "closed" ? " · hasil sudah dikocok" : " · menunggu kocokan" : ""}</p>
      </section>

      {mode === "gift" && (config.budget !== undefined || config.date) && (
        <section className="pop-card flex flex-col divide-y divide-ink/15 px-4">
          {config.budget !== undefined && <div className="flex justify-between gap-3 py-3 text-sm"><span>Budget per kado</span><strong>{rupiah(config.budget)}</strong></div>}
          {config.date && <div className="flex justify-between gap-3 py-3 text-sm"><span>Hari tukar kado</span><strong>{formatDateLong(config.date)}</strong></div>}
        </section>
      )}

      {mode === "wheel" && (
        <WheelVisual
          members={members}
          winnerId={(spinning ? spinTarget : visibleFinal)?.winnerId}
          excludedIds={excludedIds}
          spinning={spinning}
          onSpinEnd={finishSpin}
        />
      )}
      {mode === "wheel" && members.length > WHEEL_LABEL_LIMIT && (
        <p className="text-center text-xs text-muted">
          {members.length} nama ikut. Label di roda terlalu rapat;{" "}
          <a href="#daftar-nama" className="inline-flex min-h-11 items-center font-bold text-ink underline underline-offset-2">lihat semua nama</a>.
        </p>
      )}

      {mode !== "gift" && !adminToken && !result && !spinning && (
        <p className="text-center text-sm text-muted">{mode === "wheel" ? "Admin yang memutar roda." : "Admin yang membagi kelompok."} Hasilnya muncul otomatis di sini.</p>
      )}

      {result && !spinning && (
        <section className="pop-card bg-primary px-5 py-5 text-center text-on-primary" aria-live="polite">
          <span className="inline-block rounded-full bg-accent px-3 py-1 text-[11px] font-extrabold text-ink uppercase">Kocokan ke-{result.number}</span>
          {mode === "wheel" && <><h2 className="mt-2 break-words font-display text-[42px] leading-none font-extrabold">{result.winnerName}!</h2><p className="mt-2 text-sm">Nama ini terpilih dari roda.</p></>}
          {mode === "groups" && <div className="mt-3 grid gap-2 text-left">{result.groups?.map((group, index) => <div key={index} className="rounded-xl border-2 border-ink bg-white p-3 text-ink"><strong>Kelompok {index + 1}</strong><p className="mt-1 break-words text-sm">{group.join(", ")}</p></div>)}</div>}
          {mode === "gift" && (gift ? <><h2 className="mt-3 break-words font-display text-[32px] leading-tight font-extrabold">Kado untuk {gift.target.name}</h2>{gift.target.wishlist && <p className="mt-2 text-sm">Wishlist: {gift.target.wishlist}</p>}</> : <p className="mt-3 text-sm">Buka link pribadimu untuk melihat penerima kadomu.</p>)}
        </section>
      )}

      {mode === "gift" && room.status === "open" && <p className="rounded-xl border-2 border-ink bg-accent/35 px-4 py-3 text-sm text-ink">Penerima kado cuma bisa dilihat lewat link pribadi. Admin juga tidak bisa melihat hasil orang lain.</p>}

      {showMemberForm && (
        <form onSubmit={join} className="pop-card flex flex-col gap-3 p-4">
          <h2 className="font-display text-[22px] font-extrabold">{mode === "gift" ? me ? "Ubah namamu" : "Ikut tukar kado" : adminToken ? "Tambah nama" : mode === "wheel" ? "Masuk ke roda" : "Ikut dibagi kelompok"}</h2>
          {mode !== "gift" && !adminToken && <p className="-mt-1 text-sm text-muted">Masukkan namamu sendiri. Cukup sekali, ya.</p>}
          <div className="flex flex-col gap-1.5"><label htmlFor="member-name" className="pop-label">{mode === "gift" || !adminToken ? "Nama kamu" : "Nama atau pilihan"}</label><input id="member-name" className="pop-input" value={name} onChange={(event) => setName(event.target.value)} maxLength={40} placeholder="Contoh: Sari" /></div>
          {mode === "gift" && <div className="flex flex-col gap-1.5"><label htmlFor="wishlist" className="pop-label">Wishlist (opsional)</label><textarea id="wishlist" className="pop-input h-24 resize-y py-3" value={wishlist} onChange={(event) => setWishlist(event.target.value)} maxLength={280} placeholder="Buku, tanaman kecil, atau kejutan!" /></div>}
          <button type="submit" disabled={busy} className="pop-btn h-12 bg-accent text-ink">{busy ? "Menyimpan…" : mode === "gift" ? me ? "Simpan perubahan" : "Ikut tukar kado" : adminToken ? "Tambah nama" : "Masukkan namaku"}<ArrowRight size={18} /></button>
        </form>
      )}

      {mode === "gift" && me && (
        <section className="pop-card flex flex-col gap-2 p-4">
          <h2 className="flex items-center gap-2 font-display text-[20px] font-extrabold"><GiftIcon size={20} /> Link pribadimu</h2>
          <p className="text-xs text-muted">Simpan link ini. Kamu perlu link ini untuk melihat penerima kadomu di perangkat lain.</p>
          <p className="min-w-0 break-all rounded-xl border-2 border-ink bg-ground px-3 py-2 text-xs select-all">{privateLink}</p>
          <button type="button" onClick={copyPrivateLink} className="pop-btn h-11 bg-white text-sm">{copiedPrivate ? <Check size={17} /> : <CopyIcon size={17} />}{copiedPrivate ? "Tersalin" : "Salin link pribadi"}</button>
        </section>
      )}

      <section id="daftar-nama" className="pop-card p-4">
        <h2 className="flex items-center gap-2 font-display text-[20px] font-extrabold"><UsersIcon size={20} /> Nama yang ikut <span className="ml-auto text-sm font-sans text-muted">{members.length}</span></h2>
        {mode !== "gift" && !adminToken && (
          <p className="mt-1 text-sm text-muted">{!selfJoin ? "Daftar nama diatur admin." : myMember ? "Namamu sudah masuk. Hapus kalau batal ikut." : null}</p>
        )}
        {members.length ? <ul className="mt-2 max-h-80 divide-y divide-ink/15 overflow-y-auto overscroll-contain">{members.map((member) => <li key={member.id} className="flex min-w-0 items-center gap-2 py-2.5"><div className="min-w-0 flex-1"><strong className="block break-words text-sm">{member.name}{me?.participantId === member.participantId && <span className="font-normal text-muted"> (kamu)</span>}</strong>{mode === "gift" && member.wishlist && <p className="break-words text-xs text-muted">Wishlist: {member.wishlist}</p>}</div>{(!!adminToken || me?.participantId === member.participantId) && <button type="button" onClick={() => void remove(member.id)} disabled={busy} aria-label={`Hapus ${member.name}`} className="flex size-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-white"><Cross size={17} /></button>}</li>)}</ul> : <p className="mt-2 text-sm text-muted">{selfJoin ? "Belum ada nama. Bagikan link supaya teman ikut!" : adminToken ? "Belum ada nama. Tambahkan lewat form di atas." : "Belum ada nama dari admin."}</p>}
      </section>

      {history.length > 0 && <section className="pop-card p-4"><h2 className="font-display text-[20px] font-extrabold">Riwayat kocokan</h2><ol className="mt-2 divide-y divide-ink/15">{history.map((entry) => <li key={entry.key} className="flex justify-between gap-3 py-2 text-sm"><span>Kocokan ke-{String(entry.payload.number)}</span><strong className="max-w-[60%] truncate">{mode === "wheel" ? String(entry.payload.winnerName) : mode === "groups" ? "Kelompok dibagi" : "Tukar kado dikocok"}</strong></li>)}</ol></section>}

      {error && <p role="alert" className="rounded-xl border-2 border-ink bg-coral/25 px-3 py-2 text-sm font-semibold">{error}</p>}
      {adminToken && <button type="button" onClick={() => void draw()} disabled={busy || spinning || !canDraw} className="pop-btn sticky bottom-4 z-10 mt-auto h-[56px] bg-accent text-lg text-ink disabled:opacity-100">{busy || spinning ? "Mengocok…" : mode === "wheel" ? "Putar roda" : mode === "groups" ? "Bagi kelompok" : room.status === "closed" ? "Tukar kado sudah dikocok" : "Kocok tukar kado"}</button>}

      <WinnerDialog
        winner={celebrate}
        onClose={() => setCelebrate(null)}
        onShare={() => {
          setCelebrate(null);
          setShare({ open: true, isNew: false });
        }}
      />

      <ShareSheet
        open={share.open}
        onClose={() => setShare({ open: false, isNew: false })}
        title={room.title}
        link={link}
        adminLink={adminToken ? `${link}#admin=${encodeURIComponent(adminToken)}` : null}
        isNew={share.isNew}
        message={shareMessage}
        readyLabel="Acakan siap!"
        linkLabel="link acakan"
        adminNote="Simpan link ini untuk mengocok, menghapus nama, dan membagikan hasil."
      />
    </main>
  );
}
