# packages/ui: shared UI and brand

Shared React components, theme tokens and brand config for every app.

- **Status:** empty on purpose. Extract into here **when the second app (Sepakat) starts**, not before. No `package.json` yet.

## What moves here (from `apps/kapan`)

| From | To |
|---|---|
| `app/globals.css` `.pop-*` classes and shared tokens (ink, muted, faint, shadows, fonts) | `src/styles/base.css` |
| per-app colors | role tokens `--color-ground`, `--color-primary`, `--color-on-primary`, `--color-accent`, set by each app in its own `globals.css` |
| `components/icons.tsx`, `Avatar.tsx`, `ShareSheet.tsx` | `src/components/` |
| `components/Logo.tsx` | a `ProductLogo` taking icon + name + color |
| (new) | `src/brand.ts`: umbrella name ("Barengan", working name), product names, URLs and status. Single place to rename. |

## Rules

- Components use **role tokens only**, never a product color, so each app themes them by setting its tokens (`AGENTS.md` → Per-app themes).
- Client-safe only: never import `@bareng/core/server` here.
- Export TypeScript sources directly (like `packages/core`); apps list it in `transpilePackages`.
