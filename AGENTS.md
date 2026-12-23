# AGENTS.md

Rules for any AI coding agent (and human) working in this repo. Read this file and `PLAN.md` before changing anything. If a rule here conflicts with a direct instruction from the user, the user wins; if you change a convention, update this file in the same change.

---

## 1. What this is

A monorepo of small, no-login "create → share a link → everyone fills it in" web apps for Indonesian users, under the umbrella brand **"Barengin"** (`barengin.web.id`). The repo and packages use the code name `bareng`. Web only, no native app.

| App | Room type | Port | URL |
|---|---|---|---|
| `apps/kapan`: **Kapan Nih?** (group date/time picker) | `schedule` | 3000 | `kapan-nih.barengin.web.id` |
| `apps/sepakat`: **Sepakat** (quick poll) | `poll` | 3001 | `sepakat.barengin.web.id` |
| `apps/titip`: **Titip** (shared shopping list) | `list` | 3002 | `titip.barengin.web.id` |
| `apps/acakin`: **Acakin** (wheel, groups, secret gift exchange) | `draw` | 3004 | `acakin.barengin.web.id` |
| `apps/patungan`: **Patungan** (equal shares, split bill, fundraising) | `bill` | 3005 | `patungan.barengin.web.id` |
| `apps/ikutan`: **Ikutan** (signup list with quota and reserve queue) | `signup` | 3006 | `ikutan.barengin.web.id` |
| `apps/web`: **landing page**, static | none | 3003 | `barengin.web.id` |

Everything is live, one Vercel project per app. All apps share one room engine (`packages/core`), app plumbing (`packages/app-kit`), UI (`packages/ui`) and **one Supabase database**; all migrations are applied.

### Where to find things

| Need | Read |
|---|---|
| Status, priorities, backlog | `PLAN.md` |
| System overview, data model, security | `docs/architecture/` |
| Endpoints, limits, Postman collection | `docs/api/README.md` |
| Local setup, env vars, adding an app | `docs/guides/development.md` |
| Vercel, migrations, scheduled cleanup | `docs/guides/deployment.md` |
| Style guide and design files | `docs/design/` |
| One app's rules, data and limits | `apps/<app>/README.md` |

---

## 2. How to work

### Before you start
1. Read `AGENTS.md` (this file) and the relevant part of `PLAN.md`.
2. Read the README of the app you are changing, and `docs/design/style-guide.md` for any UI work.
3. Read the code you are about to change, and its tests. Don't guess at structure; it is small enough to read.
4. For anything bigger than a small fix, state the plan in 3–6 bullets (what changes, which files, any trade-off) and pick a sensible default. Ask the user only when the decision is genuinely theirs (product behavior, naming, money, data deletion).

### While working
- **Keep changes scoped** to what was asked. Note other problems you see; don't fix them silently.
- **Business rules live in `packages/core`**, with tests. UI and routes stay thin.
- **Don't add dependencies** unless they clearly pay for themselves; say why when you add one.
- **Don't refactor or rename** broadly unless asked.
- Keep the user posted with a short line when a task takes many steps.

### Definition of done
A change is done only when all of these pass and you have actually run them:

```bash
pnpm test        # unit tests (packages/core, packages/app-kit)
pnpm typecheck   # every package
pnpm build       # only if no dev server is running (see below)
```

Plus, for anything the user can see:
- Run the app and check the affected screens **at 390px wide** (phone). Headless Chrome is available: `google-chrome --headless=new --screenshot=… --window-size=600,900 file://probe.html`, where `probe.html` wraps the page in a 390px-wide `<iframe>` (Chrome's minimum window width is larger than 390, so screenshot the iframe, not the window).
- For data changes, exercise the API flow with `curl` (create → answer → edit → finalize), or run that app's folder of the Postman collection against the memory store.

Then:
- Update `PLAN.md`: remove finished backlog items and add a short line to "Sudah selesai".
- Changed an endpoint, its input or its response? Update `docs/api/README.md` **and** `docs/api/barengin.postman_collection.json`. Changed the schema or an entry payload? Update `docs/architecture/data-model.md`.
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
- Never commit `.env*` files (except `.env.example`), Postman environment files, `node_modules`, `.next`.
- `apps/*/AGENTS.md` files are generated by `next dev` (Next.js 16 notes: read `node_modules/next/dist/docs/` before using Next APIs). Leave them alone; they are recreated if deleted, and fine to commit.
- `docs/design/` must mirror the approved canvas. If the user changes a design in the canvas and asks you to build it, re-copy that file first (the README there maps file names).
- `CLAUDE.md` only imports this file (Claude Code reads `CLAUDE.md`, other agents read `AGENTS.md`). Put rules here, not there.

### Secrets
- Each app's `.env.local` holds the Supabase **service-role key** (full database access). **Never print, log, echo, screenshot, paste or commit it.** To check it is set, print only its presence/format/length.
- Never ask the user to paste secrets into chat; have them write it into `.env.local` themselves.
- The service-role client must only ever run on the server (see §4).

### Talking to the user
- The user writes casual Indonesian ("bro", "bre"). **Reply in casual Indonesian**, short and clear. Code, comments, commit messages, this file, the app/package READMEs and `docs/design/` stay in English; user-facing app copy, the root `README.md`, `PLAN.md` and the rest of `docs/` are Indonesian.
- Give a recommendation, not a menu. Briefly say why.
- Don't claim something works unless you ran it. If a step was skipped or failed, say so plainly.

---

## 3. Commands & environment

pnpm comes from corepack (`packageManager` is pinned in `package.json`). Run `corepack enable pnpm` once so the `pnpm` binary exists (turbo needs it). Node 24 (`.nvmrc`).

```bash
pnpm install
pnpm dev:<app>     # kapan, sepakat, titip, acakin, patungan, ikutan, web (ports in §1)
pnpm test
pnpm typecheck
pnpm build
```

Env vars are listed in `docs/guides/development.md`. With both Supabase vars empty an app uses the **in-memory store** (dev only, data lost on restart). The landing page's `NEXT_PUBLIC_<APP>_URL` vars are optional overrides, inlined at build time; unset, they fall back to the local ports in development and the live domains in production (`apps/web/lib/products.ts`).

---

## 4. Architecture rules

Any new app folder starts with a README holding the agreed plan (data shape, theme, design file, structure): read it before building, and follow it. A `package.json` is what puts an app in the workspace; update the README and this file as you go.

```
apps/<app>/                Next.js 16 (App Router), React 19, Tailwind CSS 4
  app/page.tsx             Create screen (Create*Form.tsx)
  app/r/[slug]/            Room page (*Client.tsx) and its OG image
  app/api/rooms/...        Route handlers
  components/, lib/        App-specific pieces; lib/{api,local,site}.ts wrap app-kit
apps/web/                  Static landing page (components/sections/, lib/products.ts). No core, no database.
packages/core/
  src/                     Client-safe: types, dates (WIB, Indonesian names), slots, per-type summaries
  src/server/              Server-only: RoomStore interface, memory + Supabase adapters, one
                           business module per room type, tokens, rate limiter
packages/app-kit/          Server API helpers, localStorage identity, site URL
packages/ui/               Shared UI: styles/base.css (.pop-* + shared tokens), icons, components, brand.ts.
                           Role tokens only, client-safe. Exception: og.tsx ("@bareng/ui/og", server-only).
supabase/migrations/       SQL schema (rooms, participants, entries, rate_limits) + functions
docs/                      Documentation, API collection, design files
```

- **Never import `@bareng/core/server` from a client component** (`"use client"` files, or anything they import). It contains the service-role client. Client code imports `@bareng/core` only.
- **Use `@bareng/app-kit/local` for browser identity, `@bareng/app-kit/site` for URLs, and `@bareng/app-kit/server` for route helpers.** Keep each app's existing localStorage namespace when migrating it.
- **All writes go through `packages/core/src/server/` business modules** (`rooms.ts`, `polls.ts`, `lists.ts`, `draws.ts`, `bills.ts`, `signups.ts`). Route handlers only: rate limit → parse JSON (`readJson`) → call core → map errors (`errorResponse`). Validation and rules live in core and are tested there.
- Ikutan derives confirmed/reserve status from `seat` entry order. Do not persist a seat status; keep the Supabase entry query ordered by `updated_at` and `key` so equal timestamps are deterministic.
- **Every room snapshot and admin check must pass its expected room type.** A room from another app is treated as missing. Private entry kinds (currently `gift`) are filtered from all snapshots, even for admins; expose them only through a dedicated token-checked endpoint.
- **Expected failures throw `RoomError(code, message)`** with an Indonesian message safe to show users. Unexpected errors are logged server-side and shown as a generic message.
- **No accounts.** Identity = random token in localStorage (`lib/local.ts`). Shared links carry tokens in the URL fragment (`#admin=`, `#me=`), never in the query string; the old `?admin=` links must keep working. The DB stores only SHA-256 hashes (`tokens.ts`). Admin rights = holding the admin token from the admin link. Never send hashes or other people's tokens to the client (`getRoomSnapshot` strips them).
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

**Before any UI work, read `docs/design/style-guide.md` in full** (tokens, shapes, type scale, components, states, motion, copy) and open the matching design file. Those rules are binding. The ones broken most easily:

- Colors come from tokens only; shared components use role tokens (`ground`, `primary`, `on-primary`, `accent`). Each app has its own palette.
- Ink borders and hard offset shadows. No gradients, blurred shadows, glassmorphism, emoji or new fonts.
- Mobile-first single column; works from 320px; touch targets ≥ 44px; text contrast ≥ 4.5:1; never rely on color alone.
- Reuse `packages/ui` before creating a component. Async actions show progress and disable their button.
- Copy is casual, short Indonesian with "kamu". Follow the glossary.
- `apps/web` is the exception: its own softer style, `soft-*` classes and dark mode. Never mix it with `.pop-*`.

---

## 6. Known gaps

Technical limits to know before you change nearby code. Feature backlog lives in `PLAN.md`.

- Live updates poll every 5s. Moving to Supabase Realtime needs read policies or a broadcast channel (RLS denies the anon key everything).
- Concurrency: locking a Patungan bill and joining it are separate writes; two admins drawing at the same instant can reuse an Acakin draw number; adding a Sepakat option is read-modify-write on `rooms.config`, so two adds in the same instant can drop one.
- Writes need the `consume_rate_limit` database function; without it they return 503. Development without Supabase uses an in-memory fallback.
- `purge_expired_rooms` and `purge_expired_rate_limits` exist, but there is no record of them being scheduled.
- `replace_room_entries` was created without revoking public `execute`, unlike the other functions. RLS should still block it; fix it in a new migration.
- Sepakat: core supports per-option links and `hideResultsUntilClosed` (with `getRoomSnapshot(…, viewerToken)`), but the routes and UI don't expose them.
- Only Kapan Nih? and the landing page have a PWA manifest.
- None of the apps has had a recorded trial with a real group yet.
