"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AVAILABILITY_KIND,
  dayOfMonth,
  formatDateLong,
  formatDateShort,
  formatTime,
  isAvailability,
  parseSlot,
  scheduleSlots,
  slotKey,
  summarizeSchedule,
  weekdayShort,
  type Availability,
  type SlotTally,
  type RoomSnapshot,
  type ScheduleConfig,
  type ScheduleFinal,
} from "@bareng/core";
import { ArrowRight, AvatarStack, CalendarIcon, Check, Cross, LoadingNotice, Question, ShareIcon, ShareSheet } from "@bareng/ui";
import { Logo } from "@/components/Logo";
import { buildIcs } from "@/lib/ics";
import { loadAdminToken, loadLastName, loadMe, saveAdminToken, saveMe, type Me } from "@/lib/local";

type View = "isi" | "hasil";
type Answers = Record<string, Availability | null>;

const POLL_MS = 5000;

const CHOICES: { value: Availability; label: string; Icon: typeof Check; on: string }[] = [
  { value: "yes", label: "Bisa", Icon: Check, on: "bg-mint" },
  { value: "maybe", label: "Mungkin", Icon: Question, on: "bg-lemon" },
  { value: "no", label: "Nggak bisa", Icon: Cross, on: "bg-coral" },
];

function answersOf(snap: RoomSnapshot, participantId: string): Answers {
  const out: Answers = {};
  for (const e of snap.entries) {
    if (e.participantId === participantId && e.kind === AVAILABILITY_KIND && isAvailability(e.payload.status)) {
      out[e.key] = e.payload.status;
    }
  }
  return out;
}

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

export function RoomClient({ initial }: { initial: RoomSnapshot }) {
  const slug = initial.room.slug;
  const [snap, setSnap] = useState(initial);
  const [me, setMe] = useState<Me | null>(null);
  const [name, setName] = useState("");
  const [answers, setAnswers] = useState<Answers>({});
  const [view, setView] = useState<View>(initial.room.status === "closed" ? "hasil" : "isi");
  const [saving, setSaving] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [share, setShare] = useState<{ open: boolean; isNew: boolean }>({ open: false, isNew: false });
  const [origin, setOrigin] = useState("");

  const { room } = snap;
  const config = room.config as Partial<ScheduleConfig>;
  const closed = room.status === "closed";
  const finalSlot = closed ? ((room.final as Partial<ScheduleFinal> | null)?.slot ?? null) : null;
  const summary = useMemo(
    () => summarizeSchedule(scheduleSlots(snap.room.config as Partial<ScheduleConfig>), snap.participants, snap.entries),
    [snap],
  );
  const respondentNames = snap.participants.map((p) => p.name);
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
      setAnswers(answersOf(initial, stored.participantId));
      setView("hasil");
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

  const answeredCount = Object.values(answers).filter(Boolean).length;

  async function save() {
    setError(null);
    if (!name.trim()) return setError("Isi nama kamu dulu ya.");
    if (answeredCount === 0) return setError("Pilih jawaban untuk minimal satu pilihan.");
    setSaving(true);
    try {
      const data = await postJson(`/api/rooms/${slug}/answers`, {
        participantToken: me?.participantToken,
        name,
        answers,
      });
      const next: Me = { participantId: data.participantId, participantToken: data.participantToken, name: name.trim() };
      saveMe(slug, next);
      setMe(next);
      await refresh();
      setView("hasil");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function finalize(slot: string | null) {
    if (!adminToken || finalizing) return;
    setError(null);
    setFinalizing(true);
    try {
      await postJson(`/api/rooms/${slug}/finalize`, { adminToken, slot });
      await refresh();
      setView("hasil");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan.");
    } finally {
      setFinalizing(false);
    }
  }

  function downloadIcs() {
    if (!finalSlot) return;
    const blob = new Blob([buildIcs({ slug, title: room.title, slot: finalSlot, url: link })], {
      type: "text/calendar;charset=utf-8",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${slug}.ics`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <main className="flex flex-1 flex-col gap-4">
      <LoadingNotice active={saving || finalizing} />
      <div className="flex items-center justify-between">
        <Logo />
        <button
          type="button"
          onClick={() => setShare({ open: true, isNew: false })}
          aria-label="Bagikan link acara"
          className="pop-btn size-11 rounded-[14px] bg-white shadow-pop-sm"
        >
          <ShareIcon size={20} />
        </button>
      </div>

      {/* Event card */}
      <section className="relative flex flex-col gap-2.5 overflow-hidden rounded-[24px] border-[2.5px] border-ink bg-violet px-[18px] py-4 text-white shadow-pop">
        <div aria-hidden="true" className="absolute -right-7 -bottom-9 size-[110px] rounded-full border-[2.5px] border-ink bg-lemon" />
        <span className="relative text-xs font-bold tracking-[0.8px] text-violet-soft uppercase">
          {adminToken ? "Acara kamu" : "Kamu diajak ke"}
        </span>
        <h1 className="relative pr-16 font-display text-[28px] leading-[1.05] font-extrabold tracking-[-0.8px] break-words">
          {room.title}
        </h1>
        <div className="relative flex min-h-7 items-center gap-2.5 pr-20">
          {respondentNames.length > 0 && <AvatarStack names={respondentNames} />}
          <span className="text-[13px] font-semibold">
            {respondentNames.length > 0
              ? `${respondentNames.length} orang sudah isi`
              : "Belum ada yang isi. Jadi yang pertama!"}
          </span>
        </div>
      </section>

      {finalSlot && (
        <section className="pop-card flex flex-col gap-3 bg-lemon p-4 shadow-pop-lg" aria-live="polite">
          <span className="-rotate-2 self-start rounded-full bg-ink px-3 py-1 text-xs font-extrabold tracking-[0.6px] text-lemon uppercase">
            Fix, jadi!
          </span>
          <SlotHeadline slot={finalSlot} size="text-[34px]" />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={downloadIcs} className="pop-btn h-11 rounded-[14px] bg-white px-4 text-sm shadow-pop-sm">
              <CalendarIcon size={18} /> Tambah ke kalender
            </button>
            {adminToken && (
              <button
                type="button"
                onClick={() => finalize(null)}
                disabled={finalizing}
                className="h-11 rounded-[14px] px-3 text-sm font-bold underline underline-offset-4"
              >
                Buka voting lagi
              </button>
            )}
          </div>
        </section>
      )}

      {!closed && (
        <div role="tablist" aria-label="Tampilan" className="grid grid-cols-2 gap-1 rounded-[16px] border-2 border-ink bg-white p-1">
          {(["isi", "hasil"] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={`h-10 rounded-[12px] text-sm font-bold transition-colors ${view === v ? "bg-ink text-white" : "text-muted"}`}
            >
              {v === "isi" ? (me ? "Ubah jawaban" : "Isi jadwal") : `Hasil (${summary.respondents})`}
            </button>
          ))}
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-xl border-2 border-ink bg-coral/25 px-3 py-2 text-sm font-semibold">
          {error}
        </p>
      )}

      {view === "isi" && !closed ? (
        <AnswerForm
          dates={config.dates ?? []}
          times={config.times ?? []}
          name={name}
          setName={setName}
          answers={answers}
          setAnswers={setAnswers}
          saving={saving}
          onSave={save}
          isEdit={!!me}
        />
      ) : (
        <Results
          ranked={summary.ranked}
          best={summary.best}
          total={snap.participants.length}
          finalSlot={finalSlot}
          isAdmin={!!adminToken && !closed}
          onFinalize={finalize}
          onInvite={() => setShare({ open: true, isNew: false })}
        />
      )}

      <ShareSheet
        open={share.open}
        isNew={share.isNew}
        onClose={() => setShare({ open: false, isNew: false })}
        title={room.title}
        link={link}
        adminLink={adminToken ? `${link}#admin=${encodeURIComponent(adminToken)}` : null}
        message={`Ayo pilih tanggal buat "${room.title}" di sini 👉 ${link}`}
        readyLabel="Acara siap!"
        linkLabel="link acara"
        adminNote="Simpan link ini buat ngatur acara dari HP lain. Jangan dikirim ke grup ya."
      />
    </main>
  );
}

// ---------------------------------------------------------------------------

/** Big date, with the time on its own line when there is one. */
function SlotHeadline({ slot, size }: { slot: string; size: string }) {
  const { date, time } = parseSlot(slot);
  return (
    <div className="relative">
      <p className={`font-display ${size} leading-none font-extrabold tracking-[-1.2px]`}>{formatDateLong(date)}</p>
      {time && <p className="mt-1.5 font-display text-2xl font-extrabold tracking-[-0.5px]">pukul {formatTime(time)}</p>}
    </div>
  );
}

function ChoiceButtons({
  label,
  value,
  onPick,
}: {
  label: string;
  value: Availability | null | undefined;
  onPick: (v: Availability) => void;
}) {
  return (
    <div className="flex shrink-0 gap-1" role="group" aria-label={label}>
      {CHOICES.map(({ value: v, label: l, Icon, on }) => {
        const active = value === v;
        return (
          <button
            key={v}
            type="button"
            aria-label={l}
            aria-pressed={active}
            onClick={() => onPick(v)}
            className={`flex h-10 w-11 items-center justify-center rounded-[11px] border-2 transition-transform duration-100 active:scale-90 ${
              active ? `${on} border-ink text-ink` : "border-transparent bg-lilac text-[#8d87a8]"
            }`}
          >
            <Icon size={18} />
          </button>
        );
      })}
    </div>
  );
}

function DateBadge({ date }: { date: string }) {
  return (
    <div className="w-10 shrink-0 text-center leading-none" aria-hidden="true">
      <div className="text-[10px] font-bold text-faint uppercase">{weekdayShort(date)}</div>
      <div className="mt-0.5 font-display text-xl font-extrabold">{dayOfMonth(date)}</div>
    </div>
  );
}

function AnswerForm({
  dates,
  times,
  name,
  setName,
  answers,
  setAnswers,
  saving,
  onSave,
  isEdit,
}: {
  dates: string[];
  times: string[];
  name: string;
  setName: (v: string) => void;
  answers: Answers;
  setAnswers: React.Dispatch<React.SetStateAction<Answers>>;
  saving: boolean;
  onSave: () => void;
  isEdit: boolean;
}) {
  const pick = (slot: string, value: Availability) =>
    setAnswers((prev) => ({ ...prev, [slot]: prev[slot] === value ? null : value }));
  const allYes = (date: string) =>
    setAnswers((prev) => ({ ...prev, ...Object.fromEntries(times.map((t) => [slotKey(date, t), "yes" as const])) }));

  return (
    <form
      className="flex flex-1 flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSave();
      }}
    >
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

      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-[22px] font-extrabold tracking-[-0.5px]">Kamu bisa kapan?</h2>
        <span className="text-xs text-muted">Bisa · Mungkin · Nggak</span>
      </div>

      {times.length === 0 ? (
        <ul className="flex flex-col gap-[7px]">
          {dates.map((date) => (
            <li key={date} className="flex h-[52px] items-center gap-3 rounded-2xl border-2 border-ink bg-white pr-1.5 pl-3">
              <DateBadge date={date} />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{formatDateLong(date)}</span>
              <ChoiceButtons label={formatDateLong(date)} value={answers[date]} onPick={(v) => pick(date, v)} />
            </li>
          ))}
        </ul>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {dates.map((date) => (
            <li key={date} className="overflow-hidden rounded-[18px] border-2 border-ink bg-white">
              <div className="flex items-center gap-3 border-b-2 border-ink bg-lilac-deep py-2 pr-2 pl-3">
                <DateBadge date={date} />
                <span className="min-w-0 flex-1 truncate text-sm font-bold">{formatDateLong(date)}</span>
                <button
                  type="button"
                  onClick={() => allYes(date)}
                  className="h-9 shrink-0 rounded-[10px] border-2 border-ink bg-white px-2.5 text-xs font-bold"
                >
                  Bisa semua
                </button>
              </div>
              <ul>
                {times.map((time, i) => {
                  const slot = slotKey(date, time);
                  return (
                    <li
                      key={slot}
                      className={`flex h-[52px] items-center gap-3 pr-1.5 pl-4 ${i ? "border-t-[1.5px] border-dashed border-[#d6d0ec]" : ""}`}
                    >
                      <span className="flex-1 font-display text-lg font-extrabold">{formatTime(time)}</span>
                      <ChoiceButtons
                        label={`${formatDateLong(date)} pukul ${formatTime(time)}`}
                        value={answers[slot]}
                        onPick={(v) => pick(slot, v)}
                      />
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      )}

      <button type="submit" disabled={saving} className="pop-btn sticky bottom-4 mt-auto h-14 bg-lemon text-lg text-ink">
        {saving ? "Menyimpan…" : isEdit ? "Simpan perubahan" : "Simpan & lihat hasil"}
        {!saving && <ArrowRight size={20} strokeWidth={2.6} />}
      </button>
    </form>
  );
}

function TallyBar({ t, total }: { t: SlotTally; total: number }) {
  const pct = (n: number) => (total ? `${(n / total) * 100}%` : "0%");
  return (
    <div className="flex h-3 flex-1 overflow-hidden rounded-md bg-[#eeeaf9]" aria-hidden="true">
      <span className="bg-mint-deep" style={{ width: pct(t.yes.length) }} />
      <span className="bg-lemon" style={{ width: pct(t.maybe.length) }} />
    </div>
  );
}

function SlotLabel({ slot, highlight }: { slot: string; highlight: boolean }) {
  const { date, time } = parseSlot(slot);
  return (
    <span className={`w-[104px] shrink-0 leading-tight ${highlight ? "text-violet" : ""}`}>
      <span className="block text-sm font-semibold">{formatDateShort(date)}</span>
      {time && <span className="block text-xs font-bold text-muted">{formatTime(time)}</span>}
    </span>
  );
}

function Results({
  ranked,
  best,
  total,
  finalSlot,
  isAdmin,
  onFinalize,
  onInvite,
}: {
  ranked: SlotTally[];
  best: SlotTally | null;
  total: number;
  finalSlot: string | null;
  isAdmin: boolean;
  onFinalize: (slot: string) => void;
  onInvite: () => void;
}) {
  const others = best && !finalSlot ? ranked.filter((t) => t !== best) : ranked;

  return (
    <div className="flex flex-1 flex-col gap-4">
      {best && !finalSlot ? (
        <section className="relative flex flex-col gap-1.5 overflow-hidden rounded-[26px] border-[2.5px] border-ink bg-lemon px-5 pt-[18px] pb-5 shadow-pop-lg">
          <div aria-hidden="true" className="absolute -top-8 -right-8 size-[120px] rounded-full bg-lemon-soft" />
          <span className="relative mb-1.5 -rotate-3 self-start rounded-full bg-ink px-3 py-1 text-xs font-extrabold tracking-[0.6px] text-lemon uppercase">
            Paling banyak bisa
          </span>
          <SlotHeadline slot={best.slot} size="text-[40px]" />
          <div className="relative mt-2 flex items-center justify-between gap-2">
            <span className="text-[15px] font-bold">
              {best.yes.length} dari {total} orang bisa
              {best.maybe.length > 0 && <span className="font-semibold text-muted"> · {best.maybe.length} mungkin</span>}
            </span>
            {best.yes.length > 0 && <AvatarStack names={best.yes} size={30} />}
          </div>
          {isAdmin && (
            <button type="button" onClick={() => onFinalize(best.slot)} className="pop-btn relative mt-3 h-12 bg-violet text-base text-white">
              Fix-kan yang ini
            </button>
          )}
        </section>
      ) : (
        !finalSlot && (
          <section className="pop-card flex flex-col items-start gap-3 p-5">
            <p className="font-display text-xl font-extrabold">Belum ada pemenang</p>
            <p className="text-sm text-muted">Kirim link ke grup biar makin banyak yang isi.</p>
            <button type="button" onClick={onInvite} className="pop-btn h-11 rounded-[14px] bg-mint px-4 text-sm shadow-pop-sm">
              <ShareIcon size={18} /> Ajak teman
            </button>
          </section>
        )
      )}

      {others.length > 0 && (
        <>
          <div className="mt-1 flex items-baseline justify-between">
            <h2 className="font-display text-xl font-extrabold tracking-[-0.4px]">
              {best && !finalSlot ? "Pilihan lainnya" : "Semua pilihan"}
            </h2>
            <div className="flex gap-2.5 text-xs text-muted" aria-hidden="true">
              <span className="flex items-center gap-1">
                <span className="size-2.5 rounded-[3px] bg-mint-deep" />
                Bisa
              </span>
              <span className="flex items-center gap-1">
                <span className="size-2.5 rounded-[3px] border border-ink bg-lemon" />
                Mungkin
              </span>
            </div>
          </div>

          <ul className="rounded-[20px] border-2 border-ink bg-white px-3.5 py-1.5">
            {others.map((t, i) => (
              <li key={t.slot} className={i ? "border-t-[1.5px] border-dashed border-[#d6d0ec]" : ""}>
                <details className="group">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 py-1.5 [&::-webkit-details-marker]:hidden">
                    <SlotLabel slot={t.slot} highlight={t.slot === finalSlot} />
                    <TallyBar t={t} total={total} />
                    <span className="w-9 shrink-0 text-right text-[13px] font-bold">
                      {t.yes.length}/{total}
                    </span>
                  </summary>
                  <div className="flex flex-col gap-1 pb-3 text-[13px] text-muted">
                    <p>
                      <b className="text-ink">Bisa:</b> {t.yes.join(", ") || "-"}
                    </p>
                    {t.maybe.length > 0 && (
                      <p>
                        <b className="text-ink">Mungkin:</b> {t.maybe.join(", ")}
                      </p>
                    )}
                    {t.no.length > 0 && (
                      <p>
                        <b className="text-ink">Nggak bisa:</b> {t.no.join(", ")}
                      </p>
                    )}
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => onFinalize(t.slot)}
                        className="mt-1 self-start text-sm font-bold text-violet underline underline-offset-4"
                      >
                        Fix-kan pilihan ini
                      </button>
                    )}
                  </div>
                </details>
              </li>
            ))}
          </ul>
          <p className="text-center text-xs text-faint">Tap pilihan untuk lihat siapa aja</p>
        </>
      )}
    </div>
  );
}
