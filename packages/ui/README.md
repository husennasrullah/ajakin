# packages/ui: shared UI

Shared React components and styles for every app.

## What's here

| File | What |
|---|---|
| `src/styles/base.css` | `.pop-card/.pop-btn/.pop-input/.pop-label`, shared tokens (ink, muted, faint, lemon, coral, mint, mint-deep, fonts, shadows) |
| `src/icons.tsx` | Stroke icons (`currentColor`). Add new ones here, same style |
| `src/Avatar.tsx` | `AvatarStack` |
| `src/ShareSheet.tsx` | Bottom sheet: link, WhatsApp, native share, admin link. Copy comes in as props |
| `src/ProductLogo.tsx` | Mark + wordmark; each app wraps it in its own `components/Logo.tsx` |
| `src/Switch.tsx` | `role="switch"` row |
| `src/LoadingNotice.tsx` | Delayed loading notice for slow actions |
| `src/OldBrowserNotice.tsx` | Warning for browsers too old for the CSS |
| `src/brand.ts` | `BRAND_NAME`, the only place the umbrella name lives |
| `src/og.tsx` | Link preview images (`@bareng/ui/og`, server-only) |
| `fonts/` | Static Bricolage Grotesque files for the preview images (OFL) |

## Using it in an app

1. `@bareng/ui` in `dependencies` and in `transpilePackages`.
2. In `app/globals.css`, after `@import "tailwindcss"`:
   ```css
   @import "../../../packages/ui/src/styles/base.css";
   @source "../../../packages/ui/src";
   ```
3. Under the app's own `@theme`, set the role tokens: `--color-ground`, `--color-ground-deep`, `--color-primary`, `--color-on-primary`, `--color-accent`, `--color-focus`.

## Rules

- Components use **role tokens only**, never a product color.
- Client-safe only: never import `@bareng/core/server` here.
- Export TypeScript sources directly (like `packages/core`).
