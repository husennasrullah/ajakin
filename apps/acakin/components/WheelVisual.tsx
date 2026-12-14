/** A visual cue only; the server determines and records the winner. */
export function WheelVisual({ count, spinning }: { count: number; spinning: boolean }) {
  return (
    <div className="relative mx-auto my-1 size-[216px]">
      <svg
        viewBox="0 0 224 224"
        role="img"
        aria-label={`Roda dengan ${count} nama`}
        className={`size-full ${spinning ? "wheel-spin" : ""}`}
        style={{ filter: "drop-shadow(4px 4px 0 var(--color-ink))" }}
      >
        <circle cx="112" cy="112" r="108" fill="white" stroke="var(--color-ink)" strokeWidth="5" />
        <path d="M112 112V4A108 108 0 0 1 220 112Z" fill="var(--color-accent)" stroke="var(--color-ink)" strokeWidth="2" />
        <path d="M112 112H220A108 108 0 0 1 112 220Z" fill="var(--color-ground-deep)" stroke="var(--color-ink)" strokeWidth="2" />
        <path d="M112 112V220A108 108 0 0 1 4 112Z" fill="white" stroke="var(--color-ink)" strokeWidth="2" />
        <path d="M112 112H4A108 108 0 0 1 112 4Z" fill="var(--color-primary)" stroke="var(--color-ink)" strokeWidth="2" />
        <circle cx="112" cy="112" r="18" fill="var(--color-ink)" />
        <circle cx="112" cy="112" r="8" fill="white" />
      </svg>
      <span aria-hidden="true" className="absolute top-0 left-1/2 -translate-x-1/2 border-x-[12px] border-t-[23px] border-x-transparent border-t-ink" />
    </div>
  );
}
