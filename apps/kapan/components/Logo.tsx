import Link from "next/link";
import { CalendarIcon } from "./icons";

export function Logo() {
  return (
    <Link href="/" className="relative inline-flex items-center gap-2 self-start rounded-xl" aria-label="Kapan Nih? beranda">
      <span className="flex size-9 items-center justify-center rounded-[11px] border-[2.5px] border-ink bg-violet text-white shadow-pop-sm">
        <CalendarIcon size={20} strokeWidth={2.4} />
      </span>
      <span className="font-display text-[21px] font-extrabold tracking-[-0.5px]">Kapan Nih?</span>
    </Link>
  );
}
