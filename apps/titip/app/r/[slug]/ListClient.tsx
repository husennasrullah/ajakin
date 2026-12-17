"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ITEM_KIND,
  ITEM_NAME_MAX,
  QTY_MAX,
  summarizeList,
  type ListConfig,
  type RoomSnapshot,
} from "@bareng/core";
import { Check, Cross, LoadingNotice, ShareIcon, ShareSheet } from "@bareng/ui";
import { Logo } from "@/components/Logo";
import { loadAdminToken, loadLastName, loadMe, saveAdminToken, saveMe, type Me } from "@/lib/local";

const POLL_MS = 5000;

async function send(method: string, url: string, body: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Gagal menyimpan. Coba lagi.");
  return data;
}

function headline(config: Partial<ListConfig>): string {
  const { shopper, store } = config;
  if (shopper && store) return `${shopper} mau ke ${store}`;
  if (shopper) return `${shopper} yang belanja`;
  if (store) return `Belanja di ${store}`;
  return "Daftar titipan";
}

export function ListClient({ initial }: { initial: RoomSnapshot }) {
  const slug = initial.room.slug;
  const [snap, setSnap] = useState(initial);
  const [me, setMe] = useState<Me | null>(null);
  const [name, setName] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [item, setItem] = useState("");
  const [qty, setQty] = useState("1");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [share, setShare] = useState<{ open: boolean; isNew: boolean }>({ open: false, isNew: false });
  const [origin, setOrigin] = useState("");

  const { room } = snap;
  const config = room.config as Partial<ListConfig>;
  const closed = room.status === "closed";
  const list = useMemo(() => summarizeList(snap.participants, snap.entries), [snap]);
  const link = `${origin}/r/${slug}`;

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/rooms/${slug}`, { cache: "no-store" });
      if (res.ok) setSnap(await res.json());
    } catch {
      // Offline for a moment: keep showing the last state.
    }
  }, [slug]);

  // Restore this device's identity and pick up an admin link, once.
  useEffect(() => {
    setOrigin(window.location.origin);
    const params = new URLSearchParams(window.location.search);
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const urlAdmin = fragment.get("admin") ?? params.get("admin");
    if (urlAdmin) saveAdminToken(slug, urlAdmin);
    if (urlAdmin || params.has("baru")) window.history.replaceState(null, "", `/r/${slug}`);
    if (params.get("baru") === "1") setShare({ open: true, isNew: true });

    const token = urlAdmin ?? loadAdminToken(slug);
    if (token) {
      send("POST", `/api/rooms/${slug}/admin`, { adminToken: token })
        .then((d: { admin?: boolean }) => {
          if (!d.admin) return;
          setAdminToken(token);
          // The shopper is usually whoever made the list: offer that name first.
          setName((prev) => prev || (initial.room.config as Partial<ListConfig>).shopper || "");
        })
        .catch(() => {});
    }

    const stored = loadMe(slug);
    if (stored) {
      setMe(stored);
      setName(stored.name);
    } else {
      setName((prev) => prev || loadLastName());
    }
  }, [slug, initial]);

  // Live updates: poll while the tab is visible, and refresh on return.
  useEffect(() => {
    const tick = () => {
      if (!document.hidden) void refresh();
    };
    const id = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [refresh]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const amount = Number(qty);
    if (!name.trim()) return setError("Isi nama kamu dulu ya.");
    if (!item.trim()) return setError("Tulis dulu mau titip apa.");
    if (!Number.isInteger(amount) || amount < 1 || amount > QTY_MAX) {
      return setError(`Jumlah harus 1 sampai ${QTY_MAX}.`);
    }
    setBusy(true);
    try {
      const data = await send("POST", `/api/rooms/${slug}/items`, {
        participantToken: me?.participantToken,
        name,
        item,
        qty: amount,
      });
      const next: Me = { participantId: data.participantId, participantToken: data.participantToken, name: name.trim() };
      saveMe(slug, next);
      setMe(next);
      setRenaming(false);
      setItem("");
      setQty("1");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah barang.");
    } finally {
      setBusy(false);
    }
  }

  /** Tick an item as bought, or mark it as not at the store. The two exclude each other. */
  async function mark(id: string, field: "bought" | "unavailable", value: boolean) {
    if (busy) return;
    setError(null);
    setBusy(true);
    const other = field === "bought" ? "unavailable" : "bought";
    // Optimistic: the tap should feel instant, the next refresh confirms it.
    setSnap((s) => ({
      ...s,
      entries: s.entries.map((en) =>
        en.kind === ITEM_KIND && en.key === id
          ? { ...en, payload: { ...en.payload, [field]: value, ...(value ? { [other]: false } : {}) } }
          : en,
      ),
    }));
    try {
      await send("PATCH", `/api/rooms/${slug}/items/${id}`, { adminToken, [field]: value });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan.");
    } finally {
      await refresh();
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      await send("DELETE", `/api/rooms/${slug}/items/${id}`, { adminToken, participantToken: me?.participantToken });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus.");
    } finally {
      await refresh();
      setBusy(false);
    }
  }

  async function setClosed(value: boolean) {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      await send("POST", `/api/rooms/${slug}/status`, { adminToken, closed: value });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex flex-1 flex-col gap-4">
      <LoadingNotice active={busy} />
      <div aria-hidden="true" className="pointer-events-none absolute -top-16 -left-14 size-[190px] rounded-full bg-accent" />
      <div className="relative flex items-center justify-between">
        <Logo />
        <button
          type="button"
          onClick={() => setShare({ open: true, isNew: false })}
          aria-label="Bagikan link daftar"
          className="pop-btn size-11 rounded-[14px] bg-white shadow-pop-sm"
        >
          <ShareIcon size={20} />
        </button>
      </div>

      <section className="relative flex flex-col gap-2 overflow-hidden rounded-[24px] border-[2.5px] border-ink bg-primary px-[18px] py-4 text-on-primary shadow-pop">
        <div
          aria-hidden="true"
          className="absolute -right-7 -bottom-9 size-[110px] rounded-full border-[2.5px] border-ink bg-mint"
        />
        <span className="relative text-xs font-extrabold tracking-[0.8px] text-mint-pale uppercase">
          {headline(config)}
        </span>
        <h1 className="relative pr-16 font-display text-[27px] leading-[1.05] font-extrabold tracking-[-0.8px] break-words">
          {room.title}
        </h1>
        <span className="relative text-[13px] font-semibold">
          {list.total === 0 ? "Belum ada titipan" : `${list.done} dari ${list.total} sudah dibeli${list.unavailable ? ` · ${list.unavailable} nggak ada` : ""}`}
          {closed && " · daftar ditutup"}
        </span>
      </section>

      {error && (
        <p role="alert" className="rounded-xl border-2 border-ink bg-coral/25 px-3 py-2 text-sm font-semibold">
          {error}
        </p>
      )}

      {!closed && (
        <form onSubmit={add} className="flex flex-col gap-2.5">
          {me && !renaming ? (
            <p className="text-[13px] text-muted">
              Nitip sebagai <b className="text-ink">{me.name}</b> ·{" "}
              <button type="button" onClick={() => setRenaming(true)} className="h-11 font-bold underline underline-offset-4">
                Ganti nama
              </button>
            </p>
          ) : (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="nama" className="pop-label">
                Nama kamu
              </label>
              <input
                id="nama"
                className="pop-input"
                placeholder="Contoh: Sari"
                value={name}
                maxLength={40}
                autoComplete="given-name"
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          <div className="flex gap-2">
            <label htmlFor="item" className="sr-only">
              Barang titipan
            </label>
            <input
              id="item"
              className="pop-input min-w-0 flex-1 text-[15px]"
              placeholder="Mau titip apa?"
              value={item}
              maxLength={ITEM_NAME_MAX}
              autoComplete="off"
              onChange={(e) => setItem(e.target.value)}
            />
            <label htmlFor="qty" className="sr-only">
              Jumlah
            </label>
            <input
              id="qty"
              className="pop-input w-[58px] shrink-0 px-2 text-center"
              inputMode="numeric"
              value={qty}
              maxLength={2}
              autoComplete="off"
              onChange={(e) => setQty(e.target.value.replace(/\D/g, ""))}
            />
            <button
              type="submit"
              disabled={busy}
              className="pop-btn h-[50px] shrink-0 rounded-[14px] bg-primary px-4 text-base text-on-primary shadow-pop-md"
            >
              {busy ? "…" : "Titip"}
            </button>
          </div>
        </form>
      )}

      {list.items.length === 0 ? (
        <div className="pop-card flex flex-col gap-1 p-5 text-center">
          <p className="font-display text-xl font-extrabold tracking-[-0.4px]">Belum ada titipan</p>
          <p className="text-sm text-muted">
            {closed ? "Daftar ini ditutup tanpa titipan." : "Jadi yang pertama, atau kirim link-nya ke grup."}
          </p>
        </div>
      ) : (
        <ul className="rounded-[20px] border-2 border-ink bg-white px-3.5 py-1">
          {list.items.map((it, i) => {
            const mine = !!me && it.ownerId === me.participantId;
            const canRemove = !closed && (!!adminToken || (mine && !it.bought));
            return (
              <li
                key={it.id}
                className={`flex min-h-[56px] items-center gap-2.5 py-1.5 ${i ? "border-t-[1.5px] border-dashed border-mint-line" : ""}`}
              >
                <button
                  type="button"
                  disabled={!adminToken || busy}
                  aria-pressed={it.bought}
                  aria-label={`Tandai ${it.name} sudah dibeli`}
                  onClick={() => mark(it.id, "bought", !it.bought)}
                  className={`flex size-7 shrink-0 items-center justify-center rounded-[9px] border-[2.5px] border-ink ${
                    it.bought ? "bg-mint" : "bg-white"
                  } ${adminToken ? "cursor-pointer" : "cursor-default"}`}
                >
                  {it.bought && <Check size={16} strokeWidth={3.2} />}
                </button>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className={`truncate text-[15px] font-semibold ${it.bought || it.unavailable ? "text-faint line-through" : ""}`}>
                    {it.name}
                  </span>
                  <span className="truncate text-xs text-muted">
                    {it.ownerName}
                    {it.note ? ` · ${it.note}` : ""}
                  </span>
                </span>
                {it.qty > 1 && (
                  <span className="shrink-0 rounded-full border-[1.5px] border-ink bg-pink-soft px-2 py-0.5 text-xs font-extrabold">
                    ×{it.qty}
                  </span>
                )}
                {adminToken ? (
                  <button
                    type="button"
                    aria-pressed={it.unavailable}
                    aria-label={`Tandai ${it.name} nggak ada di toko`}
                    onClick={() => mark(it.id, "unavailable", !it.unavailable)}
                    disabled={busy}
                    className={`flex h-11 shrink-0 items-center rounded-full border-[1.5px] px-2.5 text-xs font-extrabold ${
                      it.unavailable ? "border-ink bg-coral/25" : "border-transparent text-faint underline underline-offset-4"
                    }`}
                  >
                    Nggak ada
                  </button>
                ) : (
                  it.unavailable && (
                    <span className="shrink-0 rounded-full border-[1.5px] border-ink bg-coral/25 px-2 py-0.5 text-xs font-extrabold">
                      Nggak ada
                    </span>
                  )
                )}
                {canRemove && (
                  <button
                    type="button"
                    aria-label={`Hapus ${it.name}`}
                    onClick={() => remove(it.id)}
                    disabled={busy}
                    className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-[12px] text-faint"
                  >
                    <Cross size={16} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {adminToken && list.total > 0 && !closed && (
        <p className="text-[13px] text-muted">Kamu pembelinya: tap kotak buat centang yang sudah dibeli, atau Nggak ada kalau barangnya nggak ketemu.</p>
      )}

      <div className="mt-auto flex flex-col gap-3 pt-2">
        <button
          type="button"
          onClick={() => setShare({ open: true, isNew: false })}
          className="pop-btn sticky bottom-4 h-[58px] bg-accent text-lg text-ink"
        >
          Kirim daftar ke grup
        </button>
        {adminToken && (
          <button
            type="button"
            onClick={() => setClosed(!closed)}
            disabled={busy}
            className="pop-btn h-12 bg-white text-base shadow-pop-sm"
          >
            {closed ? "Buka daftar lagi" : "Tutup daftar"}
          </button>
        )}
      </div>

      <ShareSheet
        open={share.open}
        isNew={share.isNew}
        onClose={() => setShare({ open: false, isNew: false })}
        title={room.title}
        link={link}
        adminLink={adminToken ? `${link}#admin=${encodeURIComponent(adminToken)}` : null}
        message={`${room.title}: mau titip apa? Tulis di sini 👉 ${link}`}
        readyLabel="Daftar siap!"
        linkLabel="link daftar"
        adminNote="Simpan link ini buat centang barang dari HP lain. Jangan dikirim ke grup ya."
      />
    </main>
  );
}
