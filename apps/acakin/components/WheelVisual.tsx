"use client";

import { useEffect, useRef, useState } from "react";

export const SPIN_MS = 3200;

const SIZE = 240;
const C = SIZE / 2;
const R = 112;
const TURNS = 5;
const HUB = 24;
const LABEL_OUTER = R - 12;
const LABEL_INNER = HUB + 8;
// Above this many slices names become unreadable, so only the colors remain.
export const WHEEL_LABEL_LIMIT = 24;

const FILLS = [
  { fill: "var(--color-accent)", text: "var(--color-ink)" },
  { fill: "var(--color-ground-deep)", text: "var(--color-ink)" },
  { fill: "white", text: "var(--color-ink)" },
  { fill: "var(--color-primary)", text: "var(--color-on-primary)" },
] as const;

function point(angle: number, radius: number): string {
  const rad = (angle * Math.PI) / 180;
  return `${(C + radius * Math.sin(rad)).toFixed(2)} ${(C - radius * Math.cos(rad)).toFixed(2)}`;
}

function slicePath(start: number, end: number): string {
  return `M${C} ${C}L${point(start, R)}A${R} ${R} 0 ${end - start > 180 ? 1 : 0} 1 ${point(end, R)}Z`;
}

function shortName(name: string, max: number): string {
  return name.length > max ? `${name.slice(0, max - 1)}…` : name;
}

function mod(value: number, by: number): number {
  return ((value % by) + by) % by;
}

/** Rotation (clockwise, degrees) that puts a slice center under the top pointer. */
function landingAngle(index: number, count: number, jitter = 0): number {
  const slice = 360 / count;
  return mod(-((index + 0.5) * slice + jitter * slice), 360);
}

/**
 * The server picks the winner; this only animates toward it. While `spinning`
 * flips to true the wheel turns a few times and stops on `winnerId`.
 */
export function WheelVisual({
  members,
  winnerId,
  excludedIds,
  spinning,
  onSpinEnd,
}: {
  members: { id: string; name: string }[];
  winnerId?: string;
  excludedIds: ReadonlySet<string>;
  spinning: boolean;
  onSpinEnd: () => void;
}) {
  const count = members.length;
  const winnerIndex = winnerId ? members.findIndex((member) => member.id === winnerId) : -1;
  const [rotation, setRotation] = useState(() => (winnerIndex >= 0 ? landingAngle(winnerIndex, count) : 0));
  const [animating, setAnimating] = useState(false);
  const endRef = useRef(onSpinEnd);
  useEffect(() => {
    endRef.current = onSpinEnd;
  }, [onSpinEnd]);

  useEffect(() => {
    if (!spinning) {
      // At rest, keep the current result under the pointer even if names were added.
      if (winnerIndex >= 0) setRotation((r) => r - mod(r, 360) + landingAngle(winnerIndex, count));
      return;
    }
    if (winnerIndex < 0) {
      endRef.current();
      return;
    }
    // Land somewhere inside the slice, not always dead center, so it feels less mechanical.
    const jitter = (Math.random() - 0.5) * 0.6;
    setAnimating(true);
    setRotation((r) => r - mod(r, 360) + 360 * TURNS + landingAngle(winnerIndex, count, jitter));
    const timer = window.setTimeout(() => {
      setAnimating(false);
      endRef.current();
    }, SPIN_MS + 80);
    return () => window.clearTimeout(timer);
    // Only a new spin or a changed roster should move the wheel.
  }, [spinning, winnerIndex, count]);

  const slice = count > 0 ? 360 / count : 360;
  const restRotation = winnerIndex >= 0 ? landingAngle(winnerIndex, count) : 0;
  const showLabels = count <= WHEEL_LABEL_LIMIT;
  const fontSize = count <= 6 ? 14 : count <= 10 ? 13 : count <= 16 ? 11 : 9;
  // Bold display glyphs average ~0.62em; keep names clear of the hub.
  const maxChars = Math.floor((LABEL_OUTER - LABEL_INNER) / (fontSize * 0.62));
  const label = count === 0
    ? "Roda kosong"
    : `Roda dengan ${count} nama: ${members.slice(0, 30).map((member) => member.name).join(", ")}${count > 30 ? ", dan lainnya" : ""}`;

  return (
    <div className="relative mx-auto mb-1 w-full max-w-[272px] pt-5">
      <div className="drop-shadow-[4px_4px_0_var(--color-ink)]">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          role="img"
          aria-label={label}
          className="block aspect-square w-full"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: animating ? `transform ${SPIN_MS}ms cubic-bezier(.12,.62,.12,1)` : "none",
          }}
        >
          <circle cx={C} cy={C} r={R + 4} fill="var(--color-ink)" />
          {count === 0 && <circle cx={C} cy={C} r={R} fill="white" />}
          {count === 1 && <circle cx={C} cy={C} r={R} fill={FILLS[0].fill} />}
          {count > 1 && members.map((member, index) => {
            // Avoid two neighbouring slices sharing a color when the cycle wraps.
            const colorIndex = index === count - 1 && count % FILLS.length === 1 ? 2 : index % FILLS.length;
            const excluded = excludedIds.has(member.id);
            return (
              <path
                key={member.id}
                d={slicePath(index * slice, (index + 1) * slice)}
                fill={excluded ? "white" : FILLS[colorIndex]!.fill}
                stroke="var(--color-ink)"
                strokeWidth={count > 40 ? 1 : 2}
                strokeLinejoin="round"
              />
            );
          })}
          {showLabels && members.map((member, index) => {
            const colorIndex = count === 1 ? 0 : index === count - 1 && count % FILLS.length === 1 ? 2 : index % FILLS.length;
            const excluded = excludedIds.has(member.id);
            const mid = (index + 0.5) * slice;
            // Flip labels that rest on the left half so none read upside down once stopped.
            const flipped = count > 1 && mod(mid + restRotation, 360) > 180;
            return (
              <text
                key={member.id}
                transform={`rotate(${flipped ? mid + 90 : mid - 90} ${C} ${C})`}
                x={flipped ? C - LABEL_OUTER : C + LABEL_OUTER}
                y={C}
                dominantBaseline="central"
                textAnchor={flipped ? "start" : "end"}
                fontSize={fontSize}
                fontWeight={800}
                fill={excluded ? "var(--color-ink)" : FILLS[colorIndex]!.text}
                opacity={excluded ? 0.35 : 1}
                textDecoration={excluded ? "line-through" : undefined}
                className="font-display"
                aria-hidden="true"
              >
                {shortName(member.name, maxChars)}
              </text>
            );
          })}
          {count === 0 && (
            <text x={C} y={C - 44} textAnchor="middle" fontSize={14} fontWeight={700} fill="var(--color-muted)" aria-hidden="true">
              Tambah nama dulu
            </text>
          )}
          <circle cx={C} cy={C} r={HUB} fill="var(--color-ink)" />
          <circle cx={C} cy={C} r={9} fill="var(--color-accent)" />
        </svg>
      </div>
      <svg
        aria-hidden="true"
        viewBox="0 0 36 38"
        className="absolute top-0 left-1/2 w-8 -translate-x-1/2"
      >
        <path d="M4 3h28L18 34Z" fill="var(--color-primary)" stroke="var(--color-ink)" strokeWidth="3.5" strokeLinejoin="round" />
        <circle cx="18" cy="13" r="3.5" fill="white" />
      </svg>
    </div>
  );
}
