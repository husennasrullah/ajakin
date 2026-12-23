# apps/sepakat: Sepakat (quick poll)

No-login voting: create a poll, share a link, everyone votes, results update live (5s polling).

- **Status:** live. Run with `pnpm dev:sepakat` (port 3001).
- **Design:** `docs/design/sepakat/voting.dc.html` (voting screen). Other screens follow Kapan Nih?'s patterns with this theme.
- **Theme:** peach ground `#FFF1EB`, tomato primary `#FF6B4A` with **ink** text, sky accent `#7CC6FF` (see `app/globals.css`).
- **URL:** `sepakat.barengin.web.id`.

## Data (shared database, no new tables, no migration)

- `rooms.type = 'poll'`
- `rooms.config`: `{ options: { id, label, url? }[], multi, allowAdd, hideResultsUntilClosed }`
- `entries.kind = 'vote'`, `entries.key = <option id>`, `payload = {}`
- `rooms.final`: `{ optionId, tiedWith? }`
- Rules and validation: `packages/core/src/server/polls.ts` (tests in `polls.test.ts`); client-safe tally in `packages/core/src/poll.ts`.

## What the UI does

Create (question, 2-12 options, "pilih lebih dari satu", "teman boleh nambah pilihan"), vote / change vote, add option (if allowed or admin), admin closes with the leading option, picks the winner on a tie, or reopens.

## Not built yet

Per-option links and hiding results until close (core supports both; the routes and UI don't), and a PWA manifest.

## Env

`apps/sepakat/.env.local` with the same Supabase values as the other apps, and `NEXT_PUBLIC_SITE_URL=http://localhost:3001`. Empty = in-memory store (dev only).

## Planned cross-link

Kapan Nih? will offer "Vote tempatnya sekalian?" after a date is fixed, creating a linked Sepakat room.
