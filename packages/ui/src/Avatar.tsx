const COLORS = ["bg-coral", "bg-mint", "bg-lemon", "bg-ground-deep", "bg-white"];

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const letters = parts.length > 1 ? parts[0]![0]! + parts[1]![0]! : name.trim().slice(0, 2);
  return letters.toUpperCase();
}

function colorFor(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COLORS[h % COLORS.length]!;
}

/** Overlapping initials; shows at most `max` then "+N". */
export function AvatarStack({ names, max = 3, size = 28 }: { names: string[]; max?: number; size?: number }) {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  const style = { width: size, height: size, marginLeft: -size * 0.3 };
  return (
    <div className="flex pl-[0.3em]" aria-label={names.join(", ")} role="img">
      {shown.map((n, i) => (
        <span
          key={`${n}-${i}`}
          style={style}
          className={`${colorFor(n)} flex items-center justify-center rounded-full border-2 border-ink text-[11px] font-extrabold text-ink`}
        >
          {initials(n)}
        </span>
      ))}
      {rest > 0 && (
        <span
          style={style}
          className="flex items-center justify-center rounded-full border-2 border-ink bg-white text-[11px] font-extrabold text-ink"
        >
          +{rest}
        </span>
      )}
    </div>
  );
}
