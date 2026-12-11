# apps/titip: Titip (shared shopping list)

A shared list for "titip belanja": everyone adds what they want, the shopper ticks items off.

- **Status:** MVP built and verified locally (API flow with curl against both the in-memory store and the real Supabase, 390px screenshots, build). Not deployed.
- **Run:** `pnpm dev:titip` → http://localhost:3002 (`apps/titip/.env.local` holds the same Supabase values as Kapan plus `NEXT_PUBLIC_SITE_URL=http://localhost:3002`; empty = in-memory store).
- **Design:** `docs/design/themes/titip-daftar.dc.html` (list screen). Other screens follow Kapan Nih?'s patterns with this theme. Deviation from the design: the item owner's name sits under the item name instead of at the right edge, so long names fit at 320px.
- **Theme:** mint-tint ground `#EAFBF3`, green primary `#0E7C55` with white text, pink accent `#FF9EC7`. Tokens: `forest`, `pink`, `pink-soft`, `mint-tint`, `mint-line`, `mint-pale`.
- **URL:** `titip.barengin.web.id`.

## Data (shared database, no new tables)

- `rooms.type = 'list'`
- `rooms.config`: `{ store?: string, shopper?: string }`
- `entries.kind = 'item'`, `entries.key = <item id>`, `payload = { name, qty, note?, bought: boolean }`; the entry's participant is whoever asked for the item.
- Rules and validation: `packages/core/src/server/lists.ts` (tests in `lists.test.ts`), client-safe summary in `packages/core/src/list.ts`. Items are edited by many people, so they are written one by one (`putEntry`, `updateEntryPayload`, `deleteEntry`), never replaced as a set.

## Rules

- The **admin (list creator) is the shopper**: only they can tick items as bought, remove any item, and close/reopen the list.
- Anyone with the link adds items (name + item + qty). They can remove their own item until it is bought.
- A closed list takes no new items and no removals; the shopper can still tick items.
- Limits: 100 items, qty 1–99, item name 60 chars.

## Not built yet

- Item note in the UI (core already accepts `note`).
- Price per item → total per person (the original plan); needs a payload field and a shopper-side input.
- "Reusable" lists (e.g. clear bought items for next week).
- Push notifications (PWA): decide before building. Also no OG image or PWA manifest yet.
- Admin editing an item's name/qty.

## Structure

Mirrors `apps/sepakat`: `app/` (create form, `r/[slug]` room), `app/api/rooms/...` (create, snapshot, `items`, `items/[itemId]`, `status`, `admin`), `components/Logo`, `lib/{api,local,site}`.
