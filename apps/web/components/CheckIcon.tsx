import { Check } from "@bareng/ui";

/** Small mint tick used in perk lists. */
export function CheckIcon() {
  return (
    <span aria-hidden="true" className="flex size-6 items-center justify-center rounded-full bg-mint-tint text-mint-text">
      <Check size={14} strokeWidth={3.2} />
    </span>
  );
}
