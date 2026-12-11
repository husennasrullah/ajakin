# apps/web: landing page (Barengan)

Umbrella landing page that introduces and links to every product.

- **Status:** built and verified locally (390px and 1280px screenshots, build). Not deployed.
- **Run:** `pnpm dev:web` → http://localhost:3003. Static page: no database, no secrets, no `.env.local` needed.
- **Design:** `docs/design/landing/landing.dc.html` (fluid: desktop and phone). Follow it.
- **URL:** root domain `<domain>` (until the domain is bought: its own `*.vercel.app` project).
- **Theme:** warm cream ground (`#FFF8EA`, a deliberate change from the lilac in the design file), violet primary, lemon accent; each product card uses that product's primary color (see `AGENTS.md` → Per-app themes).
- **Brand name:** "Barengan" is a working name. It lives in `packages/ui/src/brand.ts` (`BRAND_NAME`); never hard-code it elsewhere in code (the Indonesian page copy doesn't mention it).

## Product links and status

`lib/products.ts` holds each product's copy and URL. The URL comes from `NEXT_PUBLIC_KAPAN_URL`, `NEXT_PUBLIC_SEPAKAT_URL`, `NEXT_PUBLIC_TITIP_URL` (inlined at build time):

- URL set → badge "Sudah bisa dipakai", card CTA links to the product.
- URL not set → badge "Segera hadir" and no CTA button (a "Kabari saya" capture was removed on purpose; add it back only with a real email/WA collection flow).
- In development an unset URL falls back to the local dev port, so every product looks live locally. In production nothing is live until the env vars are set on the Vercel project.
- The hero and final CTA lead with Kapan Nih? (`MAIN_PRODUCT`); without its URL they scroll to the products section.

## Structure

```
apps/web/
  app/
    layout.tsx            fonts, metadata (brand name from packages/ui)
    page.tsx              composes the sections (static)
    opengraph-image.tsx   brand link preview
    icon.svg
  components/
    BrandMark.tsx         three-circle mark + wordmark
    sections/             Nav, Hero (with decorative collage), Products, HowItWorks, Faq, FinalCta, Footer
  lib/                    products.ts (copy + URLs), site.ts
```

## Not done

- The OG image uses the default font, like Kapan's (see `AGENTS.md` → Known gaps).
- No analytics, no sitemap/robots.
