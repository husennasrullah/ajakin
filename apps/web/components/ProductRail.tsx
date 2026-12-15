"use client";

import { useEffect, useRef, useState } from "react";

export interface RailItem {
  key: string;
  name: string;
  icon: React.ReactNode;
  /** Classes for the picker button when its card is in view. */
  active: string;
  /** Classes for the picker button otherwise. */
  idle: string;
}

/**
 * Phones: the cards become a swipeable row with an icon picker above it.
 * From md up the same list is a plain grid and the picker is hidden.
 */
export function ProductRail({ items, children }: { items: RailItem[]; children: React.ReactNode }) {
  const listRef = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const cards = Array.from(list.children) as HTMLElement[];
        const pad = parseFloat(getComputedStyle(list).paddingLeft) || 0;
        let best = 0;
        let bestDist = Infinity;
        cards.forEach((card, i) => {
          const dist = Math.abs(card.offsetLeft - pad - list.scrollLeft);
          if (dist < bestDist) {
            bestDist = dist;
            best = i;
          }
        });
        // At the far end the last card can't snap to the start; treat it as current.
        if (list.scrollLeft + list.clientWidth >= list.scrollWidth - 4) best = cards.length - 1;
        setCurrent(best);
      });
    };
    list.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      list.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const show = (i: number) => {
    const list = listRef.current;
    const card = list?.children[i] as HTMLElement | undefined;
    if (!list || !card) return;
    const pad = parseFloat(getComputedStyle(list).paddingLeft) || 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({ left: card.offsetLeft - pad, behavior: reduce ? "auto" : "smooth" });
    setCurrent(i);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2.5 md:hidden">
        <div className="flex items-center justify-between gap-2">
          {items.map((item, i) => (
            <button
              key={item.key}
              type="button"
              onClick={() => show(i)}
              aria-label={`Lihat ${item.name}`}
              aria-current={i === current ? "true" : undefined}
              className={`flex size-12 shrink-0 items-center justify-center rounded-2xl transition-[transform,background-color,color] duration-150 active:scale-95 motion-reduce:transition-none ${
                i === current ? `${item.active} -translate-y-0.5 shadow-soft` : item.idle
              }`}
            >
              {item.icon}
            </button>
          ))}
        </div>
        <p className="flex items-center justify-between text-xs font-semibold text-faint">
          <span>Geser untuk lihat aplikasi lain</span>
          <span>
            <span className="text-ink">{current + 1}</span> / {items.length}
          </span>
        </p>
      </div>

      <ul
        ref={listRef}
        className="relative -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pt-1 pb-5 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:p-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>
    </div>
  );
}
