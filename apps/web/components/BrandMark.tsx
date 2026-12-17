import { BRAND_NAME } from "@bareng/ui";

/** Three overlapping circles, one per product color. */
export function BrandMark() {
  return (
    <span aria-hidden="true" className="relative block h-9 w-12">
      <span className="absolute top-1.5 left-0 size-[26px] rounded-full bg-primary" />
      <span className="absolute top-0 left-3 size-[26px] rounded-full bg-coral mix-blend-multiply dark:mix-blend-screen" />
      <span className="absolute top-2.5 left-[20px] size-[28px] rounded-full bg-mint mix-blend-multiply dark:mix-blend-screen" />
    </span>
  );
}

export function BrandName({ className = "" }: { className?: string }) {
  return <span className={`font-display font-extrabold ${className}`}>{BRAND_NAME}</span>;
}
