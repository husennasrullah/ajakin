"use client";

import { useEffect, useState } from "react";

/** Delayed so quick actions do not flash a loading notice. */
export function LoadingNotice({ active, label = "Bentar ya…" }: { active: boolean; label?: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!active) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), 250);
    return () => window.clearTimeout(timer);
  }, [active]);

  if (!visible || !active) return null;
  return (
    <div role="status" className="pointer-events-none fixed top-1/2 left-1/2 z-50 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full border-2 border-ink bg-white px-4 py-2 text-sm font-bold text-ink shadow-pop">
      <span aria-hidden="true" className="pop-spinner" />
      {label}
    </div>
  );
}
