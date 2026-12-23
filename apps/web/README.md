# apps/web: landing page (Barengin)

Umbrella landing page that introduces and links to every product.

- **Status:** live at https://barengin.web.id.
- **Run:** `pnpm dev:web` → http://localhost:3003. Static page: no database, no secrets, no `.env.local` needed.
- **Design:** `docs/design/landing/barengin.png` (desktop). The phone layout stacks the hero and scales the collage as one picture. Softer than the apps' "Playful pop": see `docs/design/style-guide.md` → Landing page exception.
- **URL:** root domain `barengin.web.id`.
- **Theme:** near-white ground with lilac and cream washes, violet primary, lemon accent; each product card uses its own primary color in the header and button. Tokens and `soft-*` utilities live in `app/globals.css`.
- **Illustration:** `public/hero-people.webp` (1200×800, resized from `docs/design/landing/hero-people-source.png`). Re-export from the source if it changes.
- **Brand name:** "Barengin". It lives in `packages/ui/src/brand.ts` (`BRAND_NAME`); never hard-code it elsewhere in code (the Indonesian page copy doesn't mention it).

## Product links and status

`lib/products.ts` holds each product's copy and URL. The URL comes from `NEXT_PUBLIC_{KAPAN,SEPAKAT,TITIP,ACAKIN,PATUNGAN,IKUTAN}_URL` (inlined at build time):

- URL present → header badge "Siap dipakai" and a "Buka <app>" button in that app's color.
- URL `null` → badge "Segera hadir" and a grey "Segera hadir" block instead of the button (a "Kabari saya" capture was removed on purpose; add it back only with a real email/WA collection flow).
- An unset URL falls back to the local dev port in development and to the live domain in production, so all six products are always live today. The "Segera hadir" state is for a future product whose URL is `null`.
- The nav button, the hero's main button and the final CTA all scroll to the products section.
- Product cards use each app's own primary color. Six cards plus a "coming soon" card form three columns on desktop and a swipeable row on phones.

## Structure

```
apps/web/
  app/
    layout.tsx            fonts, metadata (brand name from packages/ui)
    page.tsx              composes the sections (static) and provides a skip link
    not-found.tsx         404 page
    opengraph-image.tsx   brand link preview
    manifest.ts, robots.ts, sitemap.ts
    icon.svg, favicon.ico, apple-icon.png
  components/
    BrandMark.tsx         three-circle mark + wordmark
    Swoosh.tsx            lemon underline under a headline word
    CheckIcon.tsx         mint tick for perk lists
    ProductRail.tsx       swipeable product row on phones
    ThemeToggle.tsx       dark mode button
    sections/             Nav, Hero (illustration + product mini cards, sized in cqw), Products (detailed cards), HowItWorks, Faq, FinalCta, Footer
  public/hero-people.webp
  lib/                    products.ts (copy + URLs), site.ts, theme.ts
```
