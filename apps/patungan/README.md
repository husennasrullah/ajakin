# Patungan — local MVP

- **Purpose:** one shareable bill room with one payment recipient. Modes: equal shares, split bill, and fundraising.
- **URL / port:** `patungan.barengin.web.id` / 3005.
- **Theme:** cream `#FFF8DC`, honey `#FFB31A` with ink text, lavender `#B9A5FF`; the same playful pop shape, typography, and hard shadows as the existing apps.
- **Copy:** every title, button, and share text follows the chosen mode (`apps/patungan/lib/copy.ts`).
- **Design:** follows the Acakin create/room layout and the shared `pop-*` patterns. Create, input, and locked-result screens are in `docs/design/patungan.html`.

## Data shape

- `rooms.type = 'bill'` (requires `supabase/migrations/20261214000000_add_new_room_types.sql`).
- `rooms.config = { mode: 'equal' | 'split' | 'fund', total?, target?, fixedAmount?, taxPercent?, servicePercent?, discount?, payTo? }`. Older split rooms have fixed-rupiah `tax`/`service` instead of the percents and keep that meaning.
- `entries.kind = 'member'` for one member per participant (`payload.payer: true` for the organizer, whose participant token is the admin token); `bill_item` for each order (`price` per portion, `qty`); `claim` for a participant's order selection; `payment` for transfer/receipt state.
- Split fees follow a receipt: discount comes off the subtotal, service applies to that, tax applies to that plus service; each is shared in proportion to order subtotals. `billBreakdown` in `packages/core/src/bill.ts` computes it for the live estimate and for locking.
- `rooms.final = { amounts: { [participantId]: rupiah }, total, target? }` is set when the admin locks the bill.

## Flow

1. Creator picks a mode and enters its amount/settings and optional recipient information. For equal shares and split bill they also enter their name and join as the payer ("Penalang"): they have a share but never owe a transfer. Recipient details are visible to anyone with the room link.
2. Participants join with their name. In free fundraising they also enter their contribution; in split bill they pick their orders and may add their own (picked for them automatically). The admin adds receipt items, can add people who don't open the link, pick orders on their behalf, remove people, and edit total/target/fees until locking.
3. Everyone sees a live estimate of their share. Admin locks the bill when it is complete; in split bill every item must be picked. The admin can reopen a locked bill, which resets all payment statuses.
4. Each participant marks their own transfer; the admin marks someone paid (after a transfer or in cash) and can undo it. A zero share owes nothing. This records status only; money moves outside the app.
5. Participant and admin tokens use localStorage. Shared admin and personal links use URL fragments.

## Limits

- Up to 200 participants and 100 split items. Money is whole rupiah; allocation keeps every remainder rupiah.
- The current store has no atomic lock against a simultaneous join. Apply a database transaction before a public launch with concurrent traffic.
