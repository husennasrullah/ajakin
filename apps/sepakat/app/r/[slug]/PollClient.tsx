"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  pollOptions,
  summarizePoll,
  VOTE_KIND,
  type PollConfig,
  type PollFinal,
  type RoomSnapshot,
} from "@bareng/core";
import { ArrowRight, Check, LoadingNotice, PlusIcon, ShareIcon, ShareSheet } from "@bareng/ui";
import { Logo } from "@/components/Logo";
import { loadAdminToken, loadLastName, loadMe, saveAdminToken, saveMe, type Me } from "@/lib/local";

const POLL_MS = 5000;

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Gagal menyimpan. Coba lagi.");
  return data;
}

/** "A", "A dan B", "A, B dan C". */
function joinNames(names: string[]): string {
  return names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} dan ${names[names.length - 1]}`;
}

export function PollClient({ initial }: { initial: RoomSnapshot }) {
  const slug = initial.room.slug;
  const [snap, setSnap] = useState(initial);
  const [me, setMe] = useState<Me | null>(null);
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null); // null = closed, string = text being typed
  const [choosing, setChoosing] = useState(false); // admin is picking a winner among tied options
  const [share, setShare] = useState<{ open: boolean; isNew: boolean }>({ open: false, isNew: false });
  const [origin, setOrigin] = useState("");

  const { room } = snap;
  const config = room.config as Partial<PollConfig>;
  const options = pollOptions(config);
  const multi = config.multi === true;
  const closed = room.status === "closed";
  const finalId = closed ? ((room.final as Partial<PollFinal> | null)?.optionId ?? null) : null;
  const finalOption = options.find((o) => o.id === finalId);
  const summary = useMemo(() => summarizePoll(options, snap.participants, snap.entries), [options, snap]);
  const tied = summary.leaders.length > 1 ? summary.leaders : [];
  const tiedWithLabels = closed
    ? ((room.final as Partial<PollFinal> | null)?.tiedWith ?? [])
        .map((id) => options.find((o) => o.id === id)?.label)
        .filter((label): label is string => !!label)
    : [];
  const canAdd = !closed && (config.allowAdd === true || !!adminToken);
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
      postJson(`/api/rooms/${slug}/admin`, { adminToken: token })
        .then((d: { admin?: boolean }) => d.admin && setAdminToken(token))
        .catch(() => {});
    }

    const stored = loadMe(slug);
    if (stored) {
      setMe(stored);
      setName(stored.name);
      setPicked(
        initial.entries
          .filter((e) => e.participantId === stored.participantId && e.kind === VOTE_KIND)
          .map((e) => e.key),
      );
    } else {
      setName(loadLastName());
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

  const pick = (id: string) => {
    setSaved(false);
    setPicked((prev) => (multi ? (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]) : [id]));
  };

  async function vote(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return setError("Isi nama kamu dulu ya.");
    if (picked.length === 0) return setError("Pilih dulu salah satu.");
    setBusy(true);
    try {
      const data = await postJson(`/api/rooms/${slug}/votes`, {
        participantToken: me?.participantToken,
        name,
        optionIds: picked,
      });
      const next: Me = { participantId: data.participantId, participantToken: data.participantToken, name: name.trim() };
      saveMe(slug, next);
      setMe(next);
      await refresh();
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan.");
    } finally {
      setBusy(false);
    }
  }

  async function addOption() {
    if (busy || !adding?.trim()) return;
    setError(null);
    setBusy(true);
    try {
      const option = await postJson(`/api/rooms/${slug}/options`, { adminToken, label: adding });
      await refresh();
      setAdding(null);
      pick(option.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah pilihan.");
    } finally {
      setBusy(false);
    }
  }

  async function finalize(reopen: boolean, optionId?: string) {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      await postJson(`/api/rooms/${slug}/finalize`, { adminToken, reopen, optionId });
      setChoosing(false);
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
      <div aria-hidden="true" className="pointer-events-none absolute -top-16 -left-14 size-[190px] rounded-full bg-sky" />
      <div className="relative flex items-center justify-between">
        <Logo />
        <button
          type="button"
          onClick={() => setShare({ open: true, isNew: false })}
          aria-label="Bagikan link voting"
          className="pop-btn size-11 rounded-[14px] bg-white shadow-pop-sm"
        >
          <ShareIcon size={20} />
        </button>
      </div>

      <section className="relative flex flex-col gap-2 overflow-hidden rounded-[24px] border-[2.5px] border-ink bg-primary px-[18px] py-4 text-on-primary shadow-pop">
        <div
          aria-hidden="true"
          className="absolute -right-6 -bottom-7 size-[100px] rotate-[16deg] rounded-[22px] border-[2.5px] border-ink bg-sky"
        />
        <span className="relative text-xs font-extrabold tracking-[0.8px] uppercase">
          {adminToken ? "Voting kamu" : "Kamu diajak voting"}
        </span>
        <h1 className="relative pr-16 font-display text-[27px] leading-[1.05] font-extrabold tracking-[-0.8px] break-words">
          {room.title}
        </h1>
        <span className="relative text-[13px] font-semibold">
          {multi ? "Boleh pilih lebih dari satu" : "Pilih satu"} ·{" "}
          {summary.respondents > 0 ? `${summary.respondents} orang sudah vote` : "Belum ada yang vote. Jadi yang pertama!"}
        </span>
      </section>

      {finalOption && (
        <section className="pop-card flex flex-col gap-3 bg-accent p-4 shadow-pop-lg" aria-live="polite">
          <span className="-rotate-2 self-start rounded-full bg-ink px-3 py-1 text-xs font-extrabold tracking-[0.6px] text-accent uppercase">
            Sudah diputuskan
          </span>
          <p className="font-display text-[34px] leading-none font-extrabold tracking-[-1.2px] break-words">
            {finalOption.label}
          </p>
          {tiedWithLabels.length > 0 && (
            <p className="text-sm font-semibold">Suaranya seri dengan {joinNames(tiedWithLabels)}. Admin yang memilih.</p>
          )}
          {adminToken && (
            <button
              type="button"
              onClick={() => finalize(true)}
              disabled={busy}
              className="h-11 self-start rounded-[14px] px-1 text-sm font-bold underline underline-offset-4"
            >
              Buka voting lagi
            </button>
          )}
        </section>
      )}

      {error && (
        <p role="alert" className="rounded-xl border-2 border-ink bg-coral/25 px-3 py-2 text-sm font-semibold">
          {error}
        </p>
      )}

      <form onSubmit={vote} className="flex flex-1 flex-col gap-4">
        {!closed && (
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

        <ul className="flex flex-col gap-[9px]">
          {summary.tallies.map(({ option, voters }) => {
            const on = picked.includes(option.id);
            const isFinal = option.id === finalId;
            const pct = summary.respondents ? Math.round((voters.length / summary.respondents) * 100) : 0;
            return (
              <li key={option.id}>
                <button
                  type="button"
                  disabled={closed}
                  aria-pressed={on}
                  onClick={() => pick(option.id)}
                  className={`flex w-full items-center gap-3 rounded-2xl border-2 border-ink px-3.5 py-3 text-left ${
                    isFinal ? "bg-accent" : on ? "bg-white shadow-pop-md" : "bg-peach-soft"
                  }`}
                >
                  {!closed && (
                    <span
                      aria-hidden="true"
                      className={`flex size-[22px] shrink-0 items-center justify-center border-[2.5px] border-ink ${
                        multi ? "rounded-md" : "rounded-full"
                      } ${on ? "bg-primary" : "bg-white"}`}
                    >
                      {on && (multi ? <Check size={12} strokeWidth={3.5} /> : <span className="size-1.5 rounded-full bg-ink" />)}
                    </span>
                  )}
                  <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <span className="flex justify-between gap-2 text-[15px] font-bold">
                      <span className="min-w-0 break-words">
                        {option.label}
                        {!closed && tied.some((t) => t.id === option.id) && (
                          <span className="ml-2 inline-block -rotate-2 rounded-full bg-ink px-2 py-0.5 align-middle text-[10px] font-extrabold tracking-[0.6px] text-accent uppercase">
                            Seri
                          </span>
                        )}
                      </span>
                      <span className="shrink-0">{voters.length} suara</span>
                    </span>
                    <span aria-hidden="true" className="block h-2 overflow-hidden rounded bg-peach-deep">
                      <span className="block h-full rounded bg-sky" style={{ width: `${pct}%` }} />
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {canAdd &&
          (adding === null ? (
            <button
              type="button"
              onClick={() => setAdding("")}
              className="flex h-[46px] items-center justify-center gap-1.5 rounded-[14px] border-2 border-dashed border-ink text-sm font-bold"
            >
              <PlusIcon size={16} /> Tambah pilihan
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <input
                aria-label="Pilihan baru"
                className="pop-input h-12"
                placeholder="Pilihan baru"
                value={adding}
                maxLength={60}
                autoFocus
                autoComplete="off"
                onChange={(e) => setAdding(e.target.value)}
                // Enter must add the option, not submit the vote form.
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void addOption();
                  }
                }}
              />
              <button
                type="button"
                onClick={addOption}
                disabled={busy || !adding.trim()}
                className="h-12 shrink-0 rounded-[14px] border-2 border-ink bg-white px-4 text-sm font-bold disabled:opacity-40"
              >
                Tambah
              </button>
            </div>
          ))}

        {!closed && (
          <>
            {saved && (
              <p role="status" className="text-center text-sm font-semibold">
                Suaramu sudah masuk.
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="pop-btn sticky bottom-4 mt-auto h-[58px] bg-primary text-lg text-on-primary"
            >
              {busy ? "Menyimpan…" : me ? "Ubah suaraku" : "Kirim suaraku"}
              {!busy && <ArrowRight size={20} strokeWidth={2.6} />}
            </button>
            {adminToken && !choosing && (
              <button
                type="button"
                onClick={() => (tied.length > 0 ? setChoosing(true) : finalize(false))}
                disabled={busy}
                className="pop-btn h-12 bg-white text-base shadow-pop-sm"
              >
                Tutup voting
              </button>
            )}
            {adminToken && choosing && tied.length > 0 && (
              <div className="pop-card flex flex-col gap-2.5 p-4">
                <p className="font-display text-[18px] leading-tight font-extrabold">Suaranya seri. Pilih pemenangnya:</p>
                {tied.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => finalize(false, o.id)}
                    disabled={busy}
                    className="pop-btn min-h-12 w-full bg-accent px-3 py-2 text-left text-base break-words shadow-pop-sm"
                  >
                    {o.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setChoosing(false)}
                  disabled={busy}
                  className="h-11 self-start rounded-[14px] px-1 text-sm font-bold underline underline-offset-4"
                >
                  Batal
                </button>
              </div>
            )}
          </>
        )}
      </form>

      <ShareSheet
        open={share.open}
        isNew={share.isNew}
        onClose={() => setShare({ open: false, isNew: false })}
        title={room.title}
        link={link}
        adminLink={adminToken ? `${link}#admin=${encodeURIComponent(adminToken)}` : null}
        message={`Ayo vote "${room.title}" di sini 👉 ${link}`}
        readyLabel="Voting siap!"
        linkLabel="link voting"
        adminNote="Simpan link ini buat nutup voting dari HP lain. Jangan dikirim ke grup ya."
      />
    </main>
  );
}
