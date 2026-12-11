# apps/titip: Titip (shared shopping list)

A shared list for "titip belanja": everyone adds what they want, the shopper ticks items off.

- **Status:** planned (PLAN.md → Fase 3), theme designed. No `package.json` yet.
- **Design:** `docs/design/themes/titip-daftar.dc.html` (list screen). Other screens follow Kapan Nih?'s patterns with this theme.
- **Theme:** mint-tint ground `#EAFBF3`, green primary `#0E7C55` with white text, pink accent `#FF9EC7`.
- **URL:** `titip.<domain>`.

## Data (shared database, no new tables)

- `rooms.type = 'list'`
- `rooms.config`: `{ store?: string, shopper?: string, reusable: boolean }`
- `entries.kind = 'item'`, `entries.key = <item id>`, `payload = { name, qty, note?, price?, bought: boolean }`
- Rules and validation in `packages/core/src/server/` (`lists.ts`), with tests. Note: items are edited by many people, so unlike availability they are upserted one by one, not replaced as a set.

## Planned structure

Mirror `apps/kapan`. Push notifications (PWA) are worth evaluating here; decide before building.
