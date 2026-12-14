# apps/web: landing page (Barengin)

Umbrella landing page that introduces and links to every product.

- **Status:** redesigned to `docs/design/barengin.png` with a compact scale for desktop and phones (verified at 320, 390 and 1200px). Live at https://barengin.web.id.
- **Run:** `pnpm dev:web` → http://localhost:3003. Static page: no database, no secrets, no `.env.local` needed.
- **Design:** `docs/design/barengin.png` (desktop). The phone layout stacks the hero and scales the collage as one picture. Softer than the apps' "Playful pop": see `AGENTS.md` → Landing page exception. (`landing/landing.dc.html` is the old, replaced design.)
- **URL:** root domain `barengin.web.id`.
- **Theme:** near-white ground with lilac and cream washes, violet primary, lemon accent; each product card uses its own primary color in the header and button. Tokens and `soft-*` utilities live in `app/globals.css`.
- **Illustration:** `public/hero-people.webp` (1200×800, resized from `docs/design/Friends Sharing a Smartphone Moment.png`). Re-export from the source if it changes.
- **Brand name:** "Barengin". It lives in `packages/ui/src/brand.ts` (`BRAND_NAME`); never hard-code it elsewhere in code (the Indonesian page copy doesn't mention it).

## Product links and status

`lib/products.ts` holds each product's copy and URL. The URL comes from `NEXT_PUBLIC_{KAPAN,SEPAKAT,TITIP,ACAKIN,PATUNGAN,IKUTAN}_URL` (inlined at build time):

- URL set → header badge "Siap dipakai" and a "Buka <app>" button in that app's color.
- URL not set → badge "Segera hadir" and a grey "Segera hadir" block instead of the button (a "Kabari saya" capture was removed on purpose; add it back only with a real email/WA collection flow).
- In development an unset URL falls back to the local dev port, so every product looks live locally. In production nothing is live until the env vars are set on the Vercel project.
- The nav button ("Pilih aplikasi") scrolls to the products section. The hero's main button and the final CTA lead with Kapan Nih? (`MAIN_PRODUCT`); without its URL they scroll to the products section.
- Product cards use each app's own primary color. The current six cards form three columns on desktop and one on phones; an odd last card is centered at medium widths.

## Structure

```
apps/web/
  app/
    layout.tsx            fonts, metadata (brand name from packages/ui)
    page.tsx              composes the sections (static) and provides a skip link
    opengraph-image.tsx   brand link preview
    icon.svg
  components/
    BrandMark.tsx         three-circle mark + wordmark
    Swoosh.tsx            lemon underline under a headline word
    CheckIcon.tsx         mint tick for perk lists
    sections/             Nav, Hero (illustration + product mini cards, sized in cqw), Products (detailed cards), HowItWorks, Faq, FinalCta, Footer
  public/hero-people.webp
  lib/                    products.ts (copy + URLs), site.ts
```

## Not done

- The OG image uses the default font, like Kapan's (see `AGENTS.md` → Known gaps).
- No analytics, no sitemap/robots.
