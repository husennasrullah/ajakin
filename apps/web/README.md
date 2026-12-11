# apps/web: landing page (Barengan)

Umbrella landing page that introduces and links to every product.

- **Status:** designed, not built. No `package.json` yet, so it is not part of the workspace build.
- **Design:** `docs/design/landing/landing.dc.html` (fluid: desktop and phone). Follow it.
- **URL:** root domain `<domain>` (until the domain is bought: its own `*.vercel.app` project).
- **Theme:** lilac ground, violet primary, lemon accent; each product card uses that product's primary color (see `AGENTS.md` → Per-app themes).
- **Brand name:** "Barengan" is a working name. Read it from one place (`packages/ui` brand config), never hard-code it in several files.

## Planned structure

```
apps/web/
  app/
    layout.tsx            fonts, metadata, OG image for the brand
    page.tsx              composes the sections below (static, no data)
    opengraph-image.tsx
  components/sections/
    Nav.tsx
    Hero.tsx              headline "Urusan bareng, tanpa ribet." + product collage
    Products.tsx          "Biar chat grup nggak muter-muter." + 3 product cards
    HowItWorks.tsx        Buat → Kirim link → Beres bareng
    Faq.tsx               native <details>
    FinalCta.tsx
    Footer.tsx
  public/
```

## Notes for whoever builds it

- Static page: no database, no `@bareng/core/server`.
- Product links come from the shared brand config (each product's URL + status "Sudah bisa dipakai" / "Segera hadir").
- "Kabari saya" on unreleased products is visual only for now; collecting emails/WA numbers needs a decision from the user first.
