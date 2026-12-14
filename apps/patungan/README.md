# Patungan — local MVP

- **Purpose:** one shareable bill room with one payment recipient. Modes: equal shares, split bill, and fundraising.
- **URL / port:** `patungan.barengin.web.id` / 3005.
- **Theme:** cream `#FFF8DC`, honey `#FFB31A` with ink text, lavender `#B9A5FF`; the same playful pop shape, typography, and hard shadows as the existing apps.
- **Design:** follows the Acakin create/room layout and the shared `pop-*` patterns. Create, input, and locked-result screens are in `docs/design/patungan.html`.

## Data shape

- `rooms.type = 'bill'` (requires `supabase/migrations/20261214000000_add_new_room_types.sql`).
- `rooms.config = { mode: 'equal' | 'split' | 'fund', total?, target?, fixedAmount?, tax?, service?, discount?, payTo? }`.
- `entries.kind = 'member'` for one member per participant; `bill_item` for each order; `claim` for a participant's order selection; `payment` for transfer/receipt state.
- `rooms.final = { amounts: { [participantId]: rupiah }, total, target? }` is set when the admin locks the bill.

## Flow

1. Creator picks a mode and enters its amount/settings and optional recipient information. Recipient details are visible to anyone with the room link.
2. Participants join with their name. In free fundraising they also enter their contribution; in split bill they pick their orders. The admin adds or removes split bill items.
3. Admin locks the bill when it is complete; joining and edits stop. In split bill, every item must be claimed.
4. Each participant marks their own transfer; admin confirms receipt. This records status only; money moves outside the app.
5. Participant and admin tokens use localStorage. Shared admin and personal links use URL fragments.

## Limits

- Up to 200 participants and 100 split items. Money is whole rupiah; allocation keeps every remainder rupiah.
- The current store has no atomic lock against a simultaneous join. Apply a database transaction before a public launch with concurrent traffic.
