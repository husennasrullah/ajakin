/** Accessible on/off switch row (`role="switch"`). */
export function Switch({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-11 items-center justify-between gap-3 rounded-[14px] border-2 border-ink bg-white px-4 py-2 text-left"
    >
      <span>
        <span className="block text-[15px] font-bold">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
      <span
        aria-hidden="true"
        className={`flex h-7 w-12 shrink-0 items-center rounded-full border-2 border-ink p-0.5 transition-colors ${checked ? "bg-primary" : "bg-ground"}`}
      >
        <span
          className={`size-5 rounded-full border-2 border-ink bg-white transition-transform ${checked ? "translate-x-5" : ""}`}
        />
      </span>
    </button>
  );
}
