import Link from "next/link";

/** Square product mark + wordmark that links home. `icon` is an icon element. */
export function ProductLogo({ name, icon }: { name: string; icon: React.ReactNode }) {
  return (
    <Link href="/" className="relative inline-flex items-center gap-2 self-start rounded-xl" aria-label={`${name} beranda`}>
      <span className="flex size-9 items-center justify-center rounded-[11px] border-[2.5px] border-ink bg-primary text-on-primary shadow-pop-sm">
        {icon}
      </span>
      <span className="font-display text-[21px] font-extrabold tracking-[-0.5px]">{name}</span>
    </Link>
  );
}
