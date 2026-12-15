# Acakin — approved MVP plan

Design approved by the user. The local MVP implements create, join, draw, and result flows; the new migration and live deployment are still pending.

- **Purpose:** one shareable room for a fair, recorded draw. Modes: wheel, balanced groups, secret gift exchange.
- **URL / port:** `acakin.barengin.web.id` / 3004.
- **Theme:** pink ground `#FFEEF6`, magenta primary `#C2186B` with white text, lime accent `#B8F04A`; same ink borders, hard shadows, Bricolage Grotesque and Inter as the existing apps.
- **Approved design:** `docs/design/acakin.html`.

## Data shape

- `rooms.type = 'draw'` (requires `supabase/migrations/20261214000000_add_new_room_types.sql`).
- `rooms.config = { mode: 'wheel' | 'groups' | 'gift', groupBy?, removeWinner?, budget?, date? }`.
- `entries.kind = 'member'` for names and optional wishlists; `draw` for visible wheel/group history; `gift` for private assignments.
- `rooms.final` records the latest visible draw number and result metadata. Gift targets stay in `gift` entries, never in `final` or the public snapshot.

## Flow

1. Creator picks a mode, enters its settings, and shares the room link. The admin link stays private.
2. Wheel/groups: names may be entered by the creator or added via the room link. Gift exchange: each person joins with a name and optional wishlist; at least three people are required.
3. Admin draws on the server. The result is saved with its draw number. Wheel/group history is visible to everyone. Gift results require each participant's private token, including for the admin.
4. Wheel has one slice per name and spins for around three seconds when a new draw appears (admin tap, or viewers via polling), stopping on the winner the server chose. Reduced motion shows the result immediately.
5. Admin and participant tokens use URL fragments (`#admin=…`, `#me=…`) in shared links so they are not sent with page requests; the client clears the fragment after saving the token locally.

## Structure

`app/` for create and room screens, `app/api/rooms/` for thin routes, `components/` for the wheel and participant UI, `lib/` for app-specific links; rules and tests in `packages/core/src/server/draws.ts` and pure draw helpers in `packages/core/src/draw.ts`. Shared API/identity/site helpers come from `packages/app-kit`.

## Approved behavior

- A person added by the admin can be removed by the admin; a person who joins with a private link can remove their own entry. Their identity persists with the existing localStorage pattern.
- The initial create screen opens in wheel mode; groups and gift exchange are equal first-level mode choices.
- Wheel/groups have `config.selfJoin` ("Teman boleh nambah nama"): off by default for the wheel, on for groups; missing means on (older rooms). When off, only the admin adds names and the server rejects link joins. When on, each person with the room link holds one name; joining again renames it.
- Only the admin link can draw. Someone who opens the public link in the same browser that created the room is still the admin, because the admin token is saved locally.
