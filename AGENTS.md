# AGENTS.md

Rules for any AI coding agent (and human) working in this repo. Read this file and `PLAN.md` before changing anything. If a rule here conflicts with a direct instruction from the user, the user wins; if you change a convention, update this file in the same change.

---

## 1. What this is

A monorepo of small, no-login "create → share a link → everyone fills it in" web apps for Indonesian users, under one umbrella brand. The umbrella name is **"Barengin"** (domain `barengin.web.id`); the repo and packages use the code name `bareng`.

| App | Status | Room type | URL |
|---|---|---|---|
| `apps/kapan`: **Kapan Nih?** (group date/time picker) | MVP built + time slots | `schedule` | `kapan-nih.barengin.web.id` |
| `apps/sepakat`: **Sepakat** (quick poll) | MVP built (create, vote, add option, close/reopen) | `poll` | `sepakat.barengin.web.id` |
| `apps/titip`: **Titip** (shared shopping list) | MVP built (create, add items, shopper ticks, close/reopen) | `list` | `titip.barengin.web.id` |
| `apps/acakin`: **Acakin** (wheel, groups, secret gift exchange) | MVP live | `draw` | `acakin.barengin.web.id` |
| `apps/patungan`: **Patungan** (equal shares, split bill, fundraising) | MVP live | `bill` | `patungan.barengin.web.id` |
| `apps/ikutan`: **Ikutan** (signup list with quota and reserve queue) | MVP live | `signup` | `ikutan.barengin.web.id` |
| `apps/web`: **landing page** for all six apps | built (static) | none | `barengin.web.id` |

All apps live in this repo and share one room engine (`packages/core`), shared UI (`packages/ui`) and **one Supabase database**. All six apps and the landing page are live as separate Vercel projects. Web only, no native app.

### Current state (handoff)

- All three apps (`apps/kapan`, `apps/sepakat`, `apps/titip`), landing page (`apps/web`), shared UI (`packages/ui`), and room engine (`packages/core`) are built, unit-tested, type-checked, committed, and pushed to `main`.
- Vercel deployment (live on `barengin.web.id`): each app is a separate Vercel project with **Root Directory** set to `apps/<app>` (e.g. `apps/sepakat`), Framework preset set to **Next.js**, and "Include source files outside of Root Directory" enabled.
- Supabase project is connected via `.env.local` in each app folder. The initial migration covers all room types (`schedule`, `poll`, `list`).
- Sepakat (`apps/sepakat`): voting poll MVP (create, vote, add option, finalize/reopen, copy link).
- Titip (`apps/titip`): shared shopping list MVP (create, add items, shopper ticks items, status update).
- Acakin (`apps/acakin`): MVP for wheel, balanced groups, and secret gift exchange. Needs `supabase/migrations/20261214000000_add_new_room_types.sql` (applied to the live database on 2026-12-15); it also adds atomic room entry replacement for gift assignments.
- Patungan (`apps/patungan`): MVP for equal shares, split bill (percent tax/service, portions, live estimate, organizer as payer), and fundraising. The admin can add people, pick for them, edit fees, and reopen a locked bill. Uses the same migration. Locking a bill and joining are separate writes until an atomic database operation is added.
- Ikutan (`apps/ikutan`): local MVP for signup, a quota, an automatic reserve queue, and admin controls. Uses the same migration. Seat status is derived from entry order, with the key breaking equal-timestamp ties.
- Landing page (`apps/web`): static landing page with dynamic product links and status badges via `NEXT_PUBLIC_*_URL` env vars. Acakin, Patungan, and Ikutan show "Segera hadir" until their URLs are set at build time after deployment; in development they link to ports 3004, 3005, and 3006.
- **Approved designs are in `docs/design/`** (see its README): Kapan Nih? screens, the landing page (`barengin.png`), and theme samples for Sepakat and Titip. Style "Playful pop" is final for the apps; the landing page has its own softer style (see §5).
- Landing page copy: hero "Urusan bareng, tanpa ribet."; products section "Biar chat grup nggak muter-muter.".

---

## 2. How to work

### Before you start
1. Read `AGENTS.md` (this file) and the relevant part of `PLAN.md`.
2. Read the code you are about to change, and its tests. Don't guess at structure; it is small enough to read.
3. For anything bigger than a small fix, state the plan in 3–6 bullets (what changes, which files, any trade-off) and pick a sensible default. Ask the user only when the decision is genuinely theirs (product behavior, naming, money, data deletion).

### While working
- **Keep changes scoped** to what was asked. Note other problems you see; don't fix them silently.
- **Business rules live in `packages/core`**, with tests. UI and routes stay thin.
- **Don't add dependencies** unless they clearly pay for themselves; say why when you add one.
- **Don't refactor or rename** broadly unless asked.
- Keep the user posted with a short line when a task takes many steps.

### Definition of done
A change is done only when all of these pass and you have actually run them:

```bash
pnpm test        # unit tests (packages/core)
pnpm typecheck   # every package
pnpm build       # only if no dev server is running in apps/kapan (see below)
```

Plus, for anything the user can see:
- Run the app and check the affected screens **at 390px wide** (phone). Headless Chrome is available: `google-chrome --headless=new --screenshot=… --window-size=600,900 file://probe.html`, where `probe.html` wraps the page in a 390px-wide `<iframe>` (Chrome's minimum window width is larger than 390, so screenshot the iframe, not the window).
- For data changes, exercise the API flow with `curl` (create → answer → edit → finalize).

Then:
- Update `PLAN.md`: tick checkboxes, move finished backlog items to "Sudah selesai".
- Update this file if you added a convention, command, env var or known gap.
- Report back honestly: what changed, what you verified and how, what you did **not** verify, and anything left over.

### Testing against Supabase (real database)
- Name test data so it is obviously disposable: title `TES <thing> - hapus`.
- **Delete your test rooms afterwards** (participants and entries cascade). Never delete or modify rows you didn't create.
- Never run destructive SQL (`drop`, `truncate`, mass `delete`/`update`) against the real project.

### Processes
- Next.js allows **one `next dev` per app folder**. The user often has `pnpm dev:kapan` running on port 3000: **use it, don't kill it.** Only stop processes you started yourself, by PID.
- `next build` while their dev server runs can interfere; skip the build and say so, or ask.

### Git
- **Don't commit, push, or create branches unless the user asks.** When asked: small, focused commits; English imperative messages (`Add time slots to schedule rooms`).
- Never commit `.env*` files (except `.env.example`), `node_modules`, `.next`.
- `apps/kapan/AGENTS.md` is generated by `next dev` (Next.js 16 notes: read `node_modules/next/dist/docs/` before using Next APIs). Leave it alone; it is recreated if deleted, and fine to commit.
- `docs/design/` must mirror the approved canvas. If the user changes a design in the canvas and asks you to build it, re-copy that file first (the README there maps file names).
- `CLAUDE.md` only imports this file (Claude Code reads `CLAUDE.md`, other agents read `AGENTS.md`). Put rules here, not there.

### Secrets
- `apps/kapan/.env.local` holds the Supabase **service-role key** (full database access). **Never print, log, echo, screenshot, paste or commit it.** To check it is set, print only its presence/format/length.
- Never ask the user to paste secrets into chat; have them write it into `.env.local` themselves.
- The service-role client must only ever run on the server (see §4).

### Talking to the user
- The user writes casual Indonesian ("bro", "bre"). **Reply in casual Indonesian**, short and clear. Code, comments, commit messages and this file stay in English; user-facing app copy is Indonesian.
- Give a recommendation, not a menu. Briefly say why.
- Don't claim something works unless you ran it. If a step was skipped or failed, say so plainly.

---

## 3. Commands & environment

pnpm comes from corepack (`packageManager` is pinned in `package.json`). Run `corepack enable pnpm` once so the `pnpm` binary exists (turbo needs it). Node 24 (`.nvmrc`).

```bash
pnpm install
pnpm dev:kapan          # http://localhost:3000
pnpm dev:sepakat        # http://localhost:3001
pnpm dev:titip          # http://localhost:3002
pnpm dev:acakin         # http://localhost:3004 (memory store until migration is applied)
pnpm dev:patungan       # http://localhost:3005 (memory store until migration is applied)
pnpm dev:ikutan         # http://localhost:3006 (memory store until migration is applied)
pnpm dev:web            # http://localhost:3003
pnpm test               # vitest (packages/core)
pnpm typecheck          # tsc in every package
pnpm build
```

The landing page reads `NEXT_PUBLIC_ACAKIN_URL`, `NEXT_PUBLIC_PATUNGAN_URL`, and `NEXT_PUBLIC_IKUTAN_URL` at build time. Leave them unset in production until those apps are deployed; the cards then show "Segera hadir". The other product URLs work the same way (see `apps/web/.env.example`).

`apps/kapan/.env.local` (copy from `.env.example`):

| Var | Purpose |
|---|---|
| `SUPABASE_URL` | Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret key (`sb_secret_…`) or legacy `service_role` JWT. Server only. |
| `NEXT_PUBLIC_SITE_URL` | Base URL for metadata, share links, OG images |
| `ALLOW_MEMORY_STORE` | `1` lets production run without Supabase (testing only) |

With both Supabase vars empty the app uses the **in-memory store** (dev only, data lost on restart).

---

## 4. Architecture rules

Any new app folder starts with a README holding the agreed plan (data shape, theme, design file, structure): read it before building, and follow it. A `package.json` is what puts an app in the workspace; update the README and this file as you go.

```
apps/web/                  Static landing page for the umbrella brand (app/, components/sections/, lib/products.ts). No core, no database.
apps/titip/                Shared list app, same layout as sepakat (app/, api/rooms/..., components/Logo, lib/)
apps/acakin/               Wheel, groups, and gift exchange app (app/, api/rooms/..., components/, lib/)
apps/patungan/             Equal shares, split bill, and fundraising app (app/, api/rooms/..., components/, lib/)
apps/ikutan/               Signup and reserve queue app (app/, api/rooms/..., components/, lib/)
apps/sepakat/              Poll app, same layout as kapan (app/, api/rooms/..., components/Logo, lib/)
packages/ui/               Shared UI: styles/base.css (.pop-* + shared tokens), icons, Avatar,
                           ShareSheet, ProductLogo, Switch, brand.ts (BRAND_NAME). Role tokens only, client-safe.
                           Exception: og.tsx ("@bareng/ui/og", server-only) renders link previews.
packages/app-kit/          Shared app plumbing: server API helpers, localStorage identity, site URL.
apps/kapan/                Next.js 16 (App Router), React 19, Tailwind CSS 4
  app/page.tsx             Create event (CreateEventForm.tsx)
  app/r/[slug]/            Room page: answer + results + admin (RoomClient.tsx), OG image
  app/api/rooms/...        Route handlers: create, snapshot (GET), answers, finalize, admin check
  components/              UI pieces (Calendar, TimePicker, ShareSheet, Avatar, Logo, icons)
  lib/                     api helpers, localStorage identity, .ics export, site URL
packages/core/
  src/                     Client-safe: types, dates (WIB, Indonesian names), slots, schedule ranking
  src/server/              Server-only: RoomStore interface, memory + Supabase adapters,
                           rooms.ts (validation + business rules), tokens, rate limiter
supabase/migrations/       SQL schema (rooms, participants, entries) + functions
docs/design/               Approved design files (visual source of truth) + README
```

- **Never import `@bareng/core/server` from a client component** (`"use client"` files, or anything they import). It contains the service-role client. Client code imports `@bareng/core` only.
- **Use `@bareng/app-kit/local` for browser identity, `@bareng/app-kit/site` for URLs, and `@bareng/app-kit/server` for route helpers.** Keep each app's existing localStorage namespace when migrating it.
- **All writes go through `packages/core/src/server/` business modules** (`rooms.ts`, `polls.ts`, `lists.ts`, `draws.ts`). Route handlers only: rate limit → parse JSON (`readJson`) → call core → map errors (`errorResponse`). Validation and rules live in core and are tested there.
- Ikutan derives confirmed/reserve status from `seat` entry order. Do not persist a seat status; keep the Supabase entry query ordered by `updated_at` and `key` so equal timestamps are deterministic.
- **Every room snapshot and admin check must pass its expected room type.** A room from another app is treated as missing. Private entry kinds (currently `gift`) are filtered from all snapshots, even for admins; expose them only through a dedicated token-checked endpoint.
- **Expected failures throw `RoomError(code, message)`** with an Indonesian message safe to show users. Unexpected errors are logged server-side and shown as a generic message.
- **No accounts.** Identity = random token in localStorage (`lib/local.ts`). The DB stores only SHA-256 hashes (`tokens.ts`). Admin rights = holding the admin token from the admin link. Never send hashes or other people's tokens to the client (`getRoomSnapshot` strips them).
- **Both storage adapters must behave identically.** Changing `RoomStore` means updating `memory-store.ts` and `supabase-store.ts`, plus a migration if the schema changes.
- **Gift assignments are private `gift` entries.** Never put targets in room config, final, or normal snapshots. The dedicated gift endpoint verifies a participant token; admins cannot read other people's targets. `replaceRoomEntries` swaps all assignments in one operation.
- **One database for all apps.** A new app = a new `rooms.type` + its own `entries.kind` + its own `config` shape. Don't add per-app tables unless the shared shape truly can't hold it.
- **Migrations are append-only.** New timestamped file in `supabase/migrations/`; never edit an applied one. The user applies migrations by pasting them into the Supabase SQL Editor; tell them exactly which file to run.
- **RLS stays on with no anon policies.** The browser never talks to Supabase directly.
- **Dates and times**: dates are ISO `YYYY-MM-DD`, handled in UTC; times are `HH:MM` in **WIB**; a slot key is `YYYY-MM-DD` or `YYYY-MM-DDTHH:MM` (sorts chronologically as a string). "Today" = `todayWIB()`. Use helpers in `packages/core/src/dates.ts` and `slots.ts`; never `toLocaleDateString`/`Intl` for display (server and browser output differ → hydration bugs).
- **Analytics**: every app's root `layout.tsx` renders `<Analytics />` from `@vercel/analytics/next` (cookie-free page views). It only reports once Web Analytics is enabled for that project in the Vercel dashboard. No other tracking, and nothing user-identifying goes to it.
- **Link previews and SEO**: every app has `app/opengraph-image.tsx` (home) and `app/r/[slug]/opengraph-image.tsx` (room title), built with `productOgImage` from `@bareng/ui/og` (Bricolage Grotesque from static TTFs in `packages/ui/fonts`; Satori can't read woff2 or variable fonts, and a missing font file falls back to the default font) and the palette in `lib/og.ts` (keep it in step with `globals.css`). Room `generateMetadata` sets `openGraph` title/description too. Each app has `robots.ts` + `sitemap.ts` (home only) and a canonical on the home page. `siteUrl()` falls back to the production domain when `NEXT_PUBLIC_SITE_URL` is unset in a production build, so metadata never points at localhost. Every `next.config.ts` sends the same security headers. `X-Frame-Options: DENY` stops the 390px iframe probe from loading these pages directly: save the page HTML with a `<base href>` and serve it from another local port for the probe.
- **Rendering**: pages that depend on "today" or room data are `force-dynamic`. Next 16: `params` is a `Promise`; await it.
- **TypeScript is strict** (`noUncheckedIndexedAccess` on). No `any`; narrow `unknown` input explicitly.
- **Comments explain why**, not what. Keep them short.

---

## 5. UI rules: "Playful pop"

Every screen must look like it belongs to the same family. **Visual source of truth: `docs/design/`** (open the matching file before building or restyling a screen), then the existing code. When unsure, copy an existing screen's patterns.

### Per-app themes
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

Shared in all themes: ink `#1B1736` (text, borders, shadows), white cards, `muted`, `faint`. The table below lists Kapan Nih?'s current tokens.

### Tokens (Kapan Nih?; only these)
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

### Shape & depth
- Borders are **ink, 2–2.5px**. Cards: `.pop-card` (22px radius, 2.5px border, `shadow-pop`).
- Shadows are **hard offset only**: `shadow-pop-sm` (2px), `shadow-pop-md` (3px), `shadow-pop` (4px), `shadow-pop-lg` (5px, hero cards). No blurred/soft shadows.
- Radii: inputs/small buttons 10–14px, buttons 14–18px, cards 20–26px, chips fully rounded.
- Decorative shapes (a lemon circle, a tilted coral square) are allowed sparingly: max one or two per screen, `aria-hidden`, `pointer-events-none`, never covering text (add right padding to text that sits near one).

### Typography
- Display: **Bricolage Grotesque** via `font-display`, weight 800, tight tracking (negative letter-spacing). Body: **Inter** (`font-sans`).
- Scale in use: page hero `36px` · hero result `40px` · final/date headline `34px` · event title `28px` · section heading `20–22px` · body `14–15px` · secondary `13px` · small `12px`. Line height ~1–1.05 for display, 1.45 for paragraphs.
- Labels: `.pop-label` (12px, bold, uppercase, 0.8px tracking, `muted`).
- Times display Indonesian style `19.00` (`formatTime`), dates like `Sabtu, 16 Jan` (`formatDateLong`).

### Components (reuse before creating)
- Buttons: `.pop-btn` + a background (`bg-violet text-white` primary, `bg-lemon` secondary, `bg-mint` share, `bg-white` neutral). Primary CTA height 56–58px; inline buttons ≥ 44px. They press into their shadow on `:active`.
- Inputs: `.pop-input` with a `<label>` (`.pop-label`) above.
- Toggle groups: buttons with `aria-pressed`; selected = filled color + ink border; unselected = `bg-lilac` + transparent border + `#8d87a8` icon.
- Switch: `role="switch"` + `aria-checked` (see `TimePicker`).
- Tabs: segmented control, selected = `bg-ink text-white`.
- Errors: `<p role="alert">` with `rounded-xl border-2 border-ink bg-coral/25`.
- Badges/stickers: small pill `bg-ink text-lemon`, uppercase, slightly rotated (`-rotate-2`/`-rotate-3`).
- Avatars: `AvatarStack` (initials on token colors).
- Modals: native `<dialog>` like `ShareSheet` (bottom sheet on mobile).
- Icons: inline stroke SVG from `components/icons.tsx` (`currentColor`, stroke 2.4–3). Add new icons there in the same style. **Never emoji in the UI.**

### Layout
- Mobile-first, single column, `max-w-md`, `px-5`, vertical gap 14–18px.
- The main action sits at the bottom (`mt-auto`); long forms make it `sticky bottom-4`.
- Must work from 320px to desktop. On desktop the column stays centered; nothing should stretch.
- Text must never overflow: use `truncate`, `min-w-0`, `break-words` where names/titles are user-provided.

### States
- Every async action shows progress in the button label ("Bentar ya…", "Menyimpan…") and disables the button.
- Empty states are friendly and suggest the next step ("Belum ada yang isi. Jadi yang pertama!" + share button).
- Errors are human and actionable, in Indonesian, never raw technical messages.

### Motion
- Only small, fast feedback: press (`active:translate` into shadow), `active:scale-90/95` on small toggles, 100–150ms transitions. No page transitions, bouncing, or looping animations.
- Acakin's wheel spins about 3 seconds once per new draw (for the admin and for viewers when polling picks it up) and stops on the server's winner; reduced motion skips it. The winner then appears in a dialog with a single ~200ms scale/fade pop (`WinnerDialog`), also skipped under reduced motion.
- A small loading spinner may loop only while a user action is pending. `LoadingNotice` appears after 250ms; reduced motion stops the spin.

### Accessibility (required)
- Real `<button>`, `<a href>`, `<label htmlFor>`; never clickable `<div>`s.
- `aria-label` on icon-only buttons; `aria-pressed` on toggles; decorative SVG/shapes `aria-hidden`.
- Touch targets ≥ 44px. Text contrast ≥ 4.5:1 (don't put `muted`/`faint` text on violet or ink).
- Don't rely on color alone: answer buttons carry icons (✓ ? ✕) and labels.

### Don'ts
No gradients, glassmorphism, blurred shadows, emoji, stock illustrations, left-border accent cards, new fonts, or new colors outside the tokens. Don't make screens denser than the existing ones. The six generated product mascots are the illustration exception: each app keeps its transparent art at `public/mascot.png`, and `apps/web/public/mascots/` mirrors them for product cards. Keep the art secondary to headings and controls.

### Copy & tone
- Indonesian, casual and warm, like talking to friends: "Mau kumpul kapan, gengs?", "Fix-kan", "Colek via WA", "Bentar ya…". Use "kamu", never "Anda".
- Short. Buttons are verbs ("Buat & bagikan link", "Simpan jawaban").
- Glossary (keep consistent): acara (event) · tanggal · jam · pilihan (a date/time option) · Bisa / Mungkin / Nggak bisa · Fix-kan (finalize) · link admin · Hasil.

### Landing page exception (`apps/web` only)
The landing page follows `docs/design/barengin.png`, a deliberately **softer** style than the apps: no ink borders, soft tinted shadows (`shadow-soft*`, `shadow-cta`), light color washes, blurred background blobs, and the hero illustration (`apps/web/public/hero-people.webp`, source in `docs/design/`). Its classes are `soft-btn-primary`, `soft-btn-outline`, `soft-card`, `soft-label`, `soft-h2` (Tailwind `@utility` in `apps/web/app/globals.css`), with its own tokens there. The "Don'ts" below (gradients, blurred shadows, illustrations) **do not apply to the landing page**; they still apply to every app. Never use `soft-*` or landing tokens in the apps, nor `.pop-*` on the landing page.
On phones (below `md`) the product cards are a swipeable snap row with an icon picker (`apps/web/components/ProductRail.tsx`); from `md` up the same list is a grid. The hero and closing CTA point to `#produk` rather than one product. Keep the landing's desktop product grid at three columns and its typography compact on desktop and phones. Do not apply CSS zoom to shrink it; action targets remain at least 44px tall.
The landing page also has **dark mode**, switched only by the moon/sun button in the nav (`apps/web/components/ThemeToggle.tsx`). It deliberately ignores the phone's `prefers-color-scheme`: the page is light until the visitor taps the button, and the choice is saved in `localStorage` (`lib/theme.ts`). `data-theme="dark"` on `<html>` is set before first paint by an inline script in `app/layout.tsx`, and Tailwind's `dark:` variant is remapped to that attribute in `apps/web/app/globals.css`. The colors live in one `:root[data-theme="dark"]` block that overrides tokens only. Use `bg-surface` (cards, tiles) and `bg-page` instead of `bg-white`, `text-tone-*` for colored text on tints, and `text-night` (stays dark) for text on bright product colors like coral and honey. Keep the nav fitting at 320px (below 355px the brand name is visually hidden). Dark mode is for the landing only; the apps stay light.

### Other apps (Sepakat, Titip)
Reuse the same components and tone with the app's own theme (above). Shared components live in `packages/ui`; an app needs `@source` pointing at `packages/ui/src` in its `globals.css` and `@bareng/ui` in `transpilePackages`. Sepakat's own tokens: `tomato`, `sky`, `peach`, `peach-deep`, `peach-soft` (primary text is **ink**, not white). Titip's own tokens: `forest`, `pink`, `pink-soft`, `mint-tint`, `mint-line`, `mint-pale` (primary text is white). Brand name "Barengin" lives in one place (`packages/ui/src/brand.ts`) so renaming stays a one-line change.

---

## 6. Known gaps

- Live updates poll every 5s (`RoomClient.tsx`). Moving to Supabase Realtime needs read policies or a broadcast channel (RLS currently denies the anon key everything).
- Rate limits for writes use the atomic `consume_rate_limit` Supabase function across serverless instances. `supabase/migrations/20261217000000_shared_rate_limit.sql` was applied to the live database on 2026-12-17; without the function, writes return 503. Development without Supabase uses an in-memory fallback. Schedule `purge_expired_rate_limits` as noted in the migration.
- Admin can't edit an event yet (title/dates/times). See `PLAN.md` backlog.
- Sepakat: core supports per-option links (`url`), hiding results until close (`hideResultsUntilClosed`, with `getRoomSnapshot(…, viewerToken)`), but the UI and routes don't expose them yet. Closing with an explicit winner is exposed: on a tie the admin picks one (`finalize` takes `optionId`, the final records `tiedWith`). It also has no PWA manifest. Adding an option is read-modify-write on `rooms.config`, so two adds in the same instant can drop one.
- `apps/{sepakat,titip}/lib/{api,local,site}.ts` are copies of Kapan's. Titip is the third app, so extracting them is now due (needs a decision on where: a new package or `packages/core`); not done yet to keep Titip's change scoped.
- Titip needs its own `apps/titip/.env.local` (same Supabase values as Kapan, `NEXT_PUBLIC_SITE_URL=http://localhost:3002`). No migration needed: `rooms.type` already allows `list`. Only the admin (shopper) can tick items or mark them "Nggak ada" (`unavailable` in the item payload, exclusive with `bought`, allowed after the list is closed); "price per item", item notes in the UI, reusable lists and PWA manifest are not built. Titip's list rows put the owner name under the item name, a small deviation from `titip-daftar.dc.html`.
- Sepakat needs its own `apps/sepakat/.env.local` (same Supabase values as Kapan, `NEXT_PUBLIC_SITE_URL=http://localhost:3001`). No migration needed: `rooms.type` already allows `poll`.
- Expired-room cleanup function exists (`purge_expired_rooms`) but isn't scheduled; see the comment in the migration for the pg_cron command.
- Acakin, Patungan, and Ikutan are live, but have not had a trial with a real group. Acakin draw numbering can race if two admins with the same link draw at the same instant; the UI blocks repeated taps on one device, but cross-instance draws are not serialized yet.
