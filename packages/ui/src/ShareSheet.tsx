"use client";

import { useEffect, useRef, useState } from "react";
import { ChatIcon, Check, CopyIcon, Cross, LockIcon, ShareIcon } from "./icons";

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked: the text is selectable as a fallback.
    }
  }
  return (
    <div className="flex items-center gap-2 rounded-[14px] border-2 border-ink bg-ground p-1.5 pl-3">
      <span className="min-w-0 flex-1 truncate text-sm font-semibold select-all" title={value}>
        {value}
      </span>
      <button
        type="button"
        onClick={copy}
        aria-label={`Salin ${label}`}
        className="flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] border-2 border-ink bg-white px-3 text-[13px] font-bold"
      >
        {copied ? <Check size={16} /> : <CopyIcon size={16} />}
        {copied ? "Tersalin" : "Salin"}
      </button>
    </div>
  );
}

/** Bottom sheet with the public link, WhatsApp/share buttons and (for the owner) the secret admin link. */
export function ShareSheet({
  open,
  onClose,
  title,
  link,
  adminLink,
  isNew,
  message,
  readyLabel,
  linkLabel,
  adminNote,
}: {
  open: boolean;
  onClose: () => void;
  /** Passed to the native share dialog. */
  title: string;
  link: string;
  adminLink: string | null;
  isNew: boolean;
  /** Text sent via WhatsApp / native share; include the link. */
  message: string;
  /** Sticker shown right after creating, e.g. "Acara siap!". */
  readyLabel: string;
  /** What the public link is called, e.g. "link acara". */
  linkLabel: string;
  /** Explains what the admin link is for. */
  adminNote: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => setCanShare(typeof navigator !== "undefined" && "share" in navigator), []);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="share-title"
      className="m-auto mb-0 w-full max-w-md rounded-t-[28px] border-[2.5px] border-b-0 border-ink bg-white p-0 text-ink backdrop:bg-ink/40 sm:mb-auto sm:rounded-[28px] sm:border-b-[2.5px]"
    >
      <div className="flex flex-col gap-4 p-5 pb-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            {isNew && (
              <span className="mb-2 inline-block -rotate-2 rounded-full bg-ink px-3 py-1 text-xs font-extrabold tracking-[0.6px] text-accent uppercase">
                {readyLabel}
              </span>
            )}
            <h2 id="share-title" className="font-display text-2xl font-extrabold tracking-[-0.6px]">
              Kirim ke grup
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex size-11 items-center justify-center rounded-[14px] border-2 border-ink bg-ground"
          >
            <Cross size={18} />
          </button>
        </div>

        <CopyRow label={linkLabel} value={link} />

        <div className="flex gap-2.5">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="pop-btn h-[52px] flex-1 bg-mint text-base text-ink"
          >
            <ChatIcon size={20} /> Kirim via WhatsApp
          </a>
          {canShare && (
            <button
              type="button"
              aria-label="Bagikan lewat aplikasi lain"
              onClick={() => navigator.share({ title, text: message }).catch(() => {})}
              className="pop-btn size-[52px] bg-white"
            >
              <ShareIcon size={20} />
            </button>
          )}
        </div>

        {adminLink && (
          <div className="flex flex-col gap-2 rounded-[18px] border-2 border-dashed border-ink bg-accent/30 p-3.5">
            <div className="flex items-center gap-2 text-sm font-bold">
              <LockIcon size={16} /> Link admin (rahasia)
            </div>
            <p className="text-[13px] leading-snug text-muted">{adminNote}</p>
            <CopyRow label="link admin" value={adminLink} />
          </div>
        )}
      </div>
    </dialog>
  );
}
