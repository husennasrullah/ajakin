# apps/sepakat: Sepakat (quick poll)

No-login voting: create a poll, share a link, everyone votes, results update live.

- **Status:** planned (PLAN.md → Fase 2), theme designed. No `package.json` yet.
- **Design:** `docs/design/themes/sepakat-voting.dc.html` (voting screen). Other screens follow Kapan Nih?'s patterns with this theme.
- **Theme:** peach ground `#FFF1EB`, coral primary `#FF6B4A` with **ink** text, sky accent `#7CC6FF`.
- **URL:** `sepakat.<domain>`.

## Data (shared database, no new tables)

- `rooms.type = 'poll'`
- `rooms.config`: `{ options: { id, label, url? }[], multi: boolean, allowAdd: boolean, hideResultsUntilClosed: boolean }`
- `entries.kind = 'vote'`, `entries.key = <option id>`, `payload = {}`
- `rooms.final`: `{ optionId }`
- Rules and validation go in `packages/core/src/server/` (a `polls.ts` next to `rooms.ts`), with tests.

## Planned structure

Mirror `apps/kapan`: `app/page.tsx` (create poll), `app/r/[slug]/` (vote + results + admin), `app/api/rooms/...`, shared components from `packages/ui`.

## Cross-link

Kapan Nih? will offer "Vote tempatnya sekalian?" after a date is fixed, creating a linked Sepakat room.
