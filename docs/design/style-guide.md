# Style guide: "Playful pop"

UI rules for every app. Moved out of `AGENTS.md`; they are just as binding. Design files are listed in [README.md](./README.md).

Every screen must look like it belongs to the same family. **Visual source of truth: the design files in this folder** (open the matching file before building or restyling a screen), then the existing code. When unsure, copy an existing screen's patterns.

## Per-app themes
Same design language in every app; **each product has its own palette**. Shared components must use role tokens (`ground`, `primary`, `on-primary`, `accent`), never product colors, so each app only sets its theme.

| Product | Ground | Primary (text on it) | Accent |
|---|---|---|---|
| Kapan Nih? | lilac `#F1EDFF` | violet `#5B3DF5` (white) | lemon `#FFD23F` |
| Sepakat | peach `#FFF1EB` | coral `#FF6B4A` (**ink** text: white fails contrast) | sky `#7CC6FF` |
| Titip | mint tint `#EAFBF3` | green `#0E7C55` (white) | pink `#FF9EC7` |
| Acakin | pink tint `#FFEEF6` | magenta `#C2186B` (white) | lime `#B8F04A` |
| Patungan | cream `#FFF8DC` | honey `#FFB31A` (ink) | lavender `#B9A5FF` |
| Ikutan | blue tint `#EAF4FF` | blue `#1D5FD1` (white) | orange `#FFA24C` |
| Landing | near-white `#FDFCFF` with lilac/cream washes | violet, plus a light tint of each product's color on its card | lemon |

Shared in all themes: ink `#1B1736` (text, borders, shadows), white cards, `muted`, `faint`.

## Tokens (Kapan Nih?; only these)
Shared tokens (ink, muted, faint, lemon, coral, mint, mint-deep, fonts, shadows) and the `.pop-*` classes live in `packages/ui/src/styles/base.css`. Each app's `app/globals.css` imports it and sets its own palette plus the role tokens `ground`, `ground-deep`, `primary`, `on-primary`, `accent`, `focus` under `@theme`; shared components use only role tokens. The table below lists Kapan Nih?'s own tokens. **Never hard-code a new color**; if a new one is truly needed, add it as a token first.

| Token | Hex | Use |
|---|---|---|
| `lilac` | `#F1EDFF` | Page background, inactive chips/buttons |
| `lilac-deep` | `#E4DDFF` | Group headers (e.g. date header in answer form) |
| `ink` | `#1B1736` | Text, all borders, hard shadows |
| `violet` | `#5B3DF5` | Primary action (create, finalize), event card |
| `violet-soft` | `#DCD3FF` | Small text on violet |
| `lemon` | `#FFD23F` | Highlight: best/final slot, secondary CTA, selected dates |
| `lemon-soft` | `#FFE680` | Decorative circle on lemon cards |
| `coral` | `#FF7A59` | "Nggak bisa", error backgrounds (`coral/25`), decoration |
| `mint` | `#7FE0C2` | "Bisa", WhatsApp/share actions |
| `mint-deep` | `#2BB98A` | "Bisa" bars in results |
| `muted` | `#4A4566` | Secondary text |
| `faint` | `#6B6585` | Tertiary text, weekday labels |

Answer colors are fixed: **Bisa = mint, Mungkin = lemon, Nggak bisa = coral.** Don't reassign them.

## Shape & depth
- Borders are **ink, 2–2.5px**. Cards: `.pop-card` (22px radius, 2.5px border, `shadow-pop`).
- Shadows are **hard offset only**: `shadow-pop-sm` (2px), `shadow-pop-md` (3px), `shadow-pop` (4px), `shadow-pop-lg` (5px, hero cards). No blurred/soft shadows.
- Radii: inputs/small buttons 10–14px, buttons 14–18px, cards 20–26px, chips fully rounded.
- Decorative shapes (a lemon circle, a tilted coral square) are allowed sparingly: max one or two per screen, `aria-hidden`, `pointer-events-none`, never covering text (add right padding to text that sits near one).

## Typography
- Display: **Bricolage Grotesque** via `font-display`, weight 800, tight tracking (negative letter-spacing). Body: **Inter** (`font-sans`).
- Scale in use: page hero `36px` · hero result `40px` · final/date headline `34px` · event title `28px` · section heading `20–22px` · body `14–15px` · secondary `13px` · small `12px`. Line height ~1–1.05 for display, 1.45 for paragraphs.
- Labels: `.pop-label` (12px, bold, uppercase, 0.8px tracking, `muted`).
- Times display Indonesian style `19.00` (`formatTime`), dates like `Sabtu, 16 Jan` (`formatDateLong`).

## Components (reuse before creating)
- Buttons: `.pop-btn` + a background (`bg-violet text-white` primary, `bg-lemon` secondary, `bg-mint` share, `bg-white` neutral). Primary CTA height 56–58px; inline buttons ≥ 44px. They press into their shadow on `:active`.
- Inputs: `.pop-input` with a `<label>` (`.pop-label`) above.
- Toggle groups: buttons with `aria-pressed`; selected = filled color + ink border; unselected = `bg-lilac` + transparent border + `#8d87a8` icon.
- Switch: `role="switch"` + `aria-checked` (see `TimePicker`).
- Tabs: segmented control, selected = `bg-ink text-white`.
- Errors: `<p role="alert">` with `rounded-xl border-2 border-ink bg-coral/25`.
- Badges/stickers: small pill `bg-ink text-lemon`, uppercase, slightly rotated (`-rotate-2`/`-rotate-3`).
- Avatars: `AvatarStack` (initials on token colors).
- Modals: native `<dialog>` like `ShareSheet` (bottom sheet on mobile).
- Icons: inline stroke SVG from `packages/ui/src/icons.tsx` (`currentColor`, stroke 2.4–3). Add new icons there in the same style. **Never emoji in the UI.**

## Layout
- Mobile-first, single column, `max-w-md`, `px-5`, vertical gap 14–18px.
- The main action sits at the bottom (`mt-auto`); long forms make it `sticky bottom-4`.
- Must work from 320px to desktop. On desktop the column stays centered; nothing should stretch.
- Text must never overflow: use `truncate`, `min-w-0`, `break-words` where names/titles are user-provided.

## States
- Every async action shows progress in the button label ("Bentar ya…", "Menyimpan…") and disables the button.
- Empty states are friendly and suggest the next step ("Belum ada yang isi. Jadi yang pertama!" + share button).
- Errors are human and actionable, in Indonesian, never raw technical messages.

## Motion
- Only small, fast feedback: press (`active:translate` into shadow), `active:scale-90/95` on small toggles, 100–150ms transitions. No page transitions, bouncing, or looping animations.
- Acakin's wheel spins about 3 seconds once per new draw (for the admin and for viewers when polling picks it up) and stops on the server's winner; reduced motion skips it. The winner then appears in a dialog with a single ~200ms scale/fade pop (`WinnerDialog`), also skipped under reduced motion.
- A small loading spinner may loop only while a user action is pending. `LoadingNotice` appears after 250ms; reduced motion stops the spin.

## Accessibility (required)
- Real `<button>`, `<a href>`, `<label htmlFor>`; never clickable `<div>`s.
- `aria-label` on icon-only buttons; `aria-pressed` on toggles; decorative SVG/shapes `aria-hidden`.
- Touch targets ≥ 44px. Text contrast ≥ 4.5:1 (don't put `muted`/`faint` text on violet or ink).
- Don't rely on color alone: answer buttons carry icons (✓ ? ✕) and labels.

## Don'ts
No gradients, glassmorphism, blurred shadows, emoji, stock illustrations, left-border accent cards, new fonts, or new colors outside the tokens. Don't make screens denser than the existing ones. The six generated product mascots are the illustration exception: each app keeps its transparent art at `public/mascot.png`, and `apps/web/public/mascots/` mirrors them for product cards. Keep the art secondary to headings and controls.

## Copy & tone
- Indonesian, casual and warm, like talking to friends: "Mau kumpul kapan, gengs?", "Fix-kan", "Colek via WA", "Bentar ya…". Use "kamu", never "Anda".
- Short. Buttons are verbs ("Buat & bagikan link", "Simpan jawaban").
- Glossary (keep consistent): acara (event) · tanggal · jam · pilihan (a date/time option) · Bisa / Mungkin / Nggak bisa · Fix-kan (finalize) · link admin · Hasil.

## Landing page exception (`apps/web` only)
The landing page follows `docs/design/landing/barengin.png`, a deliberately **softer** style than the apps: no ink borders, soft tinted shadows (`shadow-soft*`, `shadow-cta`), light color washes, blurred background blobs, and the hero illustration (`apps/web/public/hero-people.webp`, source: `docs/design/landing/hero-people-source.png`). Its classes are `soft-btn-primary`, `soft-btn-outline`, `soft-card`, `soft-label`, `soft-h2` (Tailwind `@utility` in `apps/web/app/globals.css`), with its own tokens there. The "Don'ts" above (gradients, blurred shadows, illustrations) **do not apply to the landing page**; they still apply to every app. Never use `soft-*` or landing tokens in the apps, nor `.pop-*` on the landing page.
On phones (below `md`) the product cards are a swipeable snap row with an icon picker (`apps/web/components/ProductRail.tsx`); from `md` up the same list is a grid. The hero and closing CTA point to `#produk` rather than one product. Keep the landing's desktop product grid at three columns and its typography compact on desktop and phones. Do not apply CSS zoom to shrink it; action targets remain at least 44px tall.
The landing page also has **dark mode**, switched only by the moon/sun button in the nav (`apps/web/components/ThemeToggle.tsx`). It deliberately ignores the phone's `prefers-color-scheme`: the page is light until the visitor taps the button, and the choice is saved in `localStorage` (`lib/theme.ts`). `data-theme="dark"` on `<html>` is set before first paint by an inline script in `app/layout.tsx`, and Tailwind's `dark:` variant is remapped to that attribute in `apps/web/app/globals.css`. The colors live in one `:root[data-theme="dark"]` block that overrides tokens only. Use `bg-surface` (cards, tiles) and `bg-page` instead of `bg-white`, `text-tone-*` for colored text on tints, and `text-night` (stays dark) for text on bright product colors like coral and honey. Keep the nav fitting at 320px (below 355px the brand name is visually hidden). Dark mode is for the landing only; the apps stay light.

## Setting up an app theme
Reuse the same components and tone with the app's own theme (above). Shared components live in `packages/ui`; an app needs `@source` pointing at `packages/ui/src` in its `globals.css` and `@bareng/ui` in `transpilePackages`. App-specific tokens live in each `app/globals.css`. Sepakat's own tokens: `tomato`, `sky`, `peach`, `peach-deep`, `peach-soft` (primary text is **ink**, not white). Titip's own tokens: `forest`, `pink`, `pink-soft`, `mint-tint`, `mint-line`, `mint-pale` (primary text is white). Brand name "Barengin" lives in one place (`packages/ui/src/brand.ts`) so renaming stays a one-line change.
