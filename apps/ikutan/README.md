# Ikutan — local MVP

- **Purpose:** a shareable signup list with a quota and automatic reserve queue.
- **URL / port:** `ikutan.barengin.web.id` / 3006.
- **Theme:** blue ground `#EAF4FF`, primary `#1D5FD1` with white text, orange accent `#FFA24C`; shared playful pop shapes, borders, shadows, and fonts.
- **Design:** local create, signup, and list reference in `docs/design/ikutan.html`.

## Data shape

- `rooms.type = 'signup'` (requires `supabase/migrations/20261214000000_add_new_room_types.sql`).
- `rooms.config = { quota, date?, time?, place?, fee? }`.
- `entries.kind = 'seat'`: one entry per name, with `{ name, self }`. The public seat order determines whether a name is confirmed or reserve. Status is never stored in the entry.

## Flow

1. Creator enters a title and quota, with optional date, time, place, and fee. The admin link is private.
2. Each person registers themselves and optionally one friend. Their participant token is stored locally and can be shared through a personal link fragment.
3. Seats beyond the quota are reserve. When any seat is removed or quota changes, the first reserve moves into the confirmed list automatically.
4. Owners cancel their own seats; admin can remove anyone, change quota, and close/reopen registration. Cancellation remains available after closing.
5. The numbered confirmed/reserve list can be copied as text for WhatsApp.

## Limits

- Quota 1–200, at most 200 participants and 400 seats. No account means a person can register again from another device with a different token.
- The existing store sorts entries by write time and key. Simultaneous writes may share a timestamp; key breaks ties consistently, though exact real-time arrival order for those ties is not guaranteed.
