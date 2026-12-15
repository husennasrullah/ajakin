"use client";

import { useEffect, useRef } from "react";
import { ChatIcon, Cross } from "@bareng/ui";

/** Celebrates a wheel result once the spin stops. The result card below stays as the record. */
export function WinnerDialog({
  winner,
  onClose,
  onShare,
}: {
  winner: { number: number; name: string } | null;
  onClose: () => void;
  onShare: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (winner && !dialog.open) dialog.showModal();
    if (!winner && dialog.open) dialog.close();
  }, [winner]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => event.target === ref.current && onClose()}
      aria-labelledby="winner-title"
      className="m-auto w-[calc(100%-40px)] max-w-sm overflow-visible bg-transparent p-0 text-ink backdrop:bg-ink/50"
    >
      {winner && (
        <div className="winner-pop relative rounded-[26px] border-[2.5px] border-ink bg-primary px-5 pt-6 pb-5 text-center text-on-primary shadow-pop-lg">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-[14px] border-2 border-ink bg-white text-ink"
          >
            <Cross size={18} />
          </button>
          <span className="winner-sticker inline-block -rotate-3 rounded-full border-2 border-ink bg-accent px-3 py-1 text-[11px] font-extrabold tracking-[0.6px] text-ink uppercase">
            Kocokan ke-{winner.number}
          </span>
          <p className="mt-4 text-sm font-semibold">Yang terpilih</p>
          <h2 id="winner-title" className="mt-1 break-words font-display text-[44px] leading-none font-extrabold tracking-[-1.2px]">
            {winner.name}!
          </h2>
          <div className="mt-6 flex flex-col gap-2.5">
            <button type="button" onClick={onShare} className="pop-btn h-[52px] bg-accent text-base text-ink">
              <ChatIcon size={20} /> Kirim hasil ke grup
            </button>
            <button type="button" onClick={onClose} className="pop-btn h-12 bg-white text-base text-ink">
              Oke, sip
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
