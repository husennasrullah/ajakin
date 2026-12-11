import { BRAND_NAME } from "@bareng/ui";

/** Three overlapping circles, one per product color. */
export function BrandMark() {
  return (
    <span aria-hidden="true" className="relative block h-9 w-11">
      <span className="absolute top-1 left-0 size-[26px] rounded-full border-[2.5px] border-ink bg-primary" />
      <span className="absolute top-0 left-2.5 size-[26px] rounded-full border-[2.5px] border-ink bg-coral" />
      <span className="absolute top-2 left-[18px] size-[26px] rounded-full border-[2.5px] border-ink bg-mint" />
    </span>
  );
}

export function BrandName({ className = "" }: { className?: string }) {
  return <span className={`font-display font-extrabold ${className}`}>{BRAND_NAME}</span>;
}
