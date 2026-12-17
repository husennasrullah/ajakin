"use client";

import { useLayoutEffect, useState } from "react";
import { THEME_KEY } from "@/lib/theme";

function apply(theme: "light" | "dark") {
  document.documentElement.setAttribute("data-theme", theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#14112a" : "#fdfcff");
}

/** Light/dark switch. Dark is opt-in: the phone's own setting is ignored. */
export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  // Re-apply the saved choice too: React Strict Mode clears <html> attributes on the dev remount.
  useLayoutEffect(() => {
    let theme: "light" | "dark" = "light";
    try {
      if (localStorage.getItem(THEME_KEY) === "dark") theme = "dark";
    } catch {}
    apply(theme);
    setDark(theme === "dark");
  }, []);

  const toggle = () => {
    const next = dark ? "light" : "dark";
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
    apply(next);
    setDark(next === "dark");
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Mode gelap"
      aria-pressed={dark}
      className="flex size-11 shrink-0 items-center justify-center rounded-xl text-ink transition-colors duration-150 hover:bg-lilac-tint motion-reduce:transition-none"
    >
      {/* Icons switch with CSS so the right one shows before React hydrates. */}
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="dark:hidden">
        <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z" />
      </svg>
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="hidden dark:block">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
      </svg>
    </button>
  );
}
