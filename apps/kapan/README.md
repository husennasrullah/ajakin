# apps/kapan: Kapan Nih? (group date picker)

Pick candidate dates and optional times, share a link, and see what suits everyone.

- **Status:** live. Run with `pnpm dev:kapan` (port 3000).
- **Design:** `docs/design/kapan/`. The app has moved past the mockups in places (times, share sheet, tabs, admin controls); there the code is the reference.
- **Theme:** lilac ground `#F1EDFF`, violet primary `#5B3DF5` with white text, lemon accent `#FFD23F`.
- **URL:** `kapan-nih.barengin.web.id`.

## Data

- `rooms.type = 'schedule'`
- `rooms.config`: `{ dates: string[], times?: string[] }`; times apply to every date.
- `entries.kind = 'availability'`, `entries.key = <slot>`, `payload = { status: 'yes' | 'maybe' | 'no' }`. A slot is `YYYY-MM-DD` or `YYYY-MM-DDTHH:MM` (WIB).
- `rooms.final`: `{ slot }`
- Rules and validation: `packages/core/src/server/rooms.ts`; client-safe ranking in `packages/core/src/schedule.ts` and `slots.ts`.

## Rules

- Slots rank by most "Bisa", then most "Mungkin", then earliest.
- Saving again replaces all of that participant's answers.
- Only the admin finalizes, which closes the room, or reopens it. A final slot can be exported as `.ics` (`lib/ics.ts`).
- Limits: 31 dates, 6 times, 62 slots, 200 participants.

## Env

`apps/kapan/.env.local`, copied from `.env.example`. Empty Supabase values = in-memory store (dev only).

## Not built yet

Editing an event after it is shared, location or notes, and reminders. See `PLAN.md`.
